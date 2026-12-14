CREATE TABLE "reminders" (
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"time" text NOT NULL,
	"time_zone" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	CONSTRAINT "reminders_user_id_kind_pk" PRIMARY KEY("user_id","kind")
);
--> statement-breakpoint
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;