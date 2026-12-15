// Module boundaries for this repo. docs/ARCHITECTURE.md explains the layers; every rule
// here is named there. Messages are written for whoever (human or agent) hits them:
// they say what to do instead.
//
// Layers, innermost first:
//   lib/poker                       cards, ranges, evaluator: pure, no app knowledge
//   lib/{scoring,solutions,explain,content}, content/*   domain rules and curriculum data
//   lib/{games,hh,progress}         game engines, hand-history import, progress derivation
//   lib/{store,server}, db/, auth.ts  persistence: client (IndexedDB) and server (Postgres)
//   components/, app/               UI and routes
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular import. Move the shared piece into the lower module, or pass it in as a parameter.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'core-is-pure',
      severity: 'error',
      comment:
        'lib/poker is the pure poker core (cards, ranges, evaluator). It may only use itself and data/. ' +
        'Put code that needs the curriculum, games or progress in lib/games, lib/explain or lib/progress instead.',
      from: { path: '^lib/poker/' },
      to: { pathNot: ['^lib/poker/', '^data/', '^node_modules/'] , dependencyTypesNot: ['core'] },
    },
    {
      name: 'domain-not-ui',
      severity: 'error',
      comment:
        'lib/ and content/ must not import from components/ or app/. ' +
        'Move the logic you need into lib/ and have the component call it.',
      from: { path: '^(lib|content)/' },
      to: { path: '^(components|app)/' },
    },
    {
      name: 'progress-is-pure',
      severity: 'error',
      comment:
        'lib/progress is pure functions shared by client and server. It must not touch storage or the network. ' +
        'Do the I/O in lib/store (client) or lib/server (server) and pass the data in.',
      from: { path: '^lib/progress/' },
      to: { path: ['^lib/(store|server)/', '^db/', '^auth\\.ts$', '^app/'] },
    },
    {
      name: 'db-server-only',
      severity: 'error',
      comment:
        'db/ (Postgres, Drizzle) is server-only. Only app/api, auth.ts and lib/server may import it. ' +
        'From UI code, call an /api route; for logic, put it in lib/server.',
      from: { pathNot: ['^app/api/', '^auth\\.ts$', '^lib/server/', '^db/', '^drizzle\\.config\\.ts$', '^tests/'] },
      to: { path: '^db/' },
    },
    {
      name: 'server-code-not-in-client',
      severity: 'error',
      comment:
        'components/ is client UI. It must not import lib/server, db/ or auth.ts (server secrets). ' +
        'Fetch through an /api route instead.',
      from: { path: '^components/' },
      to: { path: ['^lib/server/', '^db/', '^auth\\.ts$'] },
    },
    {
      name: 'no-test-imports-in-src',
      severity: 'error',
      comment: 'Application code must not import from tests/.',
      from: { pathNot: '^tests/' },
      to: { path: '^tests/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['^\\.next/', '^public/', '^scripts/solver/'] },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'require', 'node', 'default'], extensions: ['.ts', '.tsx', '.js', '.mjs', '.json'] },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
