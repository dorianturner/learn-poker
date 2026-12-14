import { boolean, doublePrecision, index, integer, jsonb, pgTable, primaryKey, serial, text, timestamp } from 'drizzle-orm/pg-core';

// Auth.js adapter tables (users, accounts). Sessions are JWTs, so no sessions table is used.
export const users = pgTable('users', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text('name'),
  email: text('email').unique(),
  emailVerified: timestamp('email_verified', { mode: 'date' }),
  image: text('image'),
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
});

export const accounts = pgTable(
  'accounts',
  {
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    provider: text('provider').notNull(),
    providerAccountId: text('provider_account_id').notNull(),
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: integer('expires_at'),
    token_type: text('token_type'),
    scope: text('scope'),
    id_token: text('id_token'),
    session_state: text('session_state'),
  },
  (t) => [primaryKey({ columns: [t.provider, t.providerAccountId] })],
);

const cascadeUser = () => text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' });
const serverAt = () => timestamp('server_at', { mode: 'date', precision: 3 }).defaultNow().notNull();

// Ids are client-made (UUIDs, or deterministic ids for imported hands), so they are
// unique per user: the key is (user_id, id).
export const decisions = pgTable('decisions', {
  id: text('id').notNull(), // client UUID, or hh-<hand>-<n> for imports
  userId: cascadeUser(),
  roundId: text('round_id').notNull(),
  game: text('game').notNull(),
  spotId: text('spot_id').notNull(),
  hand: text('hand').notNull(),
  action: text('action').notNull(),
  evLostBb: doublePrecision('ev_lost_bb'),
  correct: boolean('correct'),
  msTaken: integer('ms_taken').notNull(),
  mode: text('mode').notNull(), // path | practice
  createdAt: timestamp('created_at', { mode: 'date', precision: 3 }).notNull(),
  detail: jsonb('detail'),
  /** a Mistake bank replay: the id of the decision it replays */
  replayOf: text('replay_of'),
  serverAt: serverAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index('decisions_user_server').on(t.userId, t.serverAt), index('decisions_user_spot').on(t.userId, t.spotId)]);

export const rounds = pgTable('rounds', {
  id: text('id').notNull(),
  userId: cascadeUser(),
  game: text('game').notNull(),
  mode: text('mode').notNull(),
  score: doublePrecision('score'),
  grade: text('grade'),
  evLostBb: doublePrecision('ev_lost_bb'),
  n: integer('n').notNull(),
  createdAt: timestamp('created_at', { mode: 'date', precision: 3 }).notNull(),
  serverAt: serverAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.id] }), index('rounds_user_server').on(t.userId, t.serverAt)]);

export const spotState = pgTable(
  'spot_state',
  {
    userId: cascadeUser(),
    spotId: text('spot_id').notNull(),
    avgEvLost: doublePrecision('avg_ev_lost'),
    accuracy: doublePrecision('accuracy'),
    n: integer('n').notNull(),
    grade: text('grade').notNull(),
    mastered: boolean('mastered').notNull(),
    intervalDays: integer('interval_days').notNull(),
    dueAt: timestamp('due_at', { mode: 'date' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.spotId] })],
);

export const noteReads = pgTable(
  'note_reads',
  { userId: cascadeUser(), noteId: text('note_id').notNull(), readAt: timestamp('read_at', { mode: 'date', precision: 3 }).notNull(), serverAt: serverAt() },
  (t) => [primaryKey({ columns: [t.userId, t.noteId] })],
);

export const gates = pgTable(
  'gates',
  {
    userId: cascadeUser(),
    stage: integer('stage').notNull(),
    passedAt: timestamp('passed_at', { mode: 'date', precision: 3 }),
    overridden: boolean('overridden').notNull().default(false),
    overrideAt: timestamp('override_at', { mode: 'date', precision: 3 }),
    serverAt: serverAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stage] })],
);

export const sessionLogs = pgTable('session_logs', {
  id: text('id').notNull(),
  userId: cascadeUser(),
  date: text('date').notNull(),
  hands: integer('hands').notNull(),
  resultBb: doublePrecision('result_bb').notNull(),
  tilt: integer('tilt').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at', { mode: 'date', precision: 3 }).notNull(),
  serverAt: serverAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.id] })]);

export const settings = pgTable('settings', {
  userId: text('user_id').primaryKey().references(() => users.id, { onDelete: 'cascade' }),
  json: jsonb('json').notNull(),
  serverAt: serverAt(),
});

export const errors = pgTable('errors', {
  id: serial('id').primaryKey(),
  at: timestamp('at', { mode: 'date' }).defaultNow().notNull(),
  userId: text('user_id'),
  route: text('route').notNull(),
  message: text('message').notNull(),
});
