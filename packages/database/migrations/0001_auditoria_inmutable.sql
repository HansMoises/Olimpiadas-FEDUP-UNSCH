-- RF-033 / RN-016: la auditoría es inmutable. Ni la aplicación ni un administrador pueden editarla o borrarla.
CREATE TRIGGER `auditoria_sin_update` BEFORE UPDATE ON `auditoria`
BEGIN
  SELECT RAISE(ABORT, 'La auditoría es inmutable: UPDATE no permitido');
END;
--> statement-breakpoint
CREATE TRIGGER `auditoria_sin_delete` BEFORE DELETE ON `auditoria`
BEGIN
  SELECT RAISE(ABORT, 'La auditoría es inmutable: DELETE no permitido');
END;
