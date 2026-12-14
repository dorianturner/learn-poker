// Neon over HTTP in production; PGlite (in-process Postgres) for local dev and tests
// when DATABASE_URL is unset or starts with "pglite:".
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

const g = globalThis as unknown as { __db?: Promise<DB> };

async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL ?? '';
  if (url && !url.startsWith('pglite:')) {
    const { neon } = await import('@neondatabase/serverless');
    const { drizzle } = await import('drizzle-orm/neon-http');
    return drizzle(neon(url), { schema }) as unknown as DB;
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const dir = url.startsWith('pglite:') ? url.slice(7) || undefined : '.pglite';
  const client = new PGlite(dir === 'memory' ? undefined : dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: `${process.cwd()}/drizzle` });
  return db as unknown as DB;
}

export function getDb(): Promise<DB> {
  g.__db ??= create().catch((e) => {
    g.__db = undefined;
    throw e;
  });
  return g.__db;
}

export { schema };
