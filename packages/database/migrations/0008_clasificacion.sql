CREATE TABLE `regla_clasificacion` (
	`id` text PRIMARY KEY NOT NULL,
	`edicion_id` text NOT NULL,
	`version` integer NOT NULL,
	`puntos_colectiva` text NOT NULL,
	`puntos_individual` text NOT NULL,
	`bronce_sin_tercer` text,
	`estado` text NOT NULL,
	`creado_por` text NOT NULL,
	`creado_en` text NOT NULL,
	`aprobada_por` text,
	`aprobada_en` text,
	FOREIGN KEY (`edicion_id`) REFERENCES `edicion`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `regla_clasificacion_version_uq` ON `regla_clasificacion` (`edicion_id`,`version`);