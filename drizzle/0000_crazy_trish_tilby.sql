CREATE TABLE "sessions" (
	"session_id" varchar(255) PRIMARY KEY NOT NULL,
	"specialist" text NOT NULL,
	"doctor" jsonb NOT NULL,
	"selected_doctor" jsonb,
	"notes" text,
	"patient_gender" varchar(50),
	"messages" jsonb DEFAULT '[]'::jsonb,
	"report" jsonb,
	"status" varchar(50) DEFAULT 'active',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
