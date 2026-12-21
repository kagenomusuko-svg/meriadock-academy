# HC-01 — Acta de cierre del programa de transformación

- **Estado del acta:** **BORRADOR**. No declara el cierre: lo declara el dictamen de la dirección.
- **Estado de HC-01:** EN_CURSO, hasta acreditar la restitución efectiva (componente 5) y recibir el dictamen de cierre (componente 6).
- **Función de este commit:** es exclusivamente documental. Su despliegue es la **prueba funcional de la restitución** (documento 22, §6.5, componente 5 b).

## 1. Programa

- **Fases 01 a 06:** CERRADA_POSITIVA.
- **Fase 07:** CERRADA_POSITIVA (D-51), con F07-01 a F07-05 en producción desde el 2026-12-20 (D-50).
- **Versión definitiva:** commit `e7e5c60`, desplegada como `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`. Regresión completa: 3850 pruebas, 0 fallidas. Comprobación de producción: 10/10.

## 2. Componentes de HC-01

| # | Componente | Estado | Acreditación |
| --- | --- | --- | --- |
| 1 | Versión definitiva | **Cumplido** | D-51 (A) y D-54 |
| 2 | Promoción deliberada | **Acreditado** | D-50 |
| 3 | Verificación de Academia e integración institucional | **Cumplido** | Documento 22, §6.2 y §6.4 |
| 4 | Restitución de `autoAssignCustomDomains: true` | **Ejecutado** | Operador, 2026-12-21T16:02:48.214Z (§3) |
| 5 | Verificación de la restitución | **En curso** | (a) sin lectura directa del campo; (b) esta prueba funcional (§4) |
| 6 | Acta y dictamen | Pendiente | Este documento, en su versión definitiva, y el dictamen de la dirección |

## 3. Componente 4: restitución (operador, D-54)

**Antes del cambio.**
- Último despliegue: el de `a6e94f3` (rama `main`, READY), que es `dpl_Gp2g6kg36Yuy6wfH8EhWEgnKCwGU` según el estado del commit en GitHub. No quedaba ningún despliegue en curso.
- Producción, comprobada por el equipo a las 15:49 UTC: `buildId` `REgulPFB8LcFfSopuave2`, comprobación 10/10.

**Intervención.**
- Proyecto `prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv` (meriadock-academy). Única actualización: `{"autoAssignCustomDomains": true}`.
- Vercel la aceptó sin errores. Fecha de actualización registrada: **2026-12-21T16:02:48.214Z**.

**Conservación.**
- Los cuatro dominios productivos siguen en `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`: `meriadock-academy-six.vercel.app`, `academia.meriadock.org.mx`, `www.academia.meriadock.org.mx` y `meriadock-academy-hilario-olveras-projects.vercel.app`.
- Sin cambios en variables, credenciales, dominios, alias, otros ajustes ni otros proyectos. Sin promociones ni despliegues ordenados.

## 4. Componente 5: verificación de la restitución

**(a) Lectura del valor persistido.** El conector del operador devuelve la fecha de actualización del proyecto, pero no el campo `autoAssignCustomDomains`. La lectura directa no queda acreditada. Es la limitación prevista en el mapa rector, que remite a la prueba funcional.

**(b) Prueba funcional.**
- Este commit, sólo documental, crea el primer despliegue de producción posterior a la restitución.
- Criterio: a través de `www.meriadock.org.mx/academia`, el `buildId` cambia respecto a `REgulPFB8LcFfSopuave2`, la hoja de estilos sigue siendo `d84ecae04256c22d.css` y la comprobación da 10/10. El operador confirma, además, que los cuatro dominios productivos apuntan al nuevo despliegue.
- Resultado: **pendiente**. Se registra en el commit siguiente.

## 5. Asuntos abiertos que no condicionan el cierre

- **O-1:** acceso del token de contenidos a `publicaciones`. Abierta, en seguimiento posterior (D-54). Causa confirmada (404), ampliación autorizada (D-53) y sin ejecutar. Documento 21, §7.4 y §7.5.
- **Seguimiento (D-51 D):** CV-CERT-01, RG-24-R, RG-06 y 8c-L. La comprobación humana de D-24 quedó cubierta: tras la promoción, la dirección accedió con su cuenta a Prometeo.
- **Candidato posterior:** entorno didáctico de Prometeo (D-52), no iniciado.

## 6. Modelo operativo tras HC-01

Con la asignación automática restituida, cada push a `main` se publica en producción (RG-27). Cualquier desarrollo posterior necesita el modelo de trabajo que la dirección determine al deliberar la siguiente etapa.
