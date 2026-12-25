CREATE TABLE `badges` (
	`user_id` text NOT NULL,
	`badge_id` text NOT NULL,
	`earned_on` text NOT NULL,
	`seen_at` integer,
	PRIMARY KEY(`user_id`, `badge_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `facebook_friends` (
	`user_id` text NOT NULL,
	`friend_facebook_id` text NOT NULL,
	PRIMARY KEY(`user_id`, `friend_facebook_id`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `facebook_friends_friend_idx` ON `facebook_friends` (`friend_facebook_id`);--> statement-breakpoint
CREATE TABLE `facebook_links` (
	`user_id` text PRIMARY KEY NOT NULL,
	`facebook_id` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `facebook_links_facebook_unique` ON `facebook_links` (`facebook_id`);--> statement-breakpoint
CREATE TABLE `week_goals` (
	`user_id` text NOT NULL,
	`from` text NOT NULL,
	`move` integer NOT NULL,
	`food` integer NOT NULL,
	`balance` integer NOT NULL,
	PRIMARY KEY(`user_id`, `from`),
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `profiles` ADD `show_badges` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `profiles` ADD `in_challenge` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `profiles` ADD `country` text;--> statement-breakpoint
CREATE INDEX `profiles_challenge_idx` ON `profiles` (`in_challenge`,`country`);