//! Offline batch solver for the poker training platform.
//!
//! Reads a jobs file (written by scripts/solver-jobs.ts), solves each flop with
//! postflop-solver, and writes the decision nodes the games need as raw JSON to
//! scripts/solver/out/<scenario>/<flop>.json. scripts/build-solutions.ts then
//! gzips and hashes them into public/solutions/. Never runs on Vercel.
//!
//! Usage: batch-solver <jobs.json> [--only <id-substring>] [--force]

use postflop_solver::*;
use serde::Deserialize;
use serde_json::{json, Value};
use std::{fs, path::Path, time::Instant};

#[derive(Deserialize, Clone)]
struct Sizes {
    flop_ip: String,
    flop_oop_raise: String,
    /// OOP flop lead sizes (only when the preflop raiser is out of position, e.g. SB vs BB)
    #[serde(default)]
    flop_oop: String,
    /// IP raise sizes against an OOP flop lead
    #[serde(default)]
    flop_ip_raise: String,
    turn_ip: String,
    turn_oop: String,
    turn_oop_raise: String,
    river_ip: String,
    river_oop: String,
    river_oop_raise: String,
}

#[derive(Deserialize, Clone)]
struct Exports {
    /// export BB facing each flop c-bet size
    cbet_defence: bool,
    /// number of turn cards to export after flop bet(first size)-call
    turns: usize,
    /// number of river cards to export per exported turn after turn bet(first size)-call
    rivers: usize,
    /// export the OOP player's first flop decision ("r"), for an out-of-position raiser
    #[serde(default)]
    oop_root: bool,
}

#[derive(Deserialize, Clone)]
struct Job {
    id: String,
    scenario: String,
    flop: String,
    oop_range: String,
    ip_range: String,
    pot: i32,
    stack: i32,
    chips_per_bb: f32,
    sizes: Sizes,
    exports: Exports,
    target_pct: f32,
    max_iter: u32,
    max_mem_gb: f64,
    meta: Value,
}

fn r4(x: f32) -> f64 {
    ((x as f64) * 10000.0).round() / 10000.0
}
fn r3(x: f32) -> f64 {
    ((x as f64) * 1000.0).round() / 1000.0
}

fn action_json(a: &Action, cpb: f32) -> Value {
    let bb = |n: i32| ((n as f64) / (cpb as f64) * 100.0).round() / 100.0;
    match a {
        Action::Fold => json!({"t": "fold"}),
        Action::Check => json!({"t": "check"}),
        Action::Call => json!({"t": "call"}),
        Action::Bet(n) => json!({"t": "bet", "to": bb(*n)}),
        Action::Raise(n) => json!({"t": "raise", "to": bb(*n)}),
        Action::AllIn(n) => json!({"t": "allin", "to": bb(*n)}),
        _ => json!({"t": "other"}),
    }
}

fn board_str(game: &PostFlopGame) -> String {
    game.current_board()
        .iter()
        .map(|c| card_to_string(*c).unwrap())
        .collect::<Vec<_>>()
        .join("")
}

/// Weighted share of the acting player's range that bets or raises at this node.
fn aggressive_freq(game: &mut PostFlopGame) -> f32 {
    game.cache_normalized_weights();
    let p = game.current_player();
    let actions = game.available_actions();
    let n = game.private_cards(p).len();
    let strat = game.strategy();
    let w = game.normalized_weights(p);
    let total: f32 = w.iter().sum();
    if total <= 0.0 {
        return 0.0;
    }
    let mut agg = 0.0;
    for (ai, a) in actions.iter().enumerate() {
        if matches!(a, Action::Bet(_) | Action::Raise(_) | Action::AllIn(_)) {
            for h in 0..n {
                agg += strat[ai * n + h] * w[h];
            }
        }
    }
    agg / total
}

/// Export the current decision node: strategy and per-action EV for every live
/// combo of the acting player, plus both players' weights and equities.
fn export_node(game: &mut PostFlopGame, cpb: f32, line: &str) -> Value {
    game.cache_normalized_weights();
    let p = game.current_player();
    let v = 1 - p;
    let actions = game.available_actions();
    let na = actions.len();
    let hands = holes_to_strings(game.private_cards(p)).unwrap();
    let vhands = holes_to_strings(game.private_cards(v)).unwrap();
    let n = hands.len();
    let strat = game.strategy();
    let ev = game.expected_values_detail(p);
    let eq = game.equity(p);
    let w = game.normalized_weights(p).to_vec();
    let veq = game.equity(v);
    let vw = game.normalized_weights(v).to_vec();
    let bets = game.total_bet_amount();
    let pot = game.tree_config().starting_pot + bets[0] + bets[1];

    let mut hero = Vec::new();
    for h in 0..n {
        if w[h] <= 0.0 {
            continue;
        }
        let s: Vec<f64> = (0..na).map(|a| r4(strat[a * n + h])).collect();
        let e: Vec<f64> = (0..na).map(|a| r3(ev[a * n + h] / cpb)).collect();
        hero.push(json!([hands[h], r4(w[h]), r4(eq[h]), s, e]));
    }
    let mut vill = Vec::new();
    for h in 0..vhands.len() {
        if vw[h] <= 0.0 {
            continue;
        }
        vill.push(json!([vhands[h], r4(vw[h]), r4(veq[h])]));
    }
    json!({
        "line": line,
        "player": if p == 0 { "oop" } else { "ip" },
        "board": board_str(game),
        "pot_bb": ((pot as f64) / (cpb as f64) * 100.0).round() / 100.0,
        "bets_bb": [bets[0] as f64 / cpb as f64, bets[1] as f64 / cpb as f64],
        "actions": actions.iter().map(|a| action_json(a, cpb)).collect::<Vec<_>>(),
        "hero": hero,
        "villain": vill,
    })
}

/// Index of the k-th bet/raise-sized action (0-based) at the current node.
fn nth_bet(game: &PostFlopGame, k: usize) -> usize {
    let acts = game.available_actions();
    acts.iter()
        .enumerate()
        .filter(|(_, a)| matches!(a, Action::Bet(_) | Action::Raise(_)))
        .nth(k)
        .map(|(i, _)| i)
        .unwrap_or_else(|| panic!("no bet #{k} in {:?}", acts))
}
fn idx_of(game: &PostFlopGame, want: Action) -> usize {
    let acts = game.available_actions();
    acts.iter()
        .position(|a| *a == want)
        .unwrap_or_else(|| panic!("no {:?} in {:?}", want, acts))
}

/// Deal every possible card at a chance node, measure the next actor's
/// aggressive frequency, and return (card, freq) sorted by freq.
fn scan_cards(game: &mut PostFlopGame, hist: &[usize]) -> Vec<(u8, f32)> {
    game.apply_history(hist);
    assert!(game.is_chance_node());
    let mask = game.possible_cards();
    let mut out = Vec::new();
    for c in 0..52u8 {
        if mask & (1u64 << c) == 0 {
            continue;
        }
        let mut h = hist.to_vec();
        h.push(c as usize);
        game.apply_history(&h);
        // OOP acts first on the new street: take the check line to reach IP's decision
        if game.current_player() == 0 {
            let x = idx_of(game, Action::Check);
            game.play(x);
        }
        out.push((c, aggressive_freq(game)));
    }
    out.sort_by(|a, b| a.1.partial_cmp(&b.1).unwrap());
    out
}

/// Pick k cards spread across the sorted list: highest, lowest, then middle ones.
fn spread(sorted: &[(u8, f32)], k: usize) -> Vec<u8> {
    if sorted.is_empty() || k == 0 {
        return vec![];
    }
    let n = sorted.len();
    let mut idx = vec![n - 1, 0];
    let mut q = 2;
    while idx.len() < k {
        for j in 1..q {
            let i = (n - 1) * j / q;
            if !idx.contains(&i) && idx.len() < k {
                idx.push(i);
            }
        }
        q *= 2;
        if q > 64 {
            break;
        }
    }
    idx.truncate(k);
    idx.into_iter().map(|i| sorted[i].0).collect()
}

fn run_job(job: &Job, out_root: &Path, force: bool) -> Result<(), String> {
    let out_dir = out_root.join(&job.scenario);
    let out_file = out_dir.join(format!("{}.json", job.flop));
    if out_file.exists() && !force {
        println!("skip {} (exists)", job.id);
        return Ok(());
    }
    fs::create_dir_all(&out_dir).map_err(|e| e.to_string())?;

    let t0 = Instant::now();
    let card_config = CardConfig {
        range: [job.oop_range.parse()?, job.ip_range.parse()?],
        flop: flop_from_str(&job.flop)?,
        turn: NOT_DEALT,
        river: NOT_DEALT,
    };
    let oop_flop = BetSizeOptions::try_from((job.sizes.flop_oop.as_str(), job.sizes.flop_oop_raise.as_str()))?;
    let ip_flop = BetSizeOptions::try_from((job.sizes.flop_ip.as_str(), job.sizes.flop_ip_raise.as_str()))?;
    let ip_turn = BetSizeOptions::try_from((job.sizes.turn_ip.as_str(), ""))?;
    let ip_river = BetSizeOptions::try_from((job.sizes.river_ip.as_str(), ""))?;
    let oop_turn = BetSizeOptions::try_from((job.sizes.turn_oop.as_str(), job.sizes.turn_oop_raise.as_str()))?;
    let oop_river = BetSizeOptions::try_from((job.sizes.river_oop.as_str(), job.sizes.river_oop_raise.as_str()))?;
    let tree_config = TreeConfig {
        initial_state: BoardState::Flop,
        starting_pot: job.pot,
        effective_stack: job.stack,
        rake_rate: 0.0,
        rake_cap: 0.0,
        flop_bet_sizes: [oop_flop, ip_flop],
        turn_bet_sizes: [oop_turn, ip_turn],
        river_bet_sizes: [oop_river, ip_river],
        turn_donk_sizes: None,
        river_donk_sizes: None,
        add_allin_threshold: 0.0,
        force_allin_threshold: 0.15,
        merging_threshold: 0.1,
    };
    let tree = ActionTree::new(tree_config)?;
    let mut game = PostFlopGame::with_config(card_config, tree)?;
    let (_, mem_c) = game.memory_usage();
    let gb = mem_c as f64 / 1024f64.powi(3);
    if gb > job.max_mem_gb {
        return Err(format!("{}: needs {:.2} GB compressed, over limit {:.1}", job.id, gb, job.max_mem_gb));
    }
    game.allocate_memory(true);
    let target = job.pot as f32 * job.target_pct / 100.0;
    let expl = solve(&mut game, job.max_iter, target, false);
    let solve_s = t0.elapsed().as_secs_f32();
    let cpb = job.chips_per_bb;

    let mut nodes: Vec<Value> = Vec::new();
    let mut extra = serde_json::Map::new();

    // Out-of-position raiser: export the OOP flop decision itself.
    if job.exports.oop_root {
        game.back_to_root();
        nodes.push(export_node(&mut game, cpb, "r"));
    }

    // Flop: OOP checks, IP decides.
    game.back_to_root();
    let check0 = idx_of(&game, Action::Check);
    game.play(check0);
    let root_hist = game.history().to_vec();
    nodes.push(export_node(&mut game, cpb, "x"));

    if job.exports.cbet_defence {
        let n_bets = game
            .available_actions()
            .iter()
            .filter(|a| matches!(a, Action::Bet(_)))
            .count();
        for k in 0..n_bets {
            game.apply_history(&root_hist);
            let b = nth_bet(&game, k);
            game.play(b);
            nodes.push(export_node(&mut game, cpb, &format!("x-b{k}")));
        }
    }

    if job.exports.turns > 0 {
        // Turn after flop check, IP bets first size, OOP calls.
        game.apply_history(&root_hist);
        let b = nth_bet(&game, 0);
        game.play(b);
        let call = idx_of(&game, Action::Call);
        game.play(call);
        let turn_chance = game.history().to_vec();
        let scan = scan_cards(&mut game, &turn_chance);
        extra.insert(
            "turn_barrel".into(),
            json!(scan.iter().map(|(c, f)| json!([card_to_string(*c).unwrap(), r4(*f)])).collect::<Vec<_>>()),
        );
        for tc in spread(&scan, job.exports.turns) {
            let tname = card_to_string(tc).unwrap();
            let mut h = turn_chance.clone();
            h.push(tc as usize);
            game.apply_history(&h);
            game.play(idx_of(&game, Action::Check));
            let turn_ip = game.history().to_vec();
            nodes.push(export_node(&mut game, cpb, &format!("x-b0-c-{tname}-x")));

            if job.exports.rivers > 0 {
                game.apply_history(&turn_ip);
                let b = nth_bet(&game, 0);
                game.play(b);
                game.play(idx_of(&game, Action::Call));
                let river_chance = game.history().to_vec();
                let rscan = scan_cards(&mut game, &river_chance);
                for rc in spread(&rscan, job.exports.rivers) {
                    let rname = card_to_string(rc).unwrap();
                    let mut h = river_chance.clone();
                    h.push(rc as usize);
                    game.apply_history(&h);
                    game.play(idx_of(&game, Action::Check));
                    let river_ip = game.history().to_vec();
                    let base = format!("x-b0-c-{tname}-x-b0-c-{rname}-x");
                    nodes.push(export_node(&mut game, cpb, &base));
                    // OOP facing each river bet size
                    let n_bets = game
                        .available_actions()
                        .iter()
                        .filter(|a| matches!(a, Action::Bet(_)))
                        .count();
                    for k in 0..n_bets {
                        game.apply_history(&river_ip);
                        let b = nth_bet(&game, k);
                        game.play(b);
                        nodes.push(export_node(&mut game, cpb, &format!("{base}-b{k}")));
                    }
                }
            }
        }
    }

    let doc = json!({
        "id": job.id,
        "scenario": job.scenario,
        "flop": job.flop,
        "solver": "postflop-solver (b-inary), CFR, 16-bit compressed",
        "exploitability_pct_pot": r3(expl / job.pot as f32 * 100.0),
        "solve_seconds": r3(solve_s),
        "pot_bb": job.pot as f32 / cpb,
        "stack_bb": job.stack as f32 / cpb,
        "sizes": {
            "flop_ip": job.sizes.flop_ip, "flop_oop_raise": job.sizes.flop_oop_raise,
            "flop_oop": job.sizes.flop_oop, "flop_ip_raise": job.sizes.flop_ip_raise,
            "turn_ip": job.sizes.turn_ip, "turn_oop": job.sizes.turn_oop, "turn_oop_raise": job.sizes.turn_oop_raise,
            "river_ip": job.sizes.river_ip, "river_oop": job.sizes.river_oop, "river_oop_raise": job.sizes.river_oop_raise
        },
        "ranges": { "oop": job.oop_range, "ip": job.ip_range },
        "meta": job.meta,
        "nodes": nodes,
        "extra": Value::Object(extra),
    });
    let tmp = out_file.with_extension("json.tmp");
    fs::write(&tmp, serde_json::to_string(&doc).unwrap()).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &out_file).map_err(|e| e.to_string())?;
    println!(
        "done {} in {:.0}s, exploitability {:.2}% pot, mem {:.2} GB, {} nodes",
        job.id, solve_s, expl / job.pot as f32 * 100.0, gb, doc["nodes"].as_array().unwrap().len()
    );
    Ok(())
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let jobs_path = args.get(1).expect("usage: batch-solver <jobs.json> [--only S] [--force]");
    let only = args.iter().position(|a| a == "--only").map(|i| args[i + 1].clone());
    let force = args.iter().any(|a| a == "--force");
    let jobs: Vec<Job> = serde_json::from_str(&fs::read_to_string(jobs_path).unwrap()).unwrap();
    let out_root = Path::new(env!("CARGO_MANIFEST_DIR")).join("out");
    let mut failed = 0;
    for job in jobs.iter().filter(|j| only.as_ref().map_or(true, |s| j.id.contains(s.as_str()))) {
        if let Err(e) = run_job(job, &out_root, force) {
            eprintln!("FAILED {}: {}", job.id, e);
            failed += 1;
        }
    }
    if failed > 0 {
        std::process::exit(1);
    }
}
