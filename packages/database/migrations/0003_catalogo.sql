CREATE TABLE `categoria` (
	`id` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categoria_nombre_uq` ON `categoria` (`nombre`);--> statement-breakpoint
CREATE TABLE `competencia` (
	`id` text PRIMARY KEY NOT NULL,
	`edicion_id` text NOT NULL,
	`disciplina_id` text NOT NULL,
	`rama` text NOT NULL,
	`categoria_id` text NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`edicion_id`) REFERENCES `edicion`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`disciplina_id`) REFERENCES `disciplina`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`categoria_id`) REFERENCES `categoria`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `competencia_uq` ON `competencia` (`edicion_id`,`disciplina_id`,`rama`,`categoria_id`);--> statement-breakpoint
CREATE TABLE `jornada` (
	`edicion_id` text NOT NULL,
	`numero` integer NOT NULL,
	`fecha` text,
	`descripcion` text NOT NULL,
	FOREIGN KEY (`edicion_id`) REFERENCES `edicion`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "jornada_numero_valido" CHECK("jornada"."numero" BETWEEN 1 AND 31)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `jornada_pk` ON `jornada` (`edicion_id`,`numero`);--> statement-breakpoint
CREATE TABLE `prueba` (
	`id` text PRIMARY KEY NOT NULL,
	`competencia_id` text NOT NULL,
	`nombre` text NOT NULL,
	`nombre_normalizado` text NOT NULL,
	`tipo_marca` text NOT NULL,
	`orden` integer DEFAULT 0 NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`competencia_id`) REFERENCES `competencia`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `prueba_uq` ON `prueba` (`competencia_id`,`nombre_normalizado`);--> statement-breakpoint
ALTER TABLE `escuela` ADD `origen` text DEFAULT 'APORTADA' NOT NULL;