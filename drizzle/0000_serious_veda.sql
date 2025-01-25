CREATE TABLE `structures` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`structure_description` text NOT NULL,
	`type_structure` text DEFAULT 'S' NOT NULL,
	`parent_id` integer DEFAULT 0 NOT NULL,
	`parent_type` text DEFAULT 'S' NOT NULL
);
