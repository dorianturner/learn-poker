import NextAuth, { type NextAuthConfig } from 'next-auth';
import Google from 'next-auth/providers/google';
import Credentials from 'next-auth/providers/credentials';
import { DrizzleAdapter } from '@auth/drizzle-adapter';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';

// Dev-only sign-in for local testing without Google credentials. Never in production builds.
const devLogin = process.env.NODE_ENV !== 'production' && process.env.AUTH_DEV_LOGIN === '1';

export const { handlers, auth, signIn, signOut } = NextAuth(async () => {
  const db = await getDb();
  const config: NextAuthConfig = {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    adapter: DrizzleAdapter(db as any, { usersTable: schema.users, accountsTable: schema.accounts } as any),
    session: { strategy: 'jwt', maxAge: 30 * 24 * 3600, updateAge: 24 * 3600 },
    trustHost: true,
    providers: [
      Google({ authorization: { params: { scope: 'openid email profile' } } }),
      ...(devLogin
        ? [
            Credentials({
              id: 'dev',
              name: 'Dev sign-in',
              credentials: {},
              async authorize() {
                const email = 'dev@localhost';
                const found = await db.select().from(schema.users).where(eq(schema.users.email, email));
                if (found[0]) return found[0];
                const [u] = await db.insert(schema.users).values({ email, name: 'Dev Player' }).returning();
                return u;
              },
            }),
          ]
        : []),
    ],
    callbacks: {
      jwt({ token, user }) {
        if (user?.id) token.uid = user.id;
        return token;
      },
      session({ session, token }) {
        if (token.uid && session.user) session.user.id = token.uid as string;
        return session;
      },
    },
  };
  return config;
});

/** The signed-in user's id from the JWT, without touching the database. */
export async function currentUserId(): Promise<string | null> {
  const s = await auth();
  return (s?.user?.id as string | undefined) ?? null;
}
