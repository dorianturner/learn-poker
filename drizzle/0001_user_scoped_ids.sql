-- Client-made ids are unique per user, not globally: two users importing the same
-- hand made the same decision ids and the second user's rows were dropped.
-- The single-column keys made by 0000_init have Postgres's default names (<table>_pkey).
ALTER TABLE "decisions" DROP CONSTRAINT IF EXISTS "decisions_pkey";--> statement-breakpoint
ALTER TABLE "rounds" DROP CONSTRAINT IF EXISTS "rounds_pkey";--> statement-breakpoint
ALTER TABLE "session_logs" DROP CONSTRAINT IF EXISTS "session_logs_pkey";--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_user_id_id_pk" PRIMARY KEY("user_id","id");--> statement-breakpoint
ALTER TABLE "rounds" ADD CONSTRAINT "rounds_user_id_id_pk" PRIMARY KEY("user_id","id");--> statement-breakpoint
ALTER TABLE "session_logs" ADD CONSTRAINT "session_logs_user_id_id_pk" PRIMARY KEY("user_id","id");--> statement-breakpoint
ALTER TABLE "decisions" ADD COLUMN "replay_of" text;
