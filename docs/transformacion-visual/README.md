# Transformación visual y experiencia académica de Academia Meriadock

Expediente del proyecto de transformación visual de Academia Meriadock, perteneciente al Centro Multidisciplinario Meriadock Formación y Asesoría, A.C.

Este directorio debe poder leerse sin el contexto de conversaciones previas. Es la fuente documental del proyecto; no sustituye a `AGENTS.md`, `README.md`, `docs/ALTA_DE_NUEVOS_CURSOS.md` ni `docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`, que conservan su autoridad sobre Formación.

> **Programa cerrado (2026-12-21, D-55).** El trabajo posterior continúa en [`../etapa-funcional-01/`](../etapa-funcional-01/00_MAPA_RECTOR.md) (D-56).

## Estado vigente

| Fase | Objeto | Estado |
| --- | --- | --- |
| 01 | Inventario técnico y especificación de correspondencia visual | **CERRADA_POSITIVA** (2026-12-17) |
| 02 | Sistema visual, componentes comunes y navegación | **CERRADA_POSITIVA** (2026-12-17) |
| 03 | Portal público, autenticación y registro | **CERRADA_POSITIVA** (2026-12-17); se conservan los pendientes de validación con el servicio real |
| 04 | Portal académico, resumen y perfil | **CERRADA_POSITIVA** (2026-12-18); se conservan los pendientes de validación con el servicio real |
| 05 | Formación, cursos, sesiones, recursos y evaluaciones | **CERRADA_POSITIVA** (2026-12-18, sobre `b6dc056`); RG-26 trasladado a la fase 06; se conservan los pendientes de validación con el servicio real |
| 06 | Validación integral y control de regresiones | **CERRADA_POSITIVA** (2026-12-19, D-38; sobre `4561ec7`). Informes 12, 13 y 14 y dictamen técnico final (documento 15). Se conservan como seguimiento los pendientes complementarios del documento 15, §3 |
| 07 | Ampliación funcional posterior | **CERRADA_POSITIVA** (2026-12-20, D-51) con F07-01 a F07-05 en producción (D-50; informes 16 a 21). O-1 en seguimiento posterior, sin bloquear (D-54). Las candidatas no abiertas salen del programa |
| HC-01 | Hito final: restitución de la configuración original de Vercel (aprobación de la versión definitiva, promoción deliberada, verificación, `autoAssignCustomDomains: true`, verificación de la restitución y acta de cierre) | **CUMPLIDO** (2026-12-21, D-55): **programa cerrado**. Siguiente etapa en deliberación (documento 24) |

> **El cierre de las fases de implementación no autoriza la puesta en producción.** La apertura de Academia al público requiere una decisión expresa de la dirección, posterior a la fase 06.

Autoridad de transición: **la dirección del proyecto**, mediante autorización expresa. Ningún agente, operador, commit, documento o ejecución de CI promueve una fase por sí mismo (véase la regla transversal de fases de Ecosistema Meriadock).

> **Capturas de referencia.** Las 13 capturas entregadas el 2026-12-17 (todas de móvil) se examinaron individualmente y se registraron como CAP-01 a CAP-13 en `02_CORRESPONDENCIA_VISUAL.md` (revisión 2). Contienen datos personales y material de terceros: **no se versionan** en este repositorio y sus datos personales no se transcriben. No hay capturas de tableta ni de escritorio: por decisión de la dirección (D-16) serán similares a las de móvil, sólo que más grandes (regla en §5.4). Las pantallas sin captura (lectura, evaluación, listados, certificado) son composiciones derivadas.

## Documentos

1. [`00_MAPA_RECTOR.md`](./00_MAPA_RECTOR.md) — fases, alcance, productos, criterios de revisión, dependencias, condiciones de cierre y archivos previstos por fase.
2. [`01_INVENTARIO_TECNICO.md`](./01_INVENTARIO_TECNICO.md) — commit de partida, fuentes consultadas, rutas, componentes, estilos, contratos, funciones y defectos preexistentes.
3. [`02_CORRESPONDENCIA_VISUAL.md`](./02_CORRESPONDENCIA_VISUAL.md) — registro de capturas, matriz de correspondencia, diferencias visuales y funcionales, especificación visual y criterios verificables de fidelidad.
4. [`03_PROTOCOLO_DE_VALIDACION.md`](./03_PROTOCOLO_DE_VALIDACION.md) — comprobación en móvil, tableta y escritorio; pruebas de regresión de autenticación y de flujos académicos.
5. [`04_RIESGOS_Y_DECISIONES.md`](./04_RIESGOS_Y_DECISIONES.md) — riesgos, decisiones de la dirección (resueltas el 2026-12-17) y registro de transiciones.
6. [`05_INFORME_FASE_02.md`](./05_INFORME_FASE_02.md) — informe de entrega de la fase 02: commits, resultados de verificación, capturas propias ([`capturas-fase-02/`](./capturas-fase-02/)) y pendientes.
7. [`06_INFORME_FASE_03.md`](./06_INFORME_FASE_03.md) — informe de entrega de la fase 03: pantallas, contratos conservados, pruebas en Chromium, WebKit y Firefox, defectos corregidos, desviaciones, limitaciones y capturas ([`capturas-fase-03/`](./capturas-fase-03/)).
8. [`07_AMPLIACION_CORRECTIVA_01_FASE_03.md`](./07_AMPLIACION_CORRECTIVA_01_FASE_03.md) — ampliación correctiva 01 de la fase 03: hallazgos, correcciones, pruebas, resultados, dependencias del servicio real, pendientes trasladados a las fases 04, 05 y 06, y capturas de las pantallas modificadas ([`capturas-fase-03-ac01/`](./capturas-fase-03-ac01/)).
9. [`08_INFORME_FASE_04.md`](./08_INFORME_FASE_04.md) — informe de entrega de la fase 04: redirecciones de alta y restablecimiento, corrección O-03-04, resumen académico con la trazabilidad de sus indicadores, perfil, administración, configuración independiente del servicio real, pruebas, desviaciones, pendientes y capturas ([`capturas-fase-04/`](./capturas-fase-04/)).
10. [`09_INFORME_FASE_05.md`](./09_INFORME_FASE_05.md) — informe de entrega de la fase 05: Formación («Catálogo académico» y «Mis programas»), programa con pestañas, sesión, lectura editorial, autoevaluaciones con protección de respuestas, entorno del certificado, O-03-04 en Formación, trazabilidad, rendimiento de consultas, pruebas, desviaciones, pendientes y capturas ([`capturas-fase-05/`](./capturas-fase-05/)).
11. [`10_AMPLIACION_CORRECTIVA_01_FASE_05.md`](./10_AMPLIACION_CORRECTIVA_01_FASE_05.md) — ampliación correctiva 01 de la fase 05: estabilidad de la prueba del resumen, cotejo de los tres diplomados ([matriz de 48 sesiones](./ampliacion-correctiva-01-fase-05/MATRIZ_DE_COTEJO_DIPLOMADOS.md)), identidad y títulos de las lecturas, integridad del resultado de la autoevaluación, protección evaluativa, excepciones académicas, pendientes del servicio real y capturas complementarias ([`capturas-fase-05-ac01/`](./capturas-fase-05-ac01/)).
12. [`11_AMPLIACION_CORRECTIVA_02_FASE_05.md`](./11_AMPLIACION_CORRECTIVA_02_FASE_05.md) — ampliación correctiva 02 de la fase 05: integridad de la retroalimentación parcial, distinción entre el estado del historial y el envío actual, ocultación general del control editorial y de las rutas internas del corpus (E-1), criterios E-2 a E-6 y rectificación del inventario de E-6, riesgo de consumo de GitHub como comprobación obligatoria de la fase 06, pruebas y capturas complementarias ([`capturas-fase-05-ac02/`](./capturas-fase-05-ac02/)).
13. [`12_INFORME_FASE_06.md`](./12_INFORME_FASE_06.md) — informe de la fase 06: regresión completa por clase de resultado, RG-26 caracterizado, validación integral, recorridos de los tres diplomados, consumo de GitHub (RG-24, simulado), servicios reales, hallazgos consolidados, condiciones del dictamen y valoración de la preparación operativa. Anexos en [`fase-06/`](./fase-06/) (00 a 05) y evidencia gráfica en [`capturas-fase-06/`](./capturas-fase-06/).
14. [`13_AMPLIACION_CORRECTIVA_01_FASE_06.md`](./13_AMPLIACION_CORRECTIVA_01_FASE_06.md) — ampliación correctiva 01 de la fase 06: gobierno del despliegue (RG-27), resolución de RG-26 (A-2 y B-1), correcciones visuales V-01 a V-04 y V-10, integridad documental de los certificados (V-06 y V-11), optimización del consumo de GitHub (RG-24) y estudio de arquitectura editorial, cabeceras de seguridad (SEG-01), preparación de servicios reales, verificación y regresión. Anexos en [`fase-06-ac01/`](./fase-06-ac01/) (01 a 07) y hojas comparativas en [`capturas-fase-06-ac01/`](./capturas-fase-06-ac01/).
15. [`14_VERIFICACION_POSTPROMOCION_Y_PROTOCOLO_DE_DIRECCION.md`](./14_VERIFICACION_POSTPROMOCION_Y_PROTOCOLO_DE_DIRECCION.md): verificación de la AC01 en producción tras su promoción, incidencia INC-01, protocolo de comprobaciones no destructivas de la dirección (servicios reales de Supabase y CV-CERT-01) y condiciones pendientes del dictamen de la fase 06.
16. [`15_DICTAMEN_TECNICO_FASE_06_Y_PREPARACION_FASE_07.md`](./15_DICTAMEN_TECNICO_FASE_06_Y_PREPARACION_FASE_07.md) — dictamen técnico final de la fase 06 (resultados de Q3 y Q4, criterios originales de cierre, desviaciones residuales) y preparación de la apertura de la fase 07 (condiciones, procedimiento por funcionalidad, candidatas y propuesta F07-01).
17. [`16_F07-01_BIBLIOTECA_Y_LECTOR.md`](./16_F07-01_BIBLIOTECA_Y_LECTOR.md) — F07-01: inventario de publicaciones, decisiones D-39, implementación de la Biblioteca y del lector integrado, verificación con datos simulados y reales, operaciones del operador y observaciones.
18. [`17_F07-02_ACCESOS_A_PROGRAMAS.md`](./17_F07-02_ACCESOS_A_PROGRAMAS.md) — F07-02: inventario de `course_access_grants`, decisiones D-42, diseño sin migraciones con contrato provisional, implementación de las concesiones individuales, verificación y consulta de sólo lectura Q5.
19. [`18_F07-03_PREGUNTAS_FRECUENTES.md`](./18_F07-03_PREGUNTAS_FRECUENTES.md) — F07-03: preguntas frecuentes (FD-11), decisiones D-44, contenido con sus fuentes, implementación de la página pública y verificación.
20. [`19_F07-04_CURSOS_GRATUITOS_Y_DE_PAGO.md`](./19_F07-04_CURSOS_GRATUITOS_Y_DE_PAGO.md) — F07-04: inventario de precios y pagos, decisiones D-45, diseño sin migraciones con unidad provisional, implementación, verificación y consulta de sólo lectura Q6.
21. [`20_F07-05_PROMETEO_ACADEMICO.md`](./20_F07-05_PROMETEO_ACADEMICO.md) — F07-05: inventario de Prometeo y de `prometeo_access`, decisiones D-47, acceso en el resumen y administración sin migraciones, verificación y consulta de sólo lectura Q7.
22. [`21_F07_CONSULTAS_Q5-Q7_Y_PROMOCION.md`](./21_F07_CONSULTAS_Q5-Q7_Y_PROMOCION.md) — consultas de sólo lectura Q5 a Q7 en una sola sentencia ([`consultas/Q5-Q7_solo_lectura.sql`](./consultas/Q5-Q7_solo_lectura.sql)), consecuencias de cada resultado y secuencia de la promoción única de F07-01 a F07-05.
23. [`22_HC-01_PREPARACION.md`](./22_HC-01_PREPARACION.md) — preparación del hito final HC-01: consecuencia operativa de la restitución, decisiones de la dirección, componentes y su acreditación, y huella de producción previa.
24. [`23_HC-01_ACTA_DE_CIERRE.md`](./23_HC-01_ACTA_DE_CIERRE.md) — acta de cierre del programa: componentes de HC-01, restitución de la asignación automática y su verificación funcional, asuntos en seguimiento y declaración propuesta.
25. [`24_DELIBERACION_SIGUIENTE_ETAPA.md`](./24_DELIBERACION_SIGUIENTE_ETAPA.md) — preparación de la deliberación sobre la siguiente etapa: modelo de trabajo tras HC-01, candidatos (incluido D-52), propuesta del equipo y decisiones de la dirección.

## Reglas permanentes del proyecto

- Trabajo exclusivamente sobre `main`, con commits identificables; sin ramas auxiliares, sin pull requests ordinarios, sin force push.
- Identidad obligatoria: verde azulado `#1E4C45`, plata `#D9D9D9`, EB Garamond, sello `https://www.meriadock.org.mx/ac_seal.png` enlazado a `https://www.meriadock.org.mx/home`.
- La referencia visual autoriza a reproducir composición, proporciones, jerarquías, organización de componentes, navegación y experiencia de usuario mediante implementación propia. **No** autoriza copiar código, logotipos, fotografías, contenidos políticos ni otros recursos gráficos de terceros, ni conservar guinda y dorado como identidad.
- No se inventan datos académicos, matrículas, calendarios, convocatorias, certificados, porcentajes ni indicadores.
- Una función de la referencia que no exista en Academia se registra como diferencia funcional y queda fuera de la intervención visual.
- Sin migraciones de Supabase durante la transformación visual salvo autorización expresa.
- La fuente académica en Markdown no se reescribe para resolver problemas de presentación.
