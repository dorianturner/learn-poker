CREATE TABLE "accounts" (
	"user_id" text NOT NULL,
	"type" text NOT NULL,
	"provider" text NOT NULL,
	"provider_account_id" text NOT NULL,
	"refresh_token" text,
	"access_token" text,
	"expires_at" integer,
	"token_type" text,
	"scope" text,
	"id_token" text,
	"session_state" text,
	CONSTRAINT "accounts_provider_provider_account_id_pk" PRIMARY KEY("provider","provider_account_id")
);
--> statement-breakpoint
CREATE TABLE "decisions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"round_id" text NOT NULL,
	"game" text NOT NULL,
	"spot_id" text NOT NULL,
	"hand" text NOT NULL,
	"action" text NOT NULL,
	"ev_lost_bb" double precision,
	"correct" boolean,
	"ms_taken" integer NOT NULL,
	"mode" text NOT NULL,
	"created_at" timestamp (3) NOT NULL,
	"detail" jsonb,
	"server_at" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "errors" (
	"id" serial PRIMARY KEY NOT NULL,
	"at" timestamp DEFAULT now() NOT NULL,
	"user_id" text,
	"route" text NOT NULL,
	"message" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gates" (
	"user_id" text NOT NULL,
	"stage" integer NOT NULL,
	"passed_at" timestamp (3),
	"overridden" boolean DEFAULT false NOT NULL,
	"override_at" timestamp (3),
	"server_at" timestamp (3) DEFAULT now() NOT NULL,
	CONSTRAINT "gates_user_id_stage_pk" PRIMARY KEY("user_id","stage")
);
--> statement-breakpoint
CREATE TABLE "note_reads" (
	"user_id" text NOT NULL,
	"note_id" text NOT NULL,
	"read_at" timestamp (3) NOT NULL,
	"server_at" timestamp (3) DEFAULT now() NOT NULL,
	CONSTRAINT "note_reads_user_id_note_id_pk" PRIMARY KEY("user_id","note_id")
);
--> statement-breakpoint
CREATE TABLE "rounds" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"game" text NOT NULL,
	"mode" text NOT NULL,
	"score" double precision,
	"grade" text,
	"ev_lost_bb" double precision,
	"n" integer NOT NULL,
	"created_at" timestamp (3) NOT NULL,
	"server_at" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "session_logs" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"date" text NOT NULL,
	"hands" integer NOT NULL,
	"result_bb" double precision NOT NULL,
	"tilt" integer NOT NULL,
	"note" text,
	"created_at" timestamp (3) NOT NULL,
	"server_at" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"json" jsonb NOT NULL,
	"server_at" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "spot_state" (
	"user_id" text NOT NULL,
	"spot_id" text NOT NULL,
	"avg_ev_lost" double precision,
	"accuracy" double precision,
	"n" integer NOT NULL,
	"grade" text NOT NULL,
	"mastered" boolean NOT NULL,
	"interval_days" integer NOT NULL,
	"due_at" timestamp NOT NULL,
	CONSTRAINT "spot_state_user_id_spot_id_pk" PRIMARY KEY("user_id","spot_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text,
	"email" text,
	"email_verified" timestamp,
	"image" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gates" ADD CONSTRAINT "gates_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_reads" ADD CONSTRAINT "note_reads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rounds" ADD CONSTRAINT "rounds_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_logs" ADD CONSTRAINT "session_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settings" ADD CONSTRAINT "settings_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "spot_state" ADD CONSTRAINT "spot_state_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "decisions_user_server" ON "decisions" USING btree ("user_id","server_at");--> statement-breakpoint
CREATE INDEX "decisions_user_spot" ON "decisions" USING btree ("user_id","spot_id");--> statement-breakpoint
CREATE INDEX "rounds_user_server" ON "rounds" USING btree ("user_id","server_at");