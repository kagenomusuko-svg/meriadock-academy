# Fase 07 — F07-03: preguntas frecuentes (FD-11)

- **Fecha:** 2026-12-20.
- **Estado:** **EN_REVISION**. Entrega del equipo, pendiente de dictamen de la dirección. El dictamen incluye la revisión de la redacción de las 13 respuestas (D-44).
- **Autorización:** D-44 (apertura de F07-03, contenido como borrador verificable, página pública).
- **Commits:** `6c950b0` (implementación), `574e6cc` (documentación), y la corrección de la acción de correo con el cierre de este informe, en `main`. **No está en producción**: sin promoción deliberada, el despliegue queda sin asignar.
- **Restricciones cumplidas:**
  - sin cambios en Supabase, sin consultas nuevas y sin escrituras;
  - sin credenciales, permisos, roles ni políticas nuevos;
  - sin infraestructura nueva; CSP sin cambios;
  - sin cambios en Prometeo ni en el sitio institucional;
  - sólo `main`.

## 1. Decisiones de la dirección (D-44)

| Decisión | Resolución |
| --- | --- |
| Contenido | **Borrador verificable.** Sólo preguntas cuya respuesta describe cómo funciona Academia hoy, cada una con su fuente en el código o en la documentación del proyecto. Sin costos, fechas, plazos ni políticas que no existan. La dirección revisa la redacción en su dictamen |
| Acceso | **Pública**: sin sesión, en el marco público, enlazada desde el pie |

## 2. Inventario

- FD-11 (`02_CORRESPONDENCIA_VISUAL.md`): «Preguntas frecuentes — No existe en Academia — Omitir salvo página real».
- No había contenido de preguntas frecuentes en Academia, en su documentación ni en los textos de la interfaz. Por eso las respuestas se redactaron a partir del comportamiento verificable de la aplicación.
- El pie tenía sólo el correo y el canal de YouTube reales (D-19, FD-10). La nueva entrada no inventa canales.

## 3. Contenido

Cuatro grupos y 13 preguntas, en `src/lib/preguntas-frecuentes.ts`. Cada pregunta guarda su fuente en el campo `fuente`, que no se publica.

| Grupo | Pregunta | Fuente |
| --- | --- | --- |
| Tu cuenta | ¿Qué es Academia Meriadock? | `src/lib/institucional.ts`; comprobación de acceso de servidor en Formación y Biblioteca |
| Tu cuenta | ¿Cómo creo una cuenta? | `RegisterForm.tsx` (campos, longitud mínima); aviso «Solicitud de registro recibida» de `LoginForm.tsx` |
| Tu cuenta | Olvidé mi contraseña, ¿qué hago? | `LoginForm.tsx`; `forgot-password`; `reset-password` («Enlace no válido») |
| Tu cuenta | ¿Cómo actualizo mis datos? | `profile/page.tsx` («Editar datos») |
| Tu cuenta | Mi cuenta aparece suspendida o inactiva. ¿Qué significa? | `account-suspended`, `account-inactive`; correo institucional (D-19) |
| Formación | ¿Cómo inicio un programa? | Catálogo y página del programa («Modalidad de acceso»); RPC `start_course` |
| Formación | ¿Qué significa «Acceso sujeto a autorización»? | `modalidadDeAcceso`; F07-02 (texto del titular); RPC `start_course` |
| Formación | ¿Cómo se acredita un programa? | `docs/ALTA_DE_NUEVOS_CURSOS.md` §11; `CompleteSessionButton`; «Requisito por sesión» |
| Formación | Si no apruebo una autoevaluación, ¿puedo intentarlo de nuevo? | Página de autoevaluación («Enviar un nuevo intento»); §11 («al menos un intento aprobado») |
| Formación | ¿Cuándo y cómo obtengo mi certificado? | `AGENTS.md`; `docs/ALTA_DE_NUEVOS_CURSOS.md` §12; `certificado/[token]` |
| Formación | ¿Cómo se comprueba que un certificado es auténtico? | `src/lib/certificates/qr.ts`; `verificar-certificado/[token]` |
| Biblioteca | ¿Qué ofrece la Biblioteca? | F07-01 (catálogo, ficha, lector y descarga; sólo con sesión, D-39) |
| Contacto | Tengo otra consulta. ¿A dónde me dirijo? | `src/lib/institucional.ts` (correo y «Queremos escucharte», D-19) |

**Dependencias de otros incrementos.** Dos respuestas describen funciones que todavía no están en producción:
- «Acceso sujeto a autorización» depende de F07-02;
- «¿Qué ofrece la Biblioteca?» depende de F07-01.

Si F07-03 se promueve antes que ellos, esas dos respuestas describirían funciones ausentes. Lo coherente es promover F07-03 junto con F07-01 y F07-02, o después de ellos.

## 4. Implementación

| Archivo | Contenido |
| --- | --- |
| `src/lib/preguntas-frecuentes.ts` | Contenido (§3): preguntas, respuestas en párrafos, enlaces de acción y fuente |
| `src/app/preguntas-frecuentes/page.tsx` | Página de servidor, estática y pública. Encabezado con «Ayuda», título y navegación «Temas» por grupos. Cada grupo es una sección con su título. Cada pregunta es un `<details>` cerrado: se abre con el ratón, el teclado o el tacto y funciona sin JavaScript. Las acciones van como enlaces de al menos 44 px debajo de la respuesta (los externos se abren en otra pestaña y lo anuncian) |
| `src/components/navigation/SiteFooter.tsx` | Enlace «Preguntas frecuentes» en la columna de contacto del pie |
| `e2e/marco-publico.spec.ts` | La comprobación de los enlaces del pie admite la nueva ruta interna |

La página usa el marco público y los componentes del sistema visual (fondo de identidad, `Eyebrow`, `AccentTitle`), sin estilos nuevos de identidad.

## 5. Verificación

### 5.1. Pruebas automatizadas

`e2e/f07-preguntas.spec.ts`, en los once proyectos:
- contenido:
  - identificadores únicos;
  - cada pregunta tiene fuente;
  - ninguna respuesta menciona costos, montos, horas, días, semanas ni meses;
  - sólo enlaces a rutas de Academia, al correo institucional o a «Queremos escucharte»;
- servidor: 200 sin sesión, con todas las preguntas en el HTML inicial;
- página:
  - título del documento, títulos de grupo y 13 preguntas cerradas;
  - navegación «Temas» hasta su grupo;
  - apertura y cierre con ratón y con Enter;
  - todas abiertas a la vez;
  - atributos de los enlaces externos;
  - análisis axe (WCAG 2.1 A y AA) con las preguntas cerradas y abiertas;
  - sin desbordamiento horizontal;
  - sin objetivos de menos de 44 × 44 px;
- pie: el enlace lleva a la página desde otra ruta pública;
- sin JavaScript: las preguntas se abren igualmente.

**Defectos hallados y corregidos:**
- durante la prueba: los enlaces dentro del texto de las respuestas medían menos de 44 px en móvil (protocolo §6, sin excepción para enlaces en línea). Las respuestas pasaron a ser párrafos sin enlaces, y las acciones van en una lista de enlaces de tamaño completo debajo de cada respuesta;
- en las capturas: a 390 px, la acción «Escribir a contacto@meriadock.org.mx» partía la dirección en dos líneas. Pasó a «Escribir por correo»; la dirección sigue escrita en la respuesta.

**Resultados:**
- F07-03 y marco público: **121/121**.
- Regresión completa: §5.2.

### 5.2. Regresión completa

Sobre `6c950b0`, en los once proyectos: **3707 pruebas, 2589 aprobadas, 1 fallida, 1117 omitidas** (omisiones justificadas por proyecto, como en las entregas anteriores; 32,2 min).
- La única fallida es una prueba existente de la fase 05 (`fase05-formacion`, acceso restringido, WebKit 768): `page.goto` terminó con un error interno de WebKit antes de cargar la página. Aislada, **5 de 5 aprobadas**. No interviene en F07-03 y no se modificó.
- Tras la regresión sólo cambió la etiqueta de un enlace (§5.1, segundo defecto). Se repitieron F07-03 y el marco público: **121/121**.

### 5.3. Capturas

En `capturas-f07-03/`, a 390 y 1440 px:
- página con las preguntas cerradas;
- una respuesta abierta con su acción;
- todas las respuestas abiertas;
- enlace del pie.

Sin datos personales ni gráficos de terceros (D-03).

### 5.4. Lo que no se ha comprobado

La página no consulta Supabase ni servicios externos, por lo que no hay comportamiento real pendiente de contrastar. Sólo queda la comprobación en producción tras la promoción.

## 6. Fuera de alcance

- Costos, fechas, calendarios, plazos de respuesta y políticas institucionales que no existan en Academia. Si la dirección quiere incluirlos, deberá aportar el texto.
- Buscador, formulario de contacto propio y administración del contenido desde la interfaz.
- Cambios en el sitio institucional.
