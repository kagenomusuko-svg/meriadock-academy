# EF-02 — Estudio de viabilidad: entorno didáctico de Prometeo en Academia (D-52)

- **Fecha:** 2026-12-21.
- **Estado:** **DICTAMINADO** (D-57): opción A como piloto; G-2 diferida; acceso por concesión individual; piloto en *Autodeterminación causal*.
- **Autorización:** D-56 (E-3). Lectura de `kagenomusuko-svg/prometeo` (`abe1e80`, 2026-12-15) y del plan rector de Prometeo (`ecosistema-meriadock/Prometeo`, `a87ffe3`, corte del 2026-09-30). Ninguno de los dos se ha modificado.
- **Objeto (D-52):** ejercicios prácticos de metrología causal dentro de Academia, sin duplicar ni exponer el motor de Prometeo.

## 1. Lo que existe

### 1.1. La isla de Prometeo en producción

La isla en producción es `kagenomusuko-svg/prometeo`: Next.js 14 con `basePath: /tecnologia/Prometeo`, servida por el sitio institucional. El documento 20 de la transformación la describió como exportación estática; **no lo es**, porque tiene rutas de API del lado servidor.

| Elemento | Hallazgo |
| --- | --- |
| Autenticación de la API | `lib/server/requirePrometeoAccess.js`. Recibe `Authorization: Bearer <token de Supabase>`, valida la sesión con `auth.getUser` y exige una fila propia en `prometeo_access` con `enabled = true`. Respuestas: 401 sin sesión, 403 sin acceso y 503 si no puede verificar. Es **el mismo proyecto de Supabase que Academia**: el token de una sesión de Academia es válido para Prometeo |
| `POST /api/calcular` | Entrada `{grafo, insumosAlpha, nodosIIC, danio}`. Devuelve `versionMotor` (el commit desplegado) y los resultados: W, R*, sustituibilidad, α, repercusión, beneficio, ajuste debitor, D total, Δ, series, estabilidad, sensibilidad conjunta, declaración y convergencia. Comprobado en producción: sin sesión responde 401 «Inicia sesión para usar Prometeo.» |
| `POST /api/expediente` | El mismo cálculo, devuelto como expediente HTML |
| `POST /api/chat` y `/api/narrativa` | Asistente con un modelo de lenguaje externo, con su propia clave de servidor y carga de PDF, DOCX e imágenes |
| Constructor (`/constructor`) | Formulario guiado para construir el caso: nodos (diseño, ejecución, instrumental, final), aristas, calibración E1–E8, S, α, beneficio y debitor. Calcula con `/api/calcular` |
| Registro reproducible | Esquema `prometeo-registro-1`: `{esquema, version, fecha, entrada, resultado, captura, sha256, sha256Captura}`. La huella es un SHA-256 de la forma canónica de la entrada, el resultado y la versión. El constructor **exporta e importa** registros y comprueba la huella al importar |
| Motor | `dist-motor/`, incluido en la isla y ejecutado sólo en el servidor |
| Persistencia de casos | No hay tablas de casos ni de resultados en Supabase (documento 20, §2). Los registros viven en archivos de la persona |

### 1.2. El plan rector de Prometeo

- **Estado al corte del 2026-09-30:** fases 0 a 3 cerradas; **fase 4 en curso**, sin superar su criterio de cierre (*Gate 4*); fases 5 a 12 sin iniciar. La **integración institucional es la fase 12**, con la arquitectura `prometeo-* → prometeo-puente → prometeo-sitio → despliegue propio → rewrite institucional`.
- **El motor incrustado se descarta.** El inventario del legado clasifica la copia del motor dentro de la interfaz (`dist-motor/`, `pages/api/calcular.js` y `pages/api/expediente.js`; MA-10, «Motor duplicado embebido») como **DESCARTAR**: «mantiene una segunda autoridad matemática dentro de la interfaz». La única autoridad matemática destino es `prometeo-motor-calculo`. El plan maestro añade: «Toda copia como el actual `dist-motor/` […] deberá desaparecer en la arquitectura final».
- **Divergencia observada.** La isla en producción ha seguido desarrollando ese motor incrustado hasta el 2026-12-15: W, S, α, beneficio, debitor, sensibilidad conjunta y registro reproducible. El registro de estado del plan rector no se ha actualizado desde el 2026-09-30. El estudio no puede determinar cuál de las dos líneas es hoy la vigente.

### 1.3. Academia

- Ya presenta y administra el acceso a Prometeo (F07-05) y enlaza con la isla.
- Su contenido académico se lee de `diplomados`: sesiones, actividades y evaluaciones en Markdown. Las claves de respuesta viven sólo en `private.assessment_answer_keys` (`AGENTS.md`).
- **No existen ejercicios de metrología causal** en `diplomados` ni en `publicaciones`. El candidato natural es el diplomado *Autodeterminación causal*, pero el contenido está por escribir.

## 2. Opciones de integración

| Opción | Qué hace Academia | Motor | Migraciones | Acoplamiento con Prometeo | Coste |
| --- | --- | --- | --- | --- | --- |
| **A. Práctica guiada** | Publica cada ejercicio como contenido de una sesión: caso, consigna y pasos. Ofrece «Abrir en Prometeo» y, cuando proceda, un registro inicial para importar en el constructor. La persona trabaja y calcula en la isla. La solución comentada se muestra tras el intento, o en la sesión siguiente | En la isla, sin tocarlo | **No** | Mínimo: la URL de la isla y, como mucho, el formato `prometeo-registro-1` | Bajo |
| **B. Entrega verificada** | Además de A, la persona sube a Academia el registro exportado. El servidor de Academia comprueba el esquema y la huella, y **recalcula** la entrada con `POST /api/calcular` reenviando el token de la persona. Compara con criterios de referencia privados y guarda el intento | En la isla, por su API | **Sí**: ejercicios, intentos y criterios privados (M-2) | Alto: el formato del registro y el contrato de `/api/calcular`, precisamente la superficie que el plan rector descarta (MA-10) | Medio-alto |
| C. Ejercicio incrustado | Academia construye su propio formulario simplificado y llama a la API | En la isla, por su API | Sí | Muy alto: duplica la interfaz, que el plan rector asigna a `prometeo-sitio` | Alto |
| *Descartada* | Copiar el motor en Academia | Duplicado | — | — | Contraria a D-52 y al plan rector |

**Por qué B necesita recalcular.** La huella del registro no es una firma: quien tenga el archivo puede alterar el resultado y recalcular la huella. Sólo el recálculo en la isla acredita que el resultado corresponde a la entrada. Aun así, los resultados dependen de la versión del motor (`versionMotor`), así que los criterios de referencia tendrían que ser intervalos o propiedades cualitativas, y quedar ligados a una versión.

## 3. Condiciones y riesgos

| # | Asunto | Consecuencia |
| --- | --- | --- |
| P-1 | **Superficie estable de Prometeo.** El plan rector descarta el motor incrustado y prevé otra arquitectura (fase 12), mientras la isla evoluciona ese motor | La opción B dependería de una superficie que su propio plan rector retira. Necesita un compromiso expreso del propietario de Prometeo sobre `prometeo-registro-1` y `/api/calcular`, o su sucesor. A sólo depende de la URL |
| P-2 | **Acceso del alumnado.** Para calcular hace falta `prometeo_access` habilitado. Se puede conceder desde Academia (F07-05) sin cambios, pero da acceso a **toda** la isla, incluido el asistente con un modelo de lenguaje externo y su coste | Decisión de política de la dirección. Un acceso «sólo didáctico» exigiría cambios en Prometeo, fuera del alcance de Academia y sujetos a su plan rector |
| P-3 | **Contenido didáctico.** No hay ejercicios ni criterios de solución | Hay que escribir los casos y sus soluciones. Las soluciones evaluables, si las hay, sólo en el esquema privado (`AGENTS.md`) |
| P-4 | **Reenvío del token (B).** El servidor de Academia actuaría en nombre de la persona ante Prometeo | Es admisible dentro del mismo proyecto de Supabase y del mismo dominio institucional, pero debe declararse y limitarse a `/api/calcular` |
| P-5 | **Datos del caso.** Los registros contienen el caso que construye la persona | Con A no llegan a Academia. Con B se guardarían: casos didácticos ficticios por diseño (D-11 rige para las cuentas, no para los casos) y su retención decidida de antemano |
| P-6 | **Modelo de trabajo.** A cabe en M-1 con un interruptor `ACADEMIA_PROMETEO_DIDACTICO`. B exige migraciones y, según D-56, M-2 | B reabre una separación temporal de producción |

## 4. Conclusión y recomendación

1. **D-52 es viable sin duplicar ni exponer el motor.** La isla ya ofrece todo lo necesario para practicar: constructor guiado, cálculo protegido y registro reproducible que se exporta e importa.
2. **Se recomienda la opción A como piloto.** No requiere migraciones ni cambios en Prometeo, se implementa con M-1 y depende de Prometeo sólo por su URL y, opcionalmente, por el formato del registro inicial. Su alcance:
   - dos o tres ejercicios en una sesión del diplomado que la dirección elija;
   - cada uno con el caso, la consigna, «Abrir en Prometeo», un registro inicial si procede y la solución comentada.
3. **La opción B se pospone** hasta que se cumplan dos condiciones: un compromiso del propietario de Prometeo sobre la superficie estable (P-1), y la decisión de dar acceso al alumnado (P-2). Se reconsideraría tras el piloto, con su propio diseño de datos y M-2.
4. **Se desaconseja la opción C.**

## 5. Decisiones que corresponden a la dirección

| # | Decisión |
| --- | --- |
| G-1 | Dictamen del estudio y elección de la opción: A como piloto, B, o aplazar |
| G-2 | Superficie de Prometeo: confirmar si la isla actual, con su motor incrustado, es la superficie vigente, o si rige el plan rector (MA-10 y fase 12). Si rige el plan rector, actualizar su registro de estado. Es una decisión del ámbito de Prometeo, no de Academia |
| G-3 | Política de acceso del alumnado a Prometeo para los ejercicios: concesión individual desde Academia, todas las personas inscritas en el diplomado piloto, o sin acceso, con sólo lectura del caso y la solución |
| G-4 | Diplomado y sesión del piloto, y quién escribe los casos y sus soluciones |

Si se elige A, la fase siguiente sería **EF-03**: diseño, con el formato del ejercicio en `diplomados` y el interruptor; implementación latente; pruebas en las dos posiciones del interruptor; y activación autorizada.
