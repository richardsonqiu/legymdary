CREATE TABLE `consents` (
	`user_id` text PRIMARY KEY NOT NULL,
	`terms_version` text,
	`terms_at` integer,
	`health_at` integer,
	`ai` integer,
	`ai_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
