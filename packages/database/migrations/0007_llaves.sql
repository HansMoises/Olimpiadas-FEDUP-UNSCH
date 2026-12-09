CREATE TABLE `llave` (
	`id` text PRIMARY KEY NOT NULL,
	`competencia_id` text NOT NULL,
	`tamano` integer NOT NULL,
	`tercer_puesto` integer NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`competencia_id`) REFERENCES `competencia`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `llave_competencia_id_unique` ON `llave` (`competencia_id`);--> statement-breakpoint
CREATE TABLE `llave_cruce` (
	`id` text PRIMARY KEY NOT NULL,
	`llave_id` text NOT NULL,
	`ronda` integer NOT NULL,
	`posicion` integer NOT NULL,
	`tipo` text NOT NULL,
	`local_id` text,
	`visitante_id` text,
	`encuentro_id` text,
	FOREIGN KEY (`llave_id`) REFERENCES `llave`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`local_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`visitante_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`encuentro_id`) REFERENCES `encuentro`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `llave_cruce_uq` ON `llave_cruce` (`llave_id`,`tipo`,`ronda`,`posicion`);--> statement-breakpoint
CREATE UNIQUE INDEX `llave_cruce_encuentro_uq` ON `llave_cruce` (`encuentro_id`);--> statement-breakpoint
ALTER TABLE `resultado` ADD `desempate` text;