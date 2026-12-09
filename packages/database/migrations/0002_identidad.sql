CREATE TABLE `asignacion_rol` (
	`id` text PRIMARY KEY NOT NULL,
	`usuario_id` text NOT NULL,
	`rol` text NOT NULL,
	`alcance_tipo` text NOT NULL,
	`alcance_id` text,
	`otorgada_por` text NOT NULL,
	`otorgada_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`revocada_por` text,
	`revocada_en` text,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuario`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "asignacion_alcance_coherente" CHECK(("asignacion_rol"."alcance_tipo" = 'GLOBAL' AND "asignacion_rol"."alcance_id" IS NULL) OR ("asignacion_rol"."alcance_tipo" <> 'GLOBAL' AND "asignacion_rol"."alcance_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE INDEX `asignacion_usuario_idx` ON `asignacion_rol` (`usuario_id`);--> statement-breakpoint
CREATE TABLE `idempotencia` (
	`clave` text NOT NULL,
	`usuario_id` text NOT NULL,
	`huella` text NOT NULL,
	`estado_http` integer NOT NULL,
	`respuesta` text NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`caduca_en` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idempotencia_pk` ON `idempotencia` (`usuario_id`,`clave`);--> statement-breakpoint
CREATE TABLE `usuario` (
	`id` text PRIMARY KEY NOT NULL,
	`correo` text NOT NULL,
	`nombre` text,
	`activo` integer DEFAULT true NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuario_correo_uq` ON `usuario` (`correo`);