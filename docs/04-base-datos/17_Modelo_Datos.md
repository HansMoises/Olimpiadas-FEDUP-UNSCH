# 17 — Modelo de datos conceptual (Sprint 1, borrador)

> Modelo conceptual. El modelo físico de D1 (tipos, índices, CHECK) se detalla en el Sprint 2 en `18_Diccionario_Datos.md` y en las migraciones.
> Se consolidaron entidades del prompt para evitar redundancia: `Combate`/`Asalto` y `Serie`/`Carril` se modelan como **Encuentro** + **EncuentroParticipante** + **ResultadoParcial**, con `tipo_encuentro` (PARTIDO, SERIE, COMBATE, FINAL_CAMPO). `Comunicado` es una `Noticia` con tipo.

## Diagrama ER (núcleo deportivo)

```mermaid
erDiagram
  EDICION ||--o{ COMPETENCIA : organiza
  EDICION ||--o{ INSCRIPCION : recibe
  ESCUELA ||--o{ DEPORTISTA : pertenece
  ESCUELA ||--o{ EQUIPO : inscribe
  DISCIPLINA ||--o{ PRUEBA : define
  PRUEBA ||--o{ COMPETENCIA : "se disputa en"
  CATEGORIA ||--o{ COMPETENCIA : clasifica
  REGLA_COMPETICION ||--o{ COMPETENCIA : "rige (versionada)"
  COMPETENCIA ||--o{ FASE : tiene
  FASE ||--o{ GRUPO : contiene
  GRUPO ||--o{ GRUPO_PARTICIPANTE : agrupa
  FASE ||--o{ ENCUENTRO : programa
  SEDE ||--o{ ENCUENTRO : alberga
  ENCUENTRO ||--o{ ENCUENTRO_PARTICIPANTE : enfrenta
  INSCRIPCION ||--o{ ENCUENTRO_PARTICIPANTE : participa
  EQUIPO ||--o{ EQUIPO_DEPORTISTA : integra
  DEPORTISTA ||--o{ EQUIPO_DEPORTISTA : juega
  ENCUENTRO ||--o{ RESULTADO : registra
  RESULTADO ||--o{ RESULTADO_PARCIAL : detalla
  RESULTADO ||--o{ VALIDACION : revisa
  ENCUENTRO ||--o{ EVENTO_DEPORTIVO : narra
  COMPETENCIA ||--o{ MEDALLA : otorga
  INSCRIPCION ||--o{ MEDALLA : recibe

  EDICION {
    int id PK
    int numero UK "18"
    int anio
    text estado "BORRADOR|ABIERTA|EN_CURSO|CERRADA"
    text fecha_inicio "nullable hasta confirmar"
  }
  INSCRIPCION {
    int id PK
    int edicion_id FK
    int competencia_id FK
    int equipo_id FK "nullable (individual)"
    int deportista_id FK "nullable (colectivo)"
    text estado
  }
  ENCUENTRO {
    int id PK
    int fase_id FK
    int sede_id FK
    text tipo "PARTIDO|SERIE|COMBATE|FINAL_CAMPO"
    text inicio_utc
    text estado "PROGRAMADO|EN_CURSO|FINALIZADO|REPROGRAMADO|SUSPENDIDO"
    int version "concurrencia optimista"
  }
  ENCUENTRO_PARTICIPANTE {
    int id PK
    int encuentro_id FK
    int inscripcion_id FK
    int carril "nullable"
    int orden
  }
  RESULTADO {
    int id PK
    int encuentro_id FK
    int version
    text estado "BORRADOR|PENDIENTE|RECHAZADO|VALIDADO|PUBLICADO|CORREGIDO|ANULADO"
    text idempotency_key UK
    int registrado_por FK
  }
  RESULTADO_PARCIAL {
    int id PK
    int resultado_id FK
    int encuentro_participante_id FK
    text periodo "set, cuarto, asalto, intento, parcial 50 m"
    int valor_entero "goles, puntos, centesimas o mm"
    text unidad
    text estado_participacion "OK|DNS|DNF|DQ|RET"
  }
  REGLA_COMPETICION {
    int id PK
    text codigo
    int version
    text definicion_json "puntos por victoria, desempates, formato"
    text estado "PROPUESTA|APROBADA"
  }
```

## Entidades de soporte (sin diagrama)
`USUARIO`, `ROL`, `PERMISO`, `USUARIO_ROL` (con alcance `escuela_id`/`disciplina_id` opcional), `ROL_PERMISO`, `AUDITORIA` (solo inserción), `PUBLICACION` (versión de instantánea, manifiesto y estado), `SORTEO` (semilla, algoritmo y resultado JSON), `RECORD`, `NOTICIA`, `DOCUMENTO` (versión), `RECURSO_MULTIMEDIA`, `REPORTE`, `NOTIFICACION`, `DELEGACION`, `DELEGADO`, `MODALIDAD`.

## Decisiones de modelado
- **Clasificaciones y medallero son vistas calculadas**, no tablas editables. Se materializan en las instantáneas de publicación y así se evita la inconsistencia.
- `valor_entero` + `unidad` cubren todos los deportes (ADR-003). La comparación solo se permite con la misma `prueba_id`, categoría y unidad (RN-028).
- Los resultados nunca se sobrescriben: una corrección crea una `version` nueva y marca la anterior como `CORREGIDO` (RN-015).
- Los datos personales del deportista que se publican se limitan a nombre visible, escuela y disciplina (RN-030). El documento de identidad, si se requiere para validar la inscripción, se guarda separado y nunca se exporta.
