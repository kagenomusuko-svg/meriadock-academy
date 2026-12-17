# Informe de entrega de la fase 02 — Sistema visual, componentes comunes y navegación

Estado de la fase: **CERRADA_POSITIVA** (2026-12-17, dictamen favorable de la dirección). Se aceptaron las desviaciones de §6. Quedan pendientes de validación, sin ejecutar: Firefox, WebKit y Supabase real o aislado. La validación contra el servidor simulado no equivale a una validación contra Supabase real.

## 1. Commits

| Commit | Objeto |
| --- | --- |
| `3122859` | Cierre documental de la fase 01 y autorización de la fase 02 (sólo documentación) |
| `bc4e3e7` | Resincronización independiente de `package-lock.json` (D-14) |
| `e87b228` | Implementación de la fase 02 (código, fichas, componentes, navegación y pruebas) |
| Commit de este informe | Informe, capturas de validación y estado EN_REVISION |

Todos están publicados directamente en `main`, sin ramas auxiliares, pull requests ni force push.

## 2. Resincronización del lockfile (D-14)

- `npm ci` fallaba (EUSAGE): el lockfile no registraba dependencias ya declaradas en `package.json`.
- Se regeneró con `npm install --package-lock-only`.
- **Sólo se añadieron entradas.** Ninguna versión resuelta previamente cambió y no se actualizó el stack.
  - Dependencias directas: `@fontsource/eb-garamond` 5.3.1, `qrcode` 1.5.4, `@types/qrcode` 1.5.6.
  - Dependencias transitivas de `qrcode`: `dijkstrajs` 1.0.3, `pngjs` 5.0.0, `yargs` 15.4.1 y sus dependencias.
- Verificado después: `npm ci` (430 paquetes), `tsc --noEmit` y `next build`.

En el commit de implementación, el sistema de pruebas (punto 12) añadió estas dependencias de desarrollo, fijadas sin acento circunflejo:
- `@playwright/test` 1.63.0;
- `playwright-core` 1.63.0, misma versión que el navegador instalado, para evitar dos copias;
- `@axe-core/playwright` 4.13.0, elegida para no alterar el `axe-core` 4.13.0 que ya estaba resuelto.

Ninguna versión previa cambió.

## 3. Alcance implementado

| # | Punto autorizado | Implementación |
| --- | --- | --- |
| 1 | Resincronización del lockfile | Commit `bc4e3e7` (§2) |
| 2 | Fichas cromáticas y tipográficas | `tailwind.config.js`: familia `verde` (50, 100, 200, 400, 700, 800, 900, 950, 975), `plata`, `superficie`, tintes, según §5.1 (D-18). Escala `titulo`, `titulo-curso`, `seccion`, `antetitulo`, `cifra`, `etiqueta`, `cuerpo`, `auxiliar`, `campo`, `valor`, `lectura` en móvil y escritorio (§5.2). EB Garamond 800 cargado (D-17). |
| 3 | Espaciados, radios, sombras y retículas | Radios `boton` (10), `hamburguesa` (12) y `tarjeta` (20). Sombras `flotante`, `tarjeta`, `boton` y `cajon`. Contenedor `.marco` (24/32/40 px y máximo de 720/1120 px) y retícula `.reticula` (16/20/24 px), según §5.4. |
| 4 | Componentes reutilizables | `src/components/ui/`: los componentes de §5.5 (botones, antetítulo, título con acento, encabezado de página, gran tarjeta de identidad, tarjeta de sección, indicador, mosaico de dato, ficha y par etiqueta/valor, tarjeta de requisito, tarjeta de opción, botón-pestaña, campo con ícono, píldora de estado, aviso destacado, identidad institucional) |
| 5 | Encabezado público flotante | `SiteHeader`, marco público (D-01): tarjeta blanca flotante, radio 8, sombra, sello y denominación en verde; «Iniciar sesión» y «Registrarse» desde tableta; hamburguesa en todos los tamaños |
| 6 | Encabezado autenticado | `SiteHeader`, marco autenticado (D-02): barra blanca a todo el ancho, 72 px y filete, con hamburguesa 44 × 44 (radio 12), identidad y avatar |
| 7 | Hamburguesa y cajón | `NavDrawer`, en todos los tamaños: ancho `min(72vw, 320px)`, entradas de 48 px, activa sólida en `verde-900`. Accesibilidad: foco atrapado, Escape, velo, botón de cerrar, devolución del foco, `aria-current` y bloqueo del desplazamiento |
| 8 | Avatar y navegación de cuenta | `AccountMenu`: iniciales en `verde-100` con borde `verde-200` de 2 px; patrón de divulgación con nombre, correo (sólo para su titular), Resumen académico, Mi perfil y Cerrar sesión |
| 9 | Pie institucional | `SiteFooter` (D-19). Composición: verde sólido con filete plata de 3 px. Identidad: sello y denominación en caja blanca. Texto real de Academia de `meriadock-site`, lema, canal de YouTube, «Accesos rápidos» y «Contacto». Columnas lado a lado desde tableta |
| 10 | Estados comunes | `Loading` (con `role="status"`), `EmptyState` (variante con borde discontinuo) y `ErrorAlert` (`role="alert"`, ícono y texto) |
| 11 | Adaptación a dispositivos | Regla «similares, sólo que más grandes» (D-16), comprobada en siete viewports (§5) |
| 12 | Pruebas | Playwright en `e2e/` con Supabase simulado local (§4) |

### Decisiones aplicadas

- **D-06.** Se retiraron `Header.tsx` (devolvía `null` y no tenía función) y `Sidebar.tsx` (sustituido por el cajón; sus entradas de administración pasan al cajón con el mismo criterio de rol).
- **D-05.** `InstitutionalHeader.tsx` y `Footer.tsx` se consolidaron en `src/components/navigation/`.
- **Ajuste imprescindible en páginas.** En `dashboard`, `profile` y las cinco páginas de `admin` sólo se eliminaron las importaciones y los usos de `Header` y `Sidebar`. No se tocó su contenido (fases 04 y 05).
- **Marco por ruta.**
  - Usan el marco autenticado: `/dashboard`, `/profile`, `/formacion` y `/admin`, con sus subrutas.
  - Usan el marco público: las demás rutas.
  - Se decide por ruta y no por sesión para que el primer render no parpadee.
  - En el marco público, una sesión iniciada sustituye las acciones de acceso por el avatar.
- **Contratos conservados.**
  - Clases `site-header` y `site-footer` (impresión del certificado).
  - Apertura del acceso y del registro mediante `AuthModalProvider`.
  - `signOut` seguido de regreso a `/`.
  - Rol `system_admin` mediante `get_my_roles`.
- **Catálogo interno.**
  - La ruta `/sistema-visual` sólo existe si el servidor se inicia con `ACADEMIA_SISTEMA_VISUAL=1`.
  - Sin esa variable responde **404**, comprobado sobre la compilación de producción.
  - Usa textos de muestra explícitos y ningún dato académico.
- **Sin cambios** en Supabase, en el middleware, en los clientes de Supabase, en el contenido, en la API de evaluación, en certificados ni en `next.config.js` (R-INT-06: `git diff` vacío en los archivos protegidos).

## 4. Entorno y cuentas de prueba

- **Entorno.** Contenedor Linux, Node 22.23.5 y npm 10.9.9; compilación de producción local (`next build` y `next start`) con `basePath` `/academia`.
- **Navegador.** Chromium del entorno (Playwright 1.63.0). Firefox y WebKit **no están instalados**: las filas del protocolo que los piden quedan «no ejecutado».
- **Supabase (D-11).** `e2e/mock-supabase.mjs` es un servidor local que simula, sólo en 127.0.0.1:
  - Auth: acceso por contraseña, usuario, renovación y salida;
  - RPC: `get_my_roles`, `get_my_account_status`, `can_do`, `verify_certificate`;
  - tablas de PostgREST.

  No se contactó ningún proyecto real.
- **Cuentas ficticias.**
  - `estudiante@prueba.test`: sin rol.
  - `admin@prueba.test`: `system_admin`.
  - Un certificado de prueba con el token `token-de-prueba`, que sólo sirve para comprobar la impresión y no se captura.
- **Sello oficial en las pruebas.** El dominio institucional no es alcanzable desde la red del entorno. Por eso `MERIADOCK_SEAL_PATH` sirve el archivo original de `meriadock-site/public/ac_seal.png` en la URL oficial, sin modificarlo y sin copiarlo a este repositorio. Las demás peticiones externas se bloquean durante las pruebas.

Ejecución:

```bash
MERIADOCK_SEAL_PATH=/ruta/a/meriadock-site/public/ac_seal.png npm run test:e2e
```

## 5. Resultados

### 5.1 Verificaciones exigidas por la dirección

| Verificación | Resultado |
| --- | --- |
| Compilación (`next build`) | **Aprobado.** 26 rutas: las 25 de la línea base más `/sistema-visual` |
| TypeScript (`tsc --noEmit`) | **Aprobado.** Sin errores |
| Instalación reproducible (`npm ci`) | **Aprobado.** Antes fallaba |
| Navegación pública | **Aprobado** (pruebas de marco público y rutas públicas) |
| Navegación autenticada | **Aprobado.** Acceso real por el formulario existente; `dashboard`, `profile`, `formacion` y cinco rutas de `admin` dentro del marco |
| Menú y cierre de sesión | **Aprobado.** Cierre desde el cajón y desde el menú de cuenta; regreso al marco público; `/dashboard` vuelve a pedir acceso |
| Accesibilidad | **Aprobado.** axe (WCAG 2.0/2.1 A y AA) sin infracciones en encabezados, cajones, menú de cuenta, pie y catálogo; objetivos táctiles del marco ≥ 44 px; foco visible |
| Sin desbordamiento horizontal | **Aprobado** en los siete viewports, incluido 320 px |
| Enlaces institucionales | **Aprobado.** Sello enlazado a `/home` en el encabezado y el pie; destinos del pie idénticos a los de `meriadock-site`, y cada destino verificado por red el 2026-12-17 (§7) |
| Impresión del certificado sin marco | **Aprobado.** `.site-header` y `.site-footer` ocultos en pantalla y en `print`; acciones ocultas al imprimir |
| Comparación visual en los viewports establecidos | **Aprobado** con mediciones automáticas (§5.3) e inspección manual de las capturas frente a CAP-02, CAP-05, CAP-06 y CAP-13 |

### 5.2 Batería automatizada

`npm run test:e2e` ejecutó 19 pruebas en cada uno de 7 viewports:
- móvil: 412×915, 360×800 y 320×640;
- tableta: 768×1024;
- escritorio: 1024×768, 1440×900 y 1920×1080.

Resultado: **133 aprobadas, 0 fallidas.** Con `CAPTURAS=1` se añaden 9 pruebas de captura (3 viewports): 142 aprobadas, y se omiten las 12 capturas de los demás viewports.

| Prueba del protocolo | Resultado |
| --- | --- |
| R-AUTH-01 (abrir acceso desde el encabezado o el cajón) | Aprobado |
| R-AUTH-02 (acceso válido → `/dashboard`, encabezado autenticado sin recarga) | Aprobado |
| R-AUTH-03 (credenciales inválidas) | No ejecutado (formulario de la fase 03) |
| R-AUTH-04 (salir) | Aprobado |
| R-INT-01, R-INT-02 | Aprobado |
| R-INT-03 (recursos bajo `/academia`) | Aprobado: fuentes, incluido el peso 800, y estilos cargados bajo `basePath` |
| R-INT-04 (dominio institucional) | No ejecutado (fase 06; requiere el dominio) |
| R-INT-05 (sello → `/home`) | Aprobado: atributo `href` comprobado por las pruebas; `https://www.meriadock.org.mx/home` responde 200 (§7) |
| R-INT-06 (archivos protegidos sin cambios) | Aprobado |
| R-INT-07 (sin migraciones) | Aprobado |
| R-CERT-03 (impresión sin encabezado ni pie) | Aprobado (emulación de `print`; no se generó un PDF físico) |
| Firefox 1280×800, WebKit 390×844 y 1024×768 | No ejecutado (navegadores no instalados) |

### 5.3 Comparación con la especificación (valores comprobados por las pruebas)

| Elemento | Referencia medida | Especificación | Implementación comprobada |
| --- | --- | --- | --- |
| Encabezado autenticado | ≈ 73 px, filete | 72 px + filete | 72 + 1 px; blanco; ancho completo |
| Hamburguesa | ≈ 40 × 40, radio ≈ 10 | 44 × 44, radio 12 | 44 × 44, radio 12 |
| Avatar | ≈ 44, borde ≈ 2 | 44, borde 2 | 44; fondo `#E7F0EE`; borde 2 px `#BFD3CE` |
| Encabezado flotante | margen ≈ 20, alto ≈ 65, radio ≈ 8 | `mx-5 mt-5`, `h-16`, `rounded-lg` | margen superior 20; lateral 20/32/40 o centrado a 1120; alto 64; radio 8; con sombra |
| Cajón | ≈ 72 % del ancho; entrada ≈ 48, radio ≈ 8 | `w-[72vw] max-w-[320px]`, `h-12` | `min(72vw, 320px)`; entrada 48; activa `#1E4C45` |
| Pie | guinda sólido, filete dorado | verde sólido, filete plata | `#1E4C45`; filete 3 px `#D9D9D9`; columnas lado a lado desde 640 px |
| Tipografía | sans ≈ 800 | EB Garamond 700–800 | EB Garamond en todo el marco; peso 800 cargado y aplicado a los títulos |

### 5.4 Capturas propias

Directorio [`capturas-fase-02/`](./capturas-fase-02/). Son 21 capturas de la implementación real: 7 tomas en cada viewport (412×915, 768×1024 y 1440×900).

| Toma | Contenido |
| --- | --- |
| `01-publico-encabezado` | Encabezado flotante sobre la portada vigente |
| `02-publico-cajon` | Cajón público |
| `03-pie` | Pie al final de la página con el encabezado flotante encima (como CAP-13) |
| `04-autenticado-encabezado` | Encabezado autenticado sobre el resumen vigente |
| `05-autenticado-cajon` | Cajón con administración |
| `06-menu-cuenta` | Menú de cuenta |
| `07-componentes` | Catálogo de componentes, página completa |

Sólo contienen cuentas ficticias del servidor simulado: no hay datos personales, credenciales, secretos ni datos académicos reales (D-03). Las capturas de referencia CAP-01 a CAP-13 siguen fuera del repositorio.

## 6. Desviaciones respecto de la referencia

| Desviación | Motivo |
| --- | --- |
| Cajón con botón de cerrar (×), que CAP-05 no muestra | Accesibilidad: cierre explícito para lectores de pantalla y teclado, además del velo y Escape |
| Botón «Cerrar sesión» en `verde-900` sólido, mismo tono que la entrada activa (la referencia usa un tono más claro) | Valor aprobado en §5.1 («delineado o sólido `verde-900`»). Se distingue por posición, mayúsculas e ícono |
| Hamburguesa de 44 px (referencia ≈ 40) y campos de 48 px | Mínimo táctil (§5.3, F-A11Y-03) |
| Encabezado público con «Iniciar sesión» y «Registrarse» desde tableta, además de la hamburguesa | R-01 y D-16 (hamburguesa también en escritorio) |
| Pie sin redes ficticias, ubicación ni preguntas frecuentes | D-19, FD-10 y FD-11: sólo el canal de YouTube y el correo reales |
| Cajón público con una sola entrada («Inicio») y las acciones de acceso | Academia no tiene otras páginas públicas de navegación; no se inventan entradas |
| Las páginas internas (portada, resumen, perfil, administración, Formación) conservan su contenido anterior | Fuera del alcance de la fase 02 (fases 03–05) |

## 7. Pendientes y limitaciones declaradas

1. **Verificación por red de los destinos de los enlaces** (2026-12-17, tras habilitar los dominios en la red del entorno):

   | Destino | Respuesta |
   | --- | --- |
   | `https://www.meriadock.org.mx/home` | 200, HTML |
   | `https://www.meriadock.org.mx/ac_seal.png` (sello) | 200, `image/png` |
   | `https://www.meriadock.org.mx/transparencia` | 200, HTML |
   | `https://www.meriadock.org.mx/aviso-de-privacidad` | 200, HTML |
   | `https://www.meriadock.org.mx/queremos-escucharte` | 200, HTML |
   | Código de Conducta, Drive `1iE31g4Y…` (el que usa Academia) | 200, HTML |
   | `https://www.youtube.com/@CentroMeriadock` | 200, HTML |
   | `mailto:contacto@meriadock.org.mx` | No verificable por HTTP; es el dato publicado en el pie de `meriadock-site` |

2. **Código de Conducta: el destino alternativo de `meriadock-site` está roto.**
   - La redirección `https://www.meriadock.org.mx/codigo-conducta` devuelve 308 hacia el archivo de Drive `1Y5Rs_k7…`.
   - Ese archivo responde **404**.
   - Academia usa el destino del pie del sitio principal (`1iE31g4Y…`), que sí responde.
   - El defecto pertenece a `meriadock-site`, que es de consulta y no se modificó. Se informa a la dirección para su atención por separado.

3. **Navegadores.** Firefox y WebKit no se ejecutaron (§5.2).
4. **Entorno aislado de Supabase (D-11).** No existe. Las pruebas usan el servidor simulado. Un entorno de QA requeriría:
   - un proyecto Supabase independiente con el esquema y las funciones vigentes;
   - cuentas por perfil según el protocolo, apartado «Cuentas de prueba»;
   - contenido de GitHub de prueba.

   No se creó infraestructura.
5. **Defectos preexistentes observados y no corregidos** (fuera de la fase 02):
   - estado de cuenta en inglés («Active») en el resumen (P-07, fase 04);
   - etiquetas del formulario de acceso sin asociación `for`/`id` (fase 03);
   - portada con el estilo anterior (fase 03).

## 8. Estado

- Fase 02: **CERRADA_POSITIVA** (2026-12-17).
- Fase 03: **AUTORIZADA** (2026-12-17).
- Fases 04 a 07: **BLOQUEADAS**.
- No se continúa con la fase 03 sin autorización expresa de la dirección.
