CREATE TABLE `regla_competicion` (
	`id` text PRIMARY KEY NOT NULL,
	`disciplina_id` text NOT NULL,
	`version` integer NOT NULL,
	`formato` text NOT NULL,
	`puntos_victoria` integer NOT NULL,
	`puntos_empate` integer NOT NULL,
	`puntos_derrota` integer NOT NULL,
	`permite_empate` integer NOT NULL,
	`desempates` text NOT NULL,
	`estado` text DEFAULT 'PROPUESTA' NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`disciplina_id`) REFERENCES `disciplina`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `regla_uq` ON `regla_competicion` (`disciplina_id`,`version`);--> statement-breakpoint
CREATE TABLE `resultado` (
	`id` text PRIMARY KEY NOT NULL,
	`encuentro_id` text NOT NULL,
	`version` integer NOT NULL,
	`estado` text NOT NULL,
	`parciales` text NOT NULL,
	`marcador_local` integer NOT NULL,
	`marcador_visitante` integer NOT NULL,
	`ganador` text NOT NULL,
	`regla_id` text NOT NULL,
	`registrado_por` text NOT NULL,
	`registrado_en` text NOT NULL,
	`validado_por` text,
	`validado_en` text,
	`motivo` text,
	FOREIGN KEY (`encuentro_id`) REFERENCES `encuentro`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`regla_id`) REFERENCES `regla_competicion`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `resultado_version_uq` ON `resultado` (`encuentro_id`,`version`);--> statement-breakpoint
CREATE INDEX `resultado_estado_idx` ON `resultado` (`estado`);