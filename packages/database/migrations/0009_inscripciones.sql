CREATE TABLE `deportista` (
	`id` text PRIMARY KEY NOT NULL,
	`edicion_id` text NOT NULL,
	`escuela_id` text NOT NULL,
	`codigo_matricula` text,
	`nombres` text NOT NULL,
	`apellidos` text NOT NULL,
	`rama` text NOT NULL,
	`consiente_publicar` integer DEFAULT false NOT NULL,
	`consentimiento_en` text,
	`consentimiento_por` text,
	`anonimizado_en` text,
	`creado_por` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`edicion_id`) REFERENCES `edicion`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`escuela_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `deportista_codigo_uq` ON `deportista` (`edicion_id`,`codigo_matricula`);--> statement-breakpoint
CREATE INDEX `deportista_escuela_idx` ON `deportista` (`escuela_id`);--> statement-breakpoint
CREATE TABLE `inscripcion` (
	`id` text PRIMARY KEY NOT NULL,
	`deportista_id` text NOT NULL,
	`competencia_id` text NOT NULL,
	`estado` text NOT NULL,
	`motivo` text,
	`solicitada_por` text NOT NULL,
	`solicitada_en` text NOT NULL,
	`resuelta_por` text,
	`resuelta_en` text,
	FOREIGN KEY (`deportista_id`) REFERENCES `deportista`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`competencia_id`) REFERENCES `competencia`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `inscripcion_uq` ON `inscripcion` (`deportista_id`,`competencia_id`);--> statement-breakpoint
CREATE INDEX `inscripcion_estado_idx` ON `inscripcion` (`estado`);--> statement-breakpoint
ALTER TABLE `participante` ADD `deportista_id` text REFERENCES deportista(id);