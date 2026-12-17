CREATE TABLE `changes` (
	`version` integer PRIMARY KEY NOT NULL,
	`at` text NOT NULL,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`group_id` text NOT NULL,
	`day` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `groups` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`course` text NOT NULL,
	`sample` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `groups_name_unique` ON `groups` (`name`);--> statement-breakpoint
CREATE TABLE `lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`group_id` text NOT NULL,
	`day` text NOT NULL,
	`start` text NOT NULL,
	`end` text NOT NULL,
	`subject` text NOT NULL,
	`teacher` text NOT NULL,
	`room` text NOT NULL,
	`kind` text NOT NULL,
	`note` text NOT NULL,
	`sample` integer NOT NULL,
	FOREIGN KEY (`group_id`) REFERENCES `groups`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `lesson_day` ON `lessons` (`day`,`group_id`);