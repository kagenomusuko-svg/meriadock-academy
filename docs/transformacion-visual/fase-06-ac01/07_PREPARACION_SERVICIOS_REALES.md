# Fase 06 · AC01 — Anexo 07: preparación de servicios reales (apartado VII)

**Naturaleza: documental.**
- No se crearon proyectos ni se contrataron servicios.
- No se usaron credenciales de producción ni se operó sobre Supabase real.
- Las dependencias DR-01 a DR-08 son las del anexo 05 de la fase 06 (§2). Este anexo las convierte en una matriz operativa.
- Los costes se indican en términos de plan y deben **verificarse** con las condiciones vigentes del proveedor en el momento de la autorización.

## 1. Matriz DR-01 a DR-08

| Id | Recurso | Finalidad | Responsable | Permisos mínimos | Verificación | Manejo de secretos | Coste | Retirada o reversión |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DR-01 | Proyecto de Supabase **no productivo**, en la misma región que producción | Autenticación, correo, RLS y RPC reales sin tocar producción (D-11) | Dirección (alta); administración del proyecto | Propietario del proyecto: sólo la administración. Las pruebas usan la clave pública (`anon`). La clave de servicio no sale del panel salvo para aplicar el esquema | Referencia distinta de la de producción. La salvaguarda `e2e/servicio-real/aislamiento.ts` la compara con `E2E_REF_PRODUCCION` | La clave pública no es secreta, pero se entrega fuera del repositorio. La clave de servicio y la cadena de conexión: sólo la administración, nunca en el repositorio ni en el entorno de pruebas | Plan gratuito si la organización tiene cupo (verificar); si no, el plan de pago vigente | Borrar el proyecto (irreversible por diseño: no contiene datos reales) |
| DR-02 | **Esquema** del proyecto de producción, sin datos: `public` y `private`, políticas, funciones, disparadores, concesiones | Que el entorno de prueba sea equivalente al de producción | Administración del proyecto de producción | Lectura del catálogo de la base de datos (exportación del esquema) | Protocolo §2, pasos 3 y 6 | La cadena de conexión de producción la usa sólo la administración, en su equipo. El archivo de esquema se revisa antes de compartirlo (§2.3) | Ninguno | Borrar el archivo de esquema; no modifica producción |
| DR-03 | Configuración de Auth equivalente: confirmación de correo, URL del sitio, URL de redirección bajo `/academia`, plantillas, política de contraseñas | Puntos 1, 3 y 4 | Administración del proyecto de prueba | Panel del proyecto de prueba | Lista de ajustes de producción frente a los de prueba, comparada por la administración | Sin secretos, salvo un SMTP propio (credencial sólo en el panel) | Ninguno; un SMTP externo tendría el suyo | Restaurar los ajustes o borrar el proyecto |
| DR-04 | Buzón de prueba y cuentas ficticias | Recibir los enlaces de confirmación y recuperación (puntos 1 y 3) | Dirección | Buzón dedicado, sin otros usos | Las cuentas existen sólo en el proyecto de prueba | Contraseñas de las cuentas ficticias fuera del repositorio. Los enlaces de un solo uso no se registran (la suite guarda sólo su huella) | Ninguno o el del buzón | Cerrar el buzón y borrar las cuentas |
| DR-05 | Instancia de Academia compilada contra el proyecto de prueba (`E2E_BASE_URL`) | Ejecutar la suite real | Operación | Variables públicas del proyecto de prueba; `GITHUB_CONTENT_TOKEN` sólo si se prueban los contenidos (o el simulador de contenidos) | La salvaguarda busca la referencia de producción en los fragmentos servidos y se detiene si la encuentra | Sin claves de servicio en la instancia | Ejecución local: ninguno. Un despliegue de vista previa: según el plan de Vercel (y RG-27) | Detener la instancia |
| DR-06 | Acceso de red del entorno de ejecución a `<ref>.supabase.co` del proyecto de prueba | Que las pruebas alcancen el servicio | Dirección (configuración del entorno de esta sesión) | Un único host permitido, no comodines | La red responde al host de prueba y el de producción sigue sin permitirse | Ninguno | Ninguno | Retirar el host de la lista |
| DR-07 | Registro de prueba de cursos, sesiones, evaluaciones y **claves ficticias** | Puntos 7 a 12 (contratos, calificación, avance, acreditación, certificados) | Dirección (autoriza); administración (aplica) | Escritura en el proyecto de prueba por la administración | El registro contiene sólo programas y preguntas ficticios (como `e2e/mock-datos.mjs`) y ninguna clave real | Las claves ficticias pueden publicarse; las reales nunca salen de producción | Ninguno | Borrar las filas o el proyecto |
| DR-08 | Referencia del proyecto de producción (`E2E_REF_PRODUCCION`) | Que la salvaguarda impida apuntar a producción | Dirección | Dato no secreto | La salvaguarda se detiene con referencias iguales (comprobado, anexo 05 de la fase 06 §3) | No es secreto, pero no se versiona: va en el entorno de ejecución | Ninguno | Ninguna |

**Orden de resolución:**
1. DR-08 y DR-01.
2. DR-02 y DR-03 (equivalencia).
3. DR-07.
4. DR-04, DR-05 y DR-06 (ejecución).

**Puntos que pueden ejecutarse sin DR-07:** 1 a 4.

## 2. Protocolo de reproducción **sólo estructural**

**Objetivo:** reproducir en el proyecto de prueba la estructura del proyecto académico, **sin**:
- usuarios ni sesiones;
- datos personales;
- certificados reales;
- respuestas académicas;
- secretos.

**Responsable de cada paso con acceso a producción:** la administración del proyecto. Esta sesión no tiene ni debe tener ese acceso.

1. **Inventario previo, de sólo lectura, en producción**: esquemas, tablas, políticas (`pg_policies`), funciones (`pg_proc` de `public` y `private`), disparadores, concesiones y *buckets* de almacenamiento. Se registra el recuento y un resumen de cada definición, para el paso 6.
2. **Exportación del esquema sin datos.** Exportación sólo del esquema de `public` y `private`, con políticas y concesiones (`supabase db dump` en modo sólo esquema, o `pg_dump --schema-only`).
   - No se exportan los esquemas gestionados por la plataforma (`auth`, `storage`) ni sus datos.
   - Los *buckets* y la configuración de Auth se replican a mano (DR-03).
3. **Revisión del archivo antes de que salga del equipo de la administración:**
   - ninguna instrucción `INSERT` ni `COPY`;
   - ningún valor literal sensible dentro de funciones: correos, claves, URL con credenciales, *tokens*;
   - ninguna referencia a la clave de servicio;
   - sin datos de `private.assessment_answer_keys` (la exportación sin datos no los contiene; se confirma).
   - Si alguna función contuviera un secreto literal, se sustituye por un marcador y se anota.
4. **Aplicación al proyecto de prueba**, por la administración, con la cadena de conexión del proyecto de prueba y nunca con la de producción.
5. **Configuración de Auth** (DR-03) y **registro de prueba** (DR-07):
   - programas, sesiones y evaluaciones ficticios;
   - claves ficticias en `private.assessment_answer_keys`;
   - cuentas ficticias creadas por el propio flujo de alta (punto 1).
6. **Comprobación de equivalencia:**
   - repetir el inventario del paso 1 sobre el proyecto de prueba y comparar recuentos y resúmenes;
   - toda diferencia se explica o se corrige antes de ejecutar las pruebas.
7. **Ejecución** con `playwright.servicio-real.config.ts`: un proyecto, un trabajador, sin trazas ni capturas. La salvaguarda de aislamiento debe admitir la ejecución.
8. **Retirada:**
   - borrar cuentas y registros de prueba, o el proyecto completo;
   - revocar las claves;
   - retirar el host de la red (DR-06);
   - destruir el archivo de esquema si no se conserva como referencia autorizada.

**Salvaguardas transversales:**
- Ninguna salida de prueba conserva JWT. La suite detiene el cierre si los encuentra.
- No se versionan capturas del servicio real (D-03).

## 3. Pruebas reales pendientes por punto (anexo 05 de la fase 06)

**Existe ya:** la suite real (`e2e/servicio-real/servicio-real.spec.ts`), que automatiza sólo el punto 3. El resto está por escribir contra el esquema real, una vez exista DR-02.

| Punto | Prueba real que falta | Requisitos | Criterio observable |
| --- | --- | --- | --- |
| 1. Registro y confirmación | Alta con correo del buzón de prueba; enlace de confirmación; primer acceso | DR-01, 03, 04, 05, 06 | Cuenta sin confirmar sin acceso; confirmada con acceso; enlace usado o vencido rechazado (D-AC01-01, 08) |
| 2. Inicio y cierre de sesión | Credenciales correctas e incorrectas; cierre; cookies (`path`, `SameSite`, `Secure`) bajo `/academia` | Ídem | Códigos reales de `/logout`. **Redirección HTTP 307 de esta ampliación con una sesión real (B-1)**. Cookie eliminada tras el cierre |
| 3. Recuperación | Ya automatizada: enlace válido (`amr = recovery`), usado o vencido | Ídem | D-AC01-05 a 07 y 09 |
| 4. Persistencia de sesión | Vencimiento del token de acceso y renovación por el middleware; refresco inválido | Ídem | Renovación sin intervención. Con un refresco inválido, 307 al acceso (B-1) y no una página parcial |
| 5. Perfil | Edición con `Content-Range` real; edición sin filas afectadas (RLS) | DR-01 a 07 | D-AC01-02 a 04; aviso «No se encontró un perfil» cuando RLS no afecta filas |
| 6. RLS | Lectura y escritura cruzadas entre dos cuentas ficticias en las 10 tablas del anexo 05 | DR-01, 02, 07 | Ninguna fila de otra cuenta ni no publicada; escrituras ajenas rechazadas |
| 7. Contratos de RPC | Firmas, tipos y errores de las RPC enumeradas en el anexo 05 | DR-02, 07 | Coinciden con `docs/ALTA_DE_NUEVOS_CURSOS.md` §§7–13 y con el simulador |
| 8. Calificación | Envío correcto, incorrecto y manipulado; numeración y atomicidad del intento | DR-07 | `score` y `feedback` calculados en el servidor; sin intentos duplicados |
| 9. Protección de claves | Consultas de `anon` y `authenticated` a `private.assessment_answer_keys` y `definition` | DR-02, 07 | Acceso denegado; `definition` sin claves; ninguna marca de clave en las respuestas al navegador |
| 10. Avance | `mark_lesson_complete`, repetición e idempotencia, recarga | DR-07 | Avance persistente y sin duplicados |
| 11. Acreditación | Completar el programa ficticio; recálculo | DR-07 | Estado acreditado sólo con los requisitos cumplidos |
| 12. Certificados | Emisión por `private.issue_certificate`; QR; `verify_certificate`; vistas de documento, consulta y verificación | DR-07 | **Condición de validación real de esta ampliación** (anexo 03): la duración del programa, la del registro de emisión y las tres representaciones coinciden; sin duración válida, las tres omiten la mención |

**Además, para esta ampliación** (sin servicio real de Supabase, en el despliegue candidato de RG-27):
- cabeceras de SEG-01 bajo el dominio institucional;
- redirecciones HTTP 307 sin sesión en producción;
- comprobación de la caché por blob con el token real, sólo con autorización de medición.
