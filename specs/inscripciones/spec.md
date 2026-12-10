# Spec — Usuarios y roles; deportistas e inscripciones (EP-02/EP-04, Sprint 11)

## 11A — Usuarios y roles (HU-011, RF-032)
- `GET /admin/usuarios` (`usuario.gestionar`): usuarios con sus roles vigentes.
- `POST /admin/usuarios` (`usuario.gestionar`): crea una cuenta por correo (en minúsculas, único) y su primer rol en una sola operación auditada.
- Se reutilizan `POST/DELETE /admin/usuarios/{id}/roles` (asignar y revocar, con motivo).
- Página «Usuarios»: alta con rol y alcance (global, escuela o disciplina), lista y revocación.
- **Cloudflare Access sigue siendo la puerta:** cada correo nuevo debe agregarse también a la política de Access. La página lo recuerda; el sistema no tiene un token para modificar Access.

## 11B — Deportistas e inscripciones (HU-022, RF-006, ADR-012)
- **Deportista** (por edición): escuela, código de matrícula (único por edición: RN-007), nombres, apellidos y rama (Varones/Mujeres, para la elegibilidad).
- **Consentimiento** de publicación de nombre: sí/no, fecha y quién lo registró (el delegado declara contar con la ficha firmada). Es revocable en cualquier momento; la siguiente publicación ya oculta el nombre.
- **Inscripción** de un deportista en una competencia: única por competencia (RN-010). Estado `PENDIENTE` → `APROBADA` / `RECHAZADA` (con motivo). La aprueba la organización (`inscripcion.aprobar`), nunca el delegado.
- **Alcance**: el delegado solo ve, crea y edita deportistas de su escuela (`inscripcion.gestionar` con alcance ESCUELA); la organización ve todo.
- **Elegibilidad básica**: la rama del deportista debe coincidir con la de la competencia (salvo Mixto o «por definir»). Los cupos y requisitos académicos dependen del reglamento (RN-008, PV).
- **Baja**: sin participaciones, se elimina el deportista; con resultados publicados, se **anonimiza** (nombres «Retirado», sin código ni consentimiento) para conservar los resultados.
- **Privacidad**: ninguna respuesta pública incluye el código; la auditoría no guarda nombres ni códigos (solo ids y nombres de campos).

## Integración con resultados individuales
Al fijar las entradas de una hoja (Sprint 7) se puede elegir un **deportista con inscripción aprobada** en esa competencia; sin inscritos, se mantiene el participante demostrativo. La etiqueta pública se calcula **al publicar**: el nombre si hay consentimiento vigente; si no, «Deportista de [Escuela]».

## Criterios de aceptación
- CA1: Un delegado de la escuela A no ve ni crea deportistas de la escuela B (403).
- CA2: El mismo código de matrícula no puede inscribirse dos veces en la edición (409, RN-007), ni el mismo deportista dos veces en una competencia (409, RN-010).
- CA3: Un delegado no puede aprobar; un organizador aprueba o rechaza con motivo.
- CA4: Rama incompatible → 422.
- CA5: La instantánea muestra el nombre solo con consentimiento vigente; al revocarlo, la siguiente publicación muestra «Deportista de [Escuela]»; el código nunca aparece.
- CA6: La auditoría no contiene nombres ni códigos.
- CA7: Una baja con resultados anonimiza; sin resultados, elimina.
- CA8: Solo `usuario.gestionar` crea cuentas o asigna roles; el correo es único.

## Trazabilidad
EP-02/EP-04 · RF-006/032 · RN-007/008/010/030 · HU-011/022 · ADR-012 · PV-11.
