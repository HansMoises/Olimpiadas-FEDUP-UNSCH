CREATE TABLE `auditoria` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`instante` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`usuario_id` text NOT NULL,
	`accion` text NOT NULL,
	`entidad` text NOT NULL,
	`entidad_id` text NOT NULL,
	`antes` text,
	`despues` text,
	`motivo` text,
	`ip_truncada` text,
	`clave_idempotencia` text,
	CONSTRAINT "auditoria_accion_no_vacia" CHECK(length("auditoria"."accion") > 0)
);
--> statement-breakpoint
CREATE INDEX `auditoria_entidad_idx` ON `auditoria` (`entidad`,`entidad_id`);--> statement-breakpoint
CREATE INDEX `auditoria_usuario_idx` ON `auditoria` (`usuario_id`);--> statement-breakpoint
CREATE TABLE `disciplina` (
	`id` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`tipo` text NOT NULL,
	`tipo_encuentro` text NOT NULL,
	`es_demo` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `disciplina_nombre_uq` ON `disciplina` (`nombre`);--> statement-breakpoint
CREATE TABLE `edicion` (
	`id` text PRIMARY KEY NOT NULL,
	`numero` integer NOT NULL,
	`anio` integer NOT NULL,
	`nombre` text NOT NULL,
	`estado` text DEFAULT 'BORRADOR' NOT NULL,
	`fecha_inicio` text,
	`fecha_fin` text,
	`zona_horaria` text DEFAULT 'America/Lima' NOT NULL,
	`es_demo` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `edicion_numero_uq` ON `edicion` (`numero`);--> statement-breakpoint
CREATE TABLE `escuela` (
	`id` text PRIMARY KEY NOT NULL,
	`codigo` text NOT NULL,
	`nombre` text NOT NULL,
	`facultad` text,
	`activa` integer DEFAULT true NOT NULL,
	`es_demo` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `escuela_codigo_uq` ON `escuela` (`codigo`);--> statement-breakpoint
CREATE TABLE `sede` (
	`id` text PRIMARY KEY NOT NULL,
	`nombre` text NOT NULL,
	`direccion` text,
	`latitud` text,
	`longitud` text,
	`es_demo` integer DEFAULT false NOT NULL,
	`creado_en` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
