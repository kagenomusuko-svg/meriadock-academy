# Fase 06 · AC01 — Anexo 06: propuesta de seguridad y de despliegue (apartados I y VI)

**Restricción vigente:**
> «No modificar la configuración de Vercel, dominios, variables, integraciones ni despliegues sin autorización específica. Mientras se resuelve esta dependencia, trabajar localmente sobre main, conservar los avances mediante commits locales y abstenerse de hacer push de las modificaciones que puedan alcanzar producción.»

**Cumplimiento.**
- Ninguna configuración de Vercel, del dominio ni de `meriadock-site` se modificó.
- Esta ampliación se conserva en commits locales de `main`, **sin push**, con una copia en un paquete de git entregado aparte (informe 13, §9).
- Las consultas a GitHub y al dominio fueron de sólo lectura.

---

## Parte I — RG-27: gobierno del despliegue

### 1. Mecanismo de integración identificado

**Evidencia (sólo lectura).** Estado de commit «Vercel» de los últimos commits de `main` (`gh api repos/kagenomusuko-svg/meriadock-academy/commits/<sha>/statuses`):

| Commit | Naturaleza | Estado «Vercel» | Despliegue |
| --- | --- | --- | --- |
| `b6dc056` | Documental | success | `EzXWdrMT5VF2JNMXthxx9ZZCFfVa` |
| `a173b36` | Funcional (fase 06) | success | `2wR4y5AGyY8WLQ4mr8U6VUWXUJXe` |
| `03ff6aa` | Documental | success | `GikywjZpFbVntR6DqSadZgnJEWq1` |
| `08a96b1` | Documental (entrega de la fase 06) | success | `Dah4B3ippuxYvKgKM182DxEifP2G` |

Destino de cada estado: `https://vercel.com/hilario-olveras-projects/meriadock-academy/<despliegue>`.

**Conclusiones:**
1. El proyecto `meriadock-academy` usa la **integración de Git de Vercel** (aplicación de GitHub). Cada push a `main`, la rama de producción, crea un despliegue de producción. Los commits sólo documentales también lo crean.
2. No hay `vercel.json` en el repositorio. `next.config.js` no contenía configuración de despliegue. El comportamiento es el predeterminado del proyecto en Vercel.
3. Los endpoints de despliegues, *hooks* y entornos de la API de GitHub respondieron 403 a través del proxy de esta sesión: no se pudo inspeccionar más sin acceso al panel.
4. El sitio institucional reescribe `/academia` hacia `https://meriadock-academy-six.vercel.app/academia…` (`meriadock-site`, `next.config.js`), el dominio de producción de Vercel del proyecto. Lo que se asigne a ese dominio es lo que ve el público en `www.meriadock.org.mx/academia`.

**Versión desplegada actualmente (consulta anónima del 2026-12-18 21:12 GMT):**

| Dato | Valor |
| --- | --- |
| `/academia` | `x-vercel-cache: PRERENDER` |
| ETag | `"b7db7eb9049b1650ff479b32a19dab23"` |
| Hoja de estilos | `f685ad8b5e511efd.css` |
| Despliegue de `08a96b1` | `Dah4B3ippuxYvKgKM182DxEifP2G` |

**Huella para verificar después que no cambió:** el ETag de `/academia` y el nombre de la hoja de estilos.

### 2. Alternativas con `main` como única rama

Todas separan «commit en `main`» de «publicación en producción». Ninguna se aplicó. Las marcadas «verificar» dependen del plan de Vercel o del panel, a los que esta sesión no tiene acceso.

| Id | Alternativa | Cómo separa la publicación | Cambios necesarios | Valoración |
| --- | --- | --- | --- | --- |
| **A** | **Producción escalonada**: desactivar la asignación automática de los dominios de producción (*Auto-assign Custom Production Domains*, verificar nombre y plan) | Cada push sigue creando un despliegue de producción, pero **no se asigna** a los dominios. Se promueve deliberadamente desde el panel o con `vercel promote <url>` | Un ajuste del proyecto en Vercel | **Recomendada.** No cambia el repositorio ni el flujo de git. Cada commit sigue teniendo su despliegue verificable. **Verificar** que el dominio `meriadock-academy-six.vercel.app` (destino del rewrite) queda cubierto por el ajuste, y no sólo los dominios personalizados |
| B | Desactivar los despliegues automáticos de `main` (`vercel.json`: `{"git":{"deploymentEnabled":{"main":false}}}`) y desplegar con un *deploy hook* o con la CLI | Ningún push despliega. Producción cambia sólo al invocar el *hook* o la CLI | `vercel.json` en el repositorio (su primer push ya surte efecto) y un *hook* o un token de la CLI | Adecuada si se prefiere que ni siquiera se compile cada commit. El *hook* es una URL secreta: custodia necesaria |
| C | Paso de compilación ignorado (*Ignored Build Step*) | Una orden decide si se compila. Por ejemplo, sólo si el mensaje del commit lleva una marca de publicación | Ajuste del proyecto u orden en el repositorio | Frágil: depende de convenciones de mensajes. Un commit marcado por error publica |
| D | GitHub Actions con la CLI de Vercel | Un flujo manual (`workflow_dispatch`) compila, verifica y promueve | Token de Vercel en los secretos de GitHub y el flujo | Más infraestructura y otro secreto. Útil si se quiere verificación automática antes de promover |
| E | Rama de producción separada | La publicación es la fusión hacia esa rama | Rama nueva | **Descartada**: contradice «exclusivamente sobre la rama main» |
| F | Fijar el rewrite institucional a la URL inmutable de un despliegue | El sitio institucional apunta a un despliegue concreto | Modificar `meriadock-site` | **Descartada** aquí: `meriadock-site` es de consulta y no debe modificarse. Además, cada publicación exigiría un cambio en otro repositorio |

### 3. Conservación de la versión vigente y promoción deliberada (con A)

**Orden de operaciones propuesto, que requiere autorización específica:**
1. **Antes de cualquier push**, la dirección (o quien administre el proyecto en Vercel) desactiva la asignación automática de los dominios de producción.
   - Comprueba que cubre `meriadock-academy-six.vercel.app`.
   - Anota el despliegue vigente: `Dah4B3ippuxYvKgKM182DxEifP2G`.
2. **Push de `main`.** Vercel crea un despliegue de producción del commit, sin asignarlo.
   - **Comprobación:** el ETag de `/academia` y la hoja `f685ad8b5e511efd.css` en `www.meriadock.org.mx/academia` no cambian.
3. **Verificación del despliegue candidato** en su URL única: páginas públicas, redirecciones, cabeceras y certificados.
   - **Advertencia (D-11):** un despliegue de producción usa las variables de producción y, por tanto, el **Supabase de producción**.
   - Sin autorización específica, la verificación se limita a consultas anónimas de sólo lectura (como las del anexo 05 de la fase 06). No se inician sesiones ni se envían formularios.
   - Si Vercel Authentication protege la URL única, la verificación necesita acceso al panel.
4. **Promoción deliberada** del despliegue verificado: panel → *Promote*, o `vercel promote <url-del-despliegue>`.
5. **Comprobación posterior:**
   - el ETag y la hoja de estilos cambian a los del candidato;
   - las cabeceras de SEG-01 aparecen en `www.meriadock.org.mx/academia`;
   - las rutas protegidas responden 307 sin contenido.

### 4. Reversión

| Situación | Procedimiento | Notas |
| --- | --- | --- |
| La versión promovida falla | **Instant Rollback** al despliegue anterior: panel → *Instant Rollback*, o `vercel rollback <url-o-id>`, al despliegue `Dah4B3ippuxYvKgKM182DxEifP2G` o al último verificado | Inmediata, sin compilar. Según la documentación de Vercel, tras una reversión los pushes siguientes no se asignan automáticamente hasta deshacerla o promover. **Verificar** el alcance según el plan (en Hobby, sólo al despliegue inmediatamente anterior) |
| Un commit debe retirarse del código | `git revert <commit>` en `main` y push. Con A, el despliegue resultante se verifica y promueve como cualquier otro | **Sin force push** ni reescritura del historial |
| Fallo de la configuración de Vercel | Reactivar la asignación automática deja el comportamiento como hoy | Registrar el cambio y su responsable |

**Comprobación de cualquier reversión:**
- ETag de `/academia` y nombre de la hoja de estilos;
- estado de las rutas protegidas sin sesión: **200** en la versión vigente, por RG-26 B, y **307** en esta ampliación.

### 5. Dependencias de autorización (RG-27)

| Decisión | Responsable |
| --- | --- |
| Elegir la alternativa (A recomendada) | Dirección |
| Aplicar el ajuste en Vercel y comprobar el alcance sobre `meriadock-academy-six.vercel.app` | Administración del proyecto en Vercel |
| Autorizar el push de los commits locales de esta ampliación, una vez aplicado el ajuste | Dirección |
| Autorizar la verificación del candidato y su promoción | Dirección |

---

## Parte II — SEG-01: cabeceras de seguridad

### 6. Reparto de responsabilidades

| Ámbito | Responde de | Estado |
| --- | --- | --- |
| **Academia** (`next.config.js`, `headers()`) | Respuestas de `/academia/*`, tanto en `meriadock-academy-six.vercel.app` como a través del rewrite institucional | **Implementado localmente** (§7) |
| **Sitio institucional** (`meriadock-site`) | Sus propias páginas (`/home`, ejes, etc.) y, si lo decidiera, cabeceras añadidas al rewrite | **No modificado** (repositorio de consulta). Recomendación: aplicar un conjunto equivalente a sus páginas, con su propia CSP (usa imágenes de `images.unsplash.com` y `cdn.sanity.io`) |
| **Plataforma** (Vercel) | HSTS (`strict-transport-security`, ya presente), TLS, dominios, protección de despliegues de vista previa | **Se conserva.** Academia no añade HSTS para no duplicarla ni contradecirla |

**Punto a verificar tras la promoción.** En los rewrites hacia un origen externo, Vercel reenvía las cabeceras de la respuesta del origen. Hay que comprobar en el dominio institucional que llegan las de Academia, y que el sitio institucional no las sustituye.

### 7. Cabeceras implementadas (locales, `next.config.js`)

| Cabecera | Valor | Motivo |
| --- | --- | --- |
| `Content-Security-Policy-Report-Only` | Ver abajo | **Modo de informe**: no bloquea; los navegadores señalan las infracciones en la consola |
| `X-Frame-Options` | `SAMEORIGIN` | Protección contra la inserción en marcos (navegadores sin `frame-ancestors`). Mientras la CSP esté en informe, es la protección efectiva |
| `X-Content-Type-Options` | `nosniff` | Sin deducción del tipo de contenido |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | No envía rutas ni parámetros (por ejemplo, los *tokens* de los certificados o los códigos de recuperación) a otros orígenes |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()` | Academia no usa esas capacidades |
| HSTS | — (plataforma) | §6 |

**CSP en modo de informe:**

```
default-src 'self';
script-src 'self' 'unsafe-inline';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https://www.meriadock.org.mx <Supabase>;
font-src 'self' data:;
connect-src 'self' <Supabase https> <Supabase wss>;
frame-src 'none'; frame-ancestors 'self';
form-action 'self'; base-uri 'self'; object-src 'none';
manifest-src 'self'; worker-src 'self' blob:
```

**Justificación de cada origen:**
- `<Supabase>` se toma de `NEXT_PUBLIC_SUPABASE_URL` en la compilación: en producción, el proyecto de producción; en las pruebas, el simulador.
- `https://www.meriadock.org.mx`: el sello institucional (`ac_seal.png`) en el documento del certificado y en el marco, necesario cuando Academia se consulta desde `*.vercel.app`.
- Las tipografías (EB Garamond) se sirven desde `/academia/_next/static/media`, así que basta `'self'`.
- No hay `iframe`, ni guiones de terceros, ni `dangerouslySetInnerHTML` (búsqueda en `src/`).
- `'unsafe-inline'` en `script-src`: Next.js 14 inserta guiones en línea con la carga de los componentes del servidor. Para retirarlo hacen falta *nonces* generados en el middleware por solicitud, lo que convierte en dinámicas las páginas hoy prerenderizadas. Es una decisión posterior (§8).

### 8. Paso al modo aplicado (propuesta, no ejecutada)

1. Publicar en modo de informe y revisar las consolas de los navegadores en producción durante un periodo acordado. Sin un punto de recepción de informes (`report-to`), que sería infraestructura nueva, la revisión es manual.
2. Si no aparecen infracciones, cambiar `Content-Security-Policy-Report-Only` por `Content-Security-Policy` con la misma política. La reversión consiste en volver al modo de informe.
3. Fortalecimiento posterior y opcional: *nonces* para retirar `'unsafe-inline'` de `script-src`. Requiere middleware y renderizado dinámico, y por tanto autorización y medición.
4. En los despliegues de vista previa, la barra de Vercel (`vercel.live`) quedaría bloqueada con la CSP aplicada. No afecta a producción.

### 9. Verificación local

Prueba `e2e/ac06-seguridad.spec.ts`, en los 11 proyectos. Resultados en el informe 13, §4.1:
- **Cabeceras:** presentes en la portada, el acceso, la recuperación, el certificado, la verificación, la página 404, una redirección de acceso (307) y un recurso estático.
- **Compatibilidad:** recoge los eventos `securitypolicyviolation`, que también se emiten en modo de informe, y exige que no haya ninguno en:
  - páginas públicas, registro, recuperación y página 404;
  - verificación de certificados, documento del certificado con el sello cargado, e impresión;
  - inicio de sesión, navegación del marco, resumen y perfil;
  - catálogo, programa, presentación, sesión, lectura y evaluación de Formación.
