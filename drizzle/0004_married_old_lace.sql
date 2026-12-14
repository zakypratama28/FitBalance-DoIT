CREATE TABLE "activities" (
	"code" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"met" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "activity_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"activity_code" text NOT NULL,
	"date" date NOT NULL,
	"minutes" integer NOT NULL,
	"kcal_est" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_activity_code_activities_code_fk" FOREIGN KEY ("activity_code") REFERENCES "public"."activities"("code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_logs_user_date_idx" ON "activity_logs" USING btree ("user_id","date");--> statement-breakpoint
INSERT INTO "activities" ("code", "name", "met") VALUES
	('17190', 'Jalan 4,5-5,5 km/jam', 3.8),
	('17200', 'Jalan cepat 5,6-6,3 km/jam', 4.8),
	('12020', 'Jogging santai', 7.5),
	('01010', 'Sepeda santai <16 km/jam', 4.0),
	('18310', 'Berenang santai', 6.0),
	('02054', 'Latihan beban, banyak gerakan', 3.5),
	('02150', 'Yoga Hatha', 2.3),
	('02310', 'Zumba kelas', 6.5),
	('15030', 'Badminton santai', 5.5),
	('15610', 'Sepak bola santai', 7.0),
	('02068', 'Lompat tali', 11.0),
	('05010', 'Menyapu / membersihkan lantai', 3.3);