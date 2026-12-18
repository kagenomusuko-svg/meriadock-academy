# Fase 06 · AC01 — Anexo 03: integridad documental de los certificados (apartado IV; V-06 y V-11)

## 1. Situación anterior

| Representación | Ruta | Comportamiento con la duración | Defecto |
| --- | --- | --- | --- |
| Documento del certificado | `/certificado/[token]` | `{certificate.academic_hours \|\| 120} horas` | **Cifra sustitutiva**: sin duración registrada (nula, ausente o 0), el documento afirmaba «120 horas» sin respaldo en el registro académico (V-06) |
| Consulta general | `/verificar-certificado/[token]` | Fila «Carga académica» si `Number(academic_hours) > 0` | Criterio propio. Con un texto numérico (`'36'`) mostraba la fila; con `'doce'`, la omitía |
| Verificación mediante token | `/verificar/[token]` | Fila «Carga académica» **siempre**: `{academic_hours} horas` | Con duración ausente mostraba « horas» o «null horas»; con 0, «0 horas» (V-11) |

**Consecuencia.** Las tres vistas podían afirmar cosas distintas sobre el mismo certificado. El documento imprimible era el único que inventaba una cifra.

## 2. Criterio único (implementado localmente)

`src/lib/certificados/duracion.ts`:
- `horasAcademicas(valor)` devuelve la cifra **sólo** si el registro contiene una duración válida:
  - un número finito mayor que cero; o
  - su representación decimal en texto (`'36'`, `'7.5'`).
- En los demás casos (ausente, nula, cero, negativa, texto no numérico, `NaN`) devuelve `null`.
- `cifraDeHoras(horas)` da formato `es-MX` con un máximo de dos decimales.

| Representación | Duración válida | Sin duración válida |
| --- | --- | --- |
| Documento | «Por haber concluido el Diplomado en / {programa} en línea con una carga académica de / {cifra} horas» | «Por haber concluido el Diplomado en / {programa} en línea»: se omite **toda** la mención |
| Consulta general | Fila «Carga académica: {cifra} horas» | Sin fila |
| Verificación mediante token | Fila «Carga académica: {cifra} horas» | Sin fila |

**Lo que no cambia:**
- la identidad gráfica (D-10): composición, tipografía, sello, firma, número, QR y enlace de verificación;
- el diseño de impresión (hoja carta);
- el mecanismo de verificación: las RPC `get_certificate_by_token` y `verify_certificate`, y el *token*;
- la emisión en Supabase (`private.issue_certificate`): no se tocó.

**No se modificó la cifra de ningún registro.** La aplicación sólo deja de inventarla.

## 3. Pruebas (`e2e/ac06-certificados.spec.ts`)

**Datos.** Nueve certificados ficticios del simulador (`DURACIONES_DE_PRUEBA`, `e2e/mock-supabase.mjs`), `PRUEBA-H-01` a `PRUEBA-H-09`, programa «PROGRAMA DE PRUEBA».

| Caso | `academic_hours` | Esperado en las tres vistas |
| --- | --- | --- |
| Presente | `40` | 40 horas |
| Presente con decimales | `7.5` | 7.5 horas |
| Presente como texto numérico | `'36'` | 36 horas |
| Nula | `null` | Sin mención |
| Ausente | (sin campo) | Sin mención |
| Cero | `0` | Sin mención |
| Negativa | `-8` | Sin mención |
| Texto no numérico | `'doce'` | Sin mención |
| `'NaN'` | `'NaN'` | Sin mención |

**Comprobaciones por caso:**
- el documento no contiene «120 horas»;
- con cifra, contiene «carga académica de {cifra} horas»;
- sin cifra, no contiene «horas» ni «carga académica»;
- en la consulta y en la verificación, la fila «Carga académica» aparece exactamente una vez o ninguna.

**Impresión.** Un caso adicional emula el medio de impresión sobre el documento sin duración: la hoja conserva 816 px de ancho y no excede la altura de una hoja carta.

**Resultados:** informe 13, §4.1 (110/110 en los 11 proyectos; regresión completa sin fallidas).

## 4. Observaciones (sin modificar)

- **Código sin uso.**
  - `src/components/certificates/CertificateDocument.tsx` y `src/lib/certificates/template.ts` (`renderCertificateHtml`) también escriben «{horas} horas» sin condición.
  - No los importa ningún módulo de `src/` (búsqueda de importaciones).
  - Se dejan sin cambios para no ampliar el alcance. Si se reutilizan, deben aplicar `horasAcademicas`.
- **Lugar de emisión.** `issued_place || 'Guanajuato'` en la verificación y «Guanajuato {año}» fijo en el documento son sustituciones análogas a la de las horas, pero no las pidió este apartado. Se registran para decisión de la dirección.

## 5. Condición de validación real (registrada)

> **CV-CERT-01.** Con el servicio real (anexo 07, punto 12), para cada programa con certificados emitidos, debe comprobarse que coinciden:
> 1. la duración registrada del programa (`courses`);
> 2. la duración copiada en el registro de emisión (`certificates.academic_hours`, por `private.issue_certificate`);
> 3. las tres representaciones: documento, consulta general y verificación mediante token.
>
> Si el programa no tiene duración válida, las tres representaciones deben omitir la mención.
>
> Hasta esa comprobación, la coherencia está demostrada sólo entre las tres representaciones y con datos ficticios. La correspondencia entre la duración del programa y la del registro de emisión depende de la función de emisión, que no se revisó ni se modificó.

**Efecto sobre certificados ya emitidos sin duración.** Hasta ahora decían «120 horas» en el documento. Con este cambio, dejarán de mencionar las horas. La dirección debe conocerlo antes de publicar. Si algún certificado real se emitió sin duración y debía llevarla, la corrección corresponde al registro académico y no a la presentación.
