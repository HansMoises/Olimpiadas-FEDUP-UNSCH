CREATE TABLE `hoja` (
	`id` text PRIMARY KEY NOT NULL,
	`prueba_id` text NOT NULL,
	`ronda` text NOT NULL,
	`numero` integer NOT NULL,
	`sede_id` text,
	`inicio` text,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`prueba_id`) REFERENCES `prueba`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sede_id`) REFERENCES `sede`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `hoja_numero_uq` ON `hoja` (`prueba_id`,`ronda`,`numero`);--> statement-breakpoint
CREATE TABLE `hoja_entrada` (
	`hoja_id` text NOT NULL,
	`participante_id` text NOT NULL,
	`carril` integer NOT NULL,
	FOREIGN KEY (`hoja_id`) REFERENCES `hoja`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`participante_id`) REFERENCES `participante`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `hoja_entrada_participante_uq` ON `hoja_entrada` (`hoja_id`,`participante_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `hoja_entrada_carril_uq` ON `hoja_entrada` (`hoja_id`,`carril`);--> statement-breakpoint
CREATE TABLE `participante` (
	`id` text PRIMARY KEY NOT NULL,
	`edicion_id` text NOT NULL,
	`escuela_id` text NOT NULL,
	`etiqueta` text NOT NULL,
	`es_demo` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`edicion_id`) REFERENCES `edicion`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`escuela_id`) REFERENCES `escuela`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `participante_etiqueta_uq` ON `participante` (`edicion_id`,`escuela_id`,`etiqueta`);--> statement-breakpoint
CREATE TABLE `resultado_individual` (
	`id` text PRIMARY KEY NOT NULL,
	`hoja_id` text NOT NULL,
	`version` integer NOT NULL,
	`estado` text NOT NULL,
	`datos` text NOT NULL,
	`registrado_por` text NOT NULL,
	`registrado_en` text NOT NULL,
	`validado_por` text,
	`validado_en` text,
	`motivo` text,
	FOREIGN KEY (`hoja_id`) REFERENCES `hoja`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `resultado_individual_version_uq` ON `resultado_individual` (`hoja_id`,`version`);--> statement-breakpoint
CREATE INDEX `resultado_individual_estado_idx` ON `resultado_individual` (`estado`);