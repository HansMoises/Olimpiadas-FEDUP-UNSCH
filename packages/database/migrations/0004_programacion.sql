CREATE TABLE `encuentro` (
	`id` text PRIMARY KEY NOT NULL,
	`competencia_id` text NOT NULL,
	`grupo_id` text,
	`fase` text DEFAULT 'GRUPOS' NOT NULL,
	`ronda` integer NOT NULL,
	`local_id` text NOT NULL,
	`visitante_id` text NOT NULL,
	`sede_id` text,
	`inicio` text,
	`duracion_min` integer DEFAULT 60 NOT NULL,
	`estado` text DEFAULT 'SIN_PROGRAMAR' NOT NULL,
	`motivo_reprogramacion` text,
	FOREIGN KEY (`competencia_id`) REFERENCES `competencia`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`grupo_id`) REFERENCES `grupo`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`local_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`visitante_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sede_id`) REFERENCES `sede`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "encuentro_rivales_distintos" CHECK("encuentro"."local_id" <> "encuentro"."visitante_id")
);
--> statement-breakpoint
CREATE INDEX `encuentro_competencia_idx` ON `encuentro` (`competencia_id`);--> statement-breakpoint
CREATE INDEX `encuentro_inicio_idx` ON `encuentro` (`inicio`);--> statement-breakpoint
CREATE TABLE `grupo` (
	`id` text PRIMARY KEY NOT NULL,
	`competencia_id` text NOT NULL,
	`nombre` text NOT NULL,
	`orden` integer NOT NULL,
	FOREIGN KEY (`competencia_id`) REFERENCES `competencia`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `grupo_uq` ON `grupo` (`competencia_id`,`nombre`);--> statement-breakpoint
CREATE TABLE `grupo_participante` (
	`grupo_id` text NOT NULL,
	`escuela_id` text NOT NULL,
	FOREIGN KEY (`grupo_id`) REFERENCES `grupo`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`escuela_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `grupo_participante_pk` ON `grupo_participante` (`grupo_id`,`escuela_id`);--> statement-breakpoint
CREATE TABLE `participacion` (
	`competencia_id` text NOT NULL,
	`escuela_id` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`competencia_id`) REFERENCES `competencia`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`escuela_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `participacion_pk` ON `participacion` (`competencia_id`,`escuela_id`);--> statement-breakpoint
CREATE TABLE `publicacion` (
	`edicion_id` text NOT NULL,
	`version` integer NOT NULL,
	`archivo` text NOT NULL,
	`bytes` integer NOT NULL,
	`encuentros` integer NOT NULL,
	`publicado_por` text NOT NULL,
	`publicado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`edicion_id`) REFERENCES `edicion`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `publicacion_pk` ON `publicacion` (`edicion_id`,`version`);--> statement-breakpoint
CREATE TABLE `sorteo` (
	`id` text PRIMARY KEY NOT NULL,
	`competencia_id` text NOT NULL,
	`semilla` text NOT NULL,
	`algoritmo` text NOT NULL,
	`numero_grupos` integer NOT NULL,
	`participantes` text NOT NULL,
	`resultado` text NOT NULL,
	`ejecutado_por` text NOT NULL,
	`ejecutado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`competencia_id`) REFERENCES `competencia`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sorteo_competencia_uq` ON `sorteo` (`competencia_id`);