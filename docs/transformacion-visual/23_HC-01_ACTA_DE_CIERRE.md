# HC-01 — Acta de cierre del programa de transformación

- **Estado del acta:** **DEFINITIVA**, presentada para el dictamen de la dirección (2026-12-21). El acta no declara el cierre: lo declara ese dictamen.
- **Estado de HC-01:** EN_CURSO. Los componentes 1 a 5 están acreditados; el 6 espera el dictamen.

## 1. Programa

- **Fases 01 a 06:** CERRADA_POSITIVA.
- **Fase 07:** CERRADA_POSITIVA (D-51), con F07-01 a F07-05 en producción desde el 2026-12-20 (D-50).
- **Versión definitiva:** `e7e5c60`, desplegada como `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`.
  - Regresión completa: 3850 pruebas, 0 fallidas.
  - Comprobación de producción: 10/10.
  - Desde `e7e5c60`, el código de la aplicación no ha cambiado: los commits posteriores son documentación y un script de comprobación ajeno a la compilación.

## 2. Componentes de HC-01

| # | Componente | Estado | Acreditación |
| --- | --- | --- | --- |
| 1 | Aprobación de la versión definitiva | **Cumplido** | D-51 (A) y D-54 |
| 2 | Promoción deliberada | **Acreditado** | D-50 |
| 3 | Verificación de Academia e integración institucional | **Cumplido** | Documento 22, §6.2 y §6.4 |
| 4 | Restitución de `autoAssignCustomDomains: true` | **Cumplido** | Operador, 2026-12-21T16:02:48.214Z (§3) |
| 5 | Verificación de la restitución | **Cumplido** en su parte funcional, con la limitación de (a) | §4 |
| 6 | Acta de cierre y dictamen | Acta presentada; **dictamen pendiente** | Este documento |

## 3. Componente 4: restitución (operador, D-54)

**Antes del cambio.**
- Último despliegue: el de `a6e94f3` (rama `main`, READY), `dpl_Gp2g6kg36Yuy6wfH8EhWEgnKCwGU`. Ningún despliegue en curso.
- Producción, comprobada por el equipo a las 15:49 UTC: `buildId` `REgulPFB8LcFfSopuave2`, comprobación 10/10.
- La huella era la misma que el 2026-12-20, pese a cinco push documentales: la asignación automática estaba desactivada.

**Intervención.**
- Proyecto `prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv` (meriadock-academy). Única actualización: `{"autoAssignCustomDomains": true}`.
- Vercel la aceptó sin errores. Fecha de actualización registrada: **2026-12-21T16:02:48.214Z**.
- Inmediatamente después, los cuatro dominios productivos seguían en `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`.
- Sin cambios en variables, credenciales, dominios, alias, otros ajustes ni otros proyectos. Sin promociones ni despliegues ordenados.

## 4. Componente 5: verificación de la restitución

**(a) Lectura del valor persistido.** El conector del operador devuelve la fecha de actualización del proyecto, pero no el campo `autoAssignCustomDomains`. La lectura directa **no queda acreditada**: es la limitación prevista en el mapa rector, que por eso exige la prueba funcional.

**(b) Prueba funcional.** El push de `ba32320`, sólo documental, creó el primer despliegue de producción posterior a la restitución: `dpl_2DP7TPGACeBQsqA99dbH3B5Wonkq`, terminado a las 16:04:58 UTC según el estado del commit en GitHub.

Equipo, a través de `www.meriadock.org.mx/academia`:

| Elemento | Antes (15:49 UTC) | Después (16:05:22 UTC) |
| --- | --- | --- |
| `buildId` | `REgulPFB8LcFfSopuave2` | **`vQWffbaUKMb2wPktue5p1`** |
| Hoja de estilos | `d84ecae04256c22d.css` | `d84ecae04256c22d.css` |
| Fragmento `layout` | `7d667ec5a75b56e2` | `7d667ec5a75b56e2` |
| Comprobación funcional | 10/10 | **10/10** |
| Integración: `/academia`, `/home`, `/tecnologia/Prometeo` | 200 | 200 |
| CSP | report-only | report-only |

El `buildId` cambió y los recursos no: es una compilación nueva de la misma aplicación, con las mismas variables, servida sin promoción manual en algo más de un minuto.

Operador, sólo lectura, alias por alias en la API de Vercel. Los cuatro pertenecen al proyecto y apuntan a `dpl_2DP7TPGACeBQsqA99dbH3B5Wonkq`. Asignación registrada el 2026-12-21, en UTC:

| Dominio productivo | Asignado |
| --- | --- |
| `meriadock-academy-six.vercel.app` | 16:04:58.590 |
| `academia.meriadock.org.mx` | 16:04:58.604 |
| `www.academia.meriadock.org.mx` | 16:04:58.598 |
| `meriadock-academy-hilario-olveras-projects.vercel.app` | 16:04:58.589 |

**Resultado: 4/4.** Los dominios se asignaron solos, en el mismo instante en que terminó el despliegue. La restitución queda **acreditada funcionalmente**, sin perjuicio de la limitación de (a). RG-30 queda resuelto.

**Despliegues posteriores.** El push de esta acta, y cualquier otro posterior, crea su propio despliegue de producción, que recibe los dominios del mismo modo. Es el modelo operativo restituido, no una incidencia: el despliegue vigente deja de ser `dpl_2DP7…` sin que cambie la aplicación.

## 5. Asuntos que pasan a seguimiento posterior

No condicionan el cierre.

| Asunto | Situación |
| --- | --- |
| **O-1 / RG-32:** acceso del token de contenidos a `publicaciones` | **Abierta**, en seguimiento (D-54). Causa confirmada (404: el token no alcanza el repositorio). Ampliación autorizada (D-53), sin ejecutar. Mientras tanto, la Biblioteca informa «No se pudo consultar la biblioteca» sin afectar a lo demás. Documento 21, §7.4 y §7.5 |
| CV-CERT-01 | Certificados reales: espera los resultados de Q1 y Q2 |
| RG-24-R | Consumo de GitHub con el token real |
| RG-06 | Validación en dispositivos físicos |
| 8c-L | Recuperación con enlace válido contra el servicio real (limitación aceptada, D-36) |
| D-24 | **Cubierto:** tras la promoción, la dirección accedió con su cuenta a Prometeo |
| D-52 | Entorno didáctico de Prometeo: candidato posterior, no iniciado |

## 6. Modelo operativo tras HC-01

- La configuración de Vercel vuelve a ser la original: cada push a `main` se publica en producción (RG-27).
- La medida temporal de D-29 termina con este hito.
- Cualquier desarrollo posterior necesita el modelo de trabajo que la dirección determine. Se propone en `24_DELIBERACION_SIGUIENTE_ETAPA.md`.

## 7. Declaración propuesta

Para el dictamen de la dirección:

> Con los componentes 1 a 5 acreditados, **HC-01 se da por cumplido** y **el programa de transformación visual de Academia Meriadock queda cerrado**. La versión definitiva es la de `e7e5c60`. O-1 y los pendientes de §5 pasan a seguimiento posterior.
