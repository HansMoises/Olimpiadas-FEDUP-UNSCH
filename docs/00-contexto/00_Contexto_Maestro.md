# 00 — Contexto Maestro

> Fuente única de verdad del proyecto. Los demás documentos amplían, no contradicen.
> Última actualización: 2026-12-09 · Sprint 0

## 1. Identidad institucional (obligatoria, visible)

- UNIVERSIDAD NACIONAL DE SAN CRISTÓBAL DE HUAMANGA
- Vicerrectorado Académico
- Dirección de Bienestar Universitario
- **18° JUEGOS INTER ESCUELAS 2027 FEDUP UNSCH**
- Organización deportiva: FEDUP UNSCH · Ayacucho, Perú
- Eslogan provisional: *31 escuelas, una sola pasión.*
- Nombre técnico (no visible como marca): `UNSCH SPORTS`

## 2. Hechos aportados por el solicitante

| Hecho | Estado |
|---|---|
| La UNSCH tiene 31 escuelas profesionales (lista en §4) | Aportado por el solicitante; pendiente de validación oficial |
| Se realizaron 17 ediciones previas; 2027 es la 18.ª | Aportado por el solicitante |
| El evento dura 8 días: D1 inauguración, D2 inicio de la fase de grupos, D3–D7 desarrollo, D8 finales, premiación y clausura | Aportado por el solicitante; las fechas exactas están por confirmar |
| Disciplinas: 7 colectivas y 8 individuales (§5) | Aportado por el solicitante; modalidades sujetas a reglamento |
| Pruebas de atletismo y natación | **Propuestas configurables**, no oficiales |
| Dominio `mesa-maestra.site` en Cloudflare Free | Aportado por el solicitante; sin verificar (CLI sin sesión) |

## 3. Problema

No existe una plataforma centralizada para consultar la programación, los resultados, las clasificaciones, el medallero y el historial, ni para gestionar administrativamente las competencias con trazabilidad. Se desconoce el tráfico esperado, y la infraestructura debe ser de costo cero dentro de las cuotas gratuitas.

## 4. Escuelas profesionales (31)

Administración de Empresas · Agronomía · Antropología Social · Arqueología e Historia · Arquitectura · Biología · Ciencias de la Comunicación · Ciencias Físico-Matemáticas · Contabilidad y Auditoría · Derecho · Economía · Educación Física · Educación Inicial · Educación Primaria · Educación Secundaria · Enfermería · Farmacia y Bioquímica · Ingeniería Agrícola · Ingeniería Agroforestal · Ingeniería Agroindustrial · Ingeniería Ambiental · Ingeniería Civil · Ingeniería de Minas · Ingeniería de Sistemas · Ingeniería en Industrias Alimentarias · Ingeniería Química · Medicina Humana · Medicina Veterinaria · Obstetricia · Psicología · Trabajo Social.

No se asume que todas las escuelas participan en todas las disciplinas.

## 5. Disciplinas

- **Colectivas:** Vóley V/M, Futsal V/M, Básquetbol V/M, Fútbol V.
- **Individuales:** Wushu Taolu, Wushu Sanda, Frontón damas/varones, Kickboxing, Karate, Atletismo, Natación.
- Cada disciplina tiene su propio modelo de resultado y de clasificación. No hay una puntuación única para todos los deportes.

## 6. Entornos del sistema

- **Público:** consulta sin registro.
- **Administrativo:** RBAC con 8 roles iniciales (ver `01-analisis/06_Requisitos_Preliminares.md` §3).

## 7. Restricciones

Cloudflare Free con objetivo de S/ 0 adicional al mes, sin compras ni activación de facturación sin autorización. No se tocan DNS ni servicios de Mesa Maestra sin aprobación. Se cumple la Ley N.º 29733 (minimización de datos personales) y WCAG 2.2 AA.

## 8. Documentos relacionados

- Visión, alcance: `01_Vision_Proyecto.md`, `../01-analisis/04_Alcance.md`
- Requisitos y reglas: `../01-analisis/06_Requisitos_Preliminares.md`, `../01-analisis/08_Reglas_Negocio.md`
- Cloudflare: `../09-despliegue/35_Cloudflare.md`, `../03-arquitectura/30_Estrategia_Cache.md`
- Gestión: `../11-gestion-proyecto/`
- Recursos gráficos: `47_Fuentes_Recursos.md` · Pendientes: `Pendientes_Validacion.md`
