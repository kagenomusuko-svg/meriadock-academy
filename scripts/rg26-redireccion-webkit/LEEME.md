# Aislamiento del error interno de WebKit en redirecciones encadenadas (RG-26 B, AC01 de la fase 06)

Scripts del experimento del anexo `docs/transformacion-visual/fase-06-ac01/01_RESOLUCION_RG-26.md`, §2.4. No forman parte de la suite.

**Requisitos.** Los servidores de prueba de Academia en marcha: simulador de Supabase y `next start` en `127.0.0.1:3100`.

**Servidores mínimos, sin Next.js:**
- `node servidor.cjs 3199`:
  - `/redir-cuerpo`: 307 con cuerpo fragmentado → `/destino`, una página trivial;
  - `/redir-vacio`: 307 sin cuerpo → `/destino`.
- `MUESTRAS=<dir> node servidor2.cjs` (puerto 3198):
  - `/redir-pesado`: 307 con el cuerpo que devuelve Academia → `/destino-pesado`;
  - `/redir-vacio`: 307 sin cuerpo → `/destino-pesado`.
  - `/destino-pesado` es la página de acceso de Academia con sus recursos.

**Muestras de `servidor2.cjs`.** Se generan desde la instancia local y no se versionan:

```bash
curl -s http://127.0.0.1:3100/instituto-politecnico-meriadock/login | sed 's#"/instituto-politecnico-meriadock/_next#"http://127.0.0.1:3100/instituto-politecnico-meriadock/_next#g' > <dir>/login.html
```

```bash
curl -s http://127.0.0.1:3100/instituto-politecnico-meriadock/formacion > <dir>/cuerpo307.html
```

**Ejecución.** Cinco navegaciones encadenadas por contexto, `n` contextos:
- `node prueba.cjs <base> <ruta1,…> <n>`: WebKit sin emulación.
- `node prueba2.cjs <base> <ruta1,…> <n> [sin-ruta]`: «iPad Mini landscape», escuchas de red e interceptación de solicitudes externas, como `e2e/fixtures.ts`; `sin-ruta` la desactiva.

Cada ejecución imprime una línea JSON con el número de navegaciones, de fallos y los mensajes de error.
