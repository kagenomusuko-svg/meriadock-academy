# Etapa funcional 01 de Academia — Mapa rector

- **Fecha de apertura:** 2026-12-21 (D-56).
- **Antecedente:** el programa de transformación visual está **cerrado** (D-55). Su expediente, `docs/transformacion-visual/`, no se modifica salvo para remitir a este directorio. Sus reglas permanentes, `AGENTS.md` y `docs/transformacion-visual/README.md`, siguen vigentes.
- **Autoridad:** la dirección establece objetivos, resuelve decisiones y emite dictámenes. El equipo de desarrollo ejecuta las labores técnicas. Ninguna fase ni incremento se aprueba a sí mismo.

## 1. Decisiones de apertura (D-56, 2026-12-21)

| # | Decisión | Resolución de la dirección |
| --- | --- | --- |
| E-1 | Modelo de trabajo | **M-1: desarrollo latente con interruptor** (§2). M-2, la separación temporal como en D-29, sólo si un incremento exige migraciones o cambios transversales, previa decisión |
| E-2 | Alcance | **Pendientes de seguimiento y estudio de viabilidad de D-52** (§3) |
| E-3 | Estudio de D-52 | **Autorizado**, sin código, con acceso de **sólo lectura** al repositorio `kagenomusuko-svg/prometeo` y al plan rector de Prometeo en `ecosistema-meriadock` |
| E-4 | Marco documental | **Nuevo mapa rector**: este documento |

## 2. Modelo de trabajo M-1

Tras HC-01, cada push a `main` se publica en producción (RG-27). Por eso:

1. Todo incremento con código llega a `main` **inactivo en producción**, detrás de una variable de servidor propia (`ACADEMIA_<INCREMENTO>=1`). El precedente es `ACADEMIA_SISTEMA_VISUAL`.
2. El interruptor es completo. Desactivado:
   - las rutas nuevas responden 404;
   - no aparecen enlaces ni elementos nuevos;
   - no se hacen consultas nuevas;
   - lo existente se comporta exactamente igual.
3. Las pruebas cubren las **dos posiciones** del interruptor. La regresión completa se ejecuta con el interruptor desactivado, que es la situación de producción.
4. **Activación:** la autoriza la dirección y la ejecuta el operador externo, definiendo la variable y volviendo a desplegar. **Reversión:** retirar la variable y volver a desplegar.
5. Los push sólo documentales se publican sin efecto en la aplicación.
6. **Condiciones que se mantienen:**
   - Supabase, credenciales, permisos, políticas y Prometeo: sin modificaciones sin autorización específica; toda migración la ejecuta el operador;
   - sitio institucional sin cambios;
   - CSP en modo informativo;
   - sólo `main`, sin force push;
   - D-03 (capturas sin datos personales), D-11 (sin usuarios ficticios en producción) y `AGENTS.md`.
   - Los repositorios de consulta (`prometeo`, `ecosistema-meriadock`, `meriadock-site`, `diplomados` y `publicaciones`) sólo se leen.

## 3. Alcance de la etapa

| Id | Objeto | Tipo | Estado |
| --- | --- | --- | --- |
| EF-01 | Pendientes en seguimiento: **O-1 / RG-32**, ejecutar la ampliación autorizada (D-53) y comprobar la Biblioteca; **CV-CERT-01**, resultados de Q1 y Q2. Siguen en seguimiento sin plazo: RG-24-R, RG-06 y 8c-L | Operador y comprobación | Pendiente del operador |
| EF-02 | **Estudio de viabilidad de D-52**, el entorno didáctico de Prometeo: lectura y análisis, sin código | Estudio | **Entregado para dictamen** (`01_EF-02_ESTUDIO_VIABILIDAD_PROMETEO_DIDACTICO.md`): viable; propuesta, la opción A como piloto; decisiones G-1 a G-4 |
| EF-03 | **Piloto de práctica guiada con Prometeo** (D-57): tipo de recurso «Práctica con Prometeo» en las sesiones, latente tras `ACADEMIA_PROMETEO_DIDACTICO`, con plantilla para la autoría | Implementación latente (M-1) | **APROBADA** (D-58), latente en producción (`02_EF-03_PILOTO_PRACTICA_PROMETEO.md`). La activación espera los casos del piloto, las concesiones de acceso y su autorización |

Cualquier implementación derivada del estudio requiere una decisión posterior de la dirección, con su alcance y su interruptor. Para EF-03 la da D-57.

## 4. Registro de decisiones de la etapa

| Id | Decisión | Contenido |
| --- | --- | --- |
| D-56 | Apertura de la etapa funcional 01 (2026-12-21) | E-1 a E-4, según §1 |
| D-57 | Dictamen del estudio EF-02 (2026-12-21) | **G-1:** opción **A, práctica guiada, como piloto**. **G-2:** la cuestión de qué rige en Prometeo (la isla o su plan rector, MA-10 y fase 12) se **difiere**: no bloquea A y se resolverá antes de cualquier opción B. **G-3:** acceso al piloto por **concesión individual** desde Academia (F07-05); sin acceso se puede leer el caso y la solución. **G-4:** piloto en el diplomado ***Autodeterminación causal***; la dirección o su autor aportan los casos y soluciones, y el equipo, el formato y una plantilla |
| D-58 | Dictamen de EF-03 (2026-12-22) | La dirección **aprueba** EF-03: implementación latente tras `ACADEMIA_PROMETEO_DIDACTICO`, sin activar. La activación sigue la secuencia del informe 02, §6, y requiere autorización expresa |
