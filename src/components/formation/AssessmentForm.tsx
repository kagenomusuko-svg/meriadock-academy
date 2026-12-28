'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Info, Send } from 'lucide-react';
import type { AssessmentQuestion } from '@/types/formation';
import { Button } from '@/components/ui/Button';
import { comprobarResultado, type RegistroDelIntento, type ResultadoComprobado } from '@/lib/formation/calificacion';
import { useEnvioActual } from './SeguimientoDelIntento';
import { enLinea } from './MarkdownArticle';

/**
 * Autoevaluación de la sesión (fase 05). Recibe sólo los enunciados y las
 * opciones (nunca la clave ni las explicaciones); la calificación es la del
 * servicio a través de /api/formation/assessment. Retroalimentación con el
 * contrato vigente: explicación de las respuestas correctas; en las
 * incorrectas, un aviso neutral que no revela la respuesta esperada.
 *
 * AC05-04: un resultado sólo se muestra si supera la comprobación de sus
 * campos indispensables (lib/formation/calificacion.ts). Se distinguen:
 * evaluación aprobada, evaluación no aprobada, resultado no comprobable,
 * respuesta incompleta, error de comunicación e intento cuyo registro no
 * puede confirmarse. Ante la incertidumbre no se reenvía nada: se actualiza
 * el historial de intentos y un nuevo envío es siempre una acción expresa.
 */
type Resultado = ResultadoComprobado;

type Fallo = { codigo: string; mensaje: string; registro: RegistroDelIntento | 'desconocido' };

const REVISA_EL_HISTORIAL = 'revisa el historial de intentos de esta página antes de enviar otro.';

/** Ampliación correctiva 02: desenlace del envío actual, por código. */
function desenlaceDelEnvio(codigo: string): string {
  switch (codigo) {
    case 'respuesta-incompleta':
      return 'respuesta incompleta';
    case 'resultado-no-comprobable':
      return 'resultado no comprobable';
    case 'registro-incierto':
      return 'registro sin confirmar';
    case 'red':
      return 'sin comunicación con el servicio';
    case 'sesion':
      return 'sesión no válida';
    default:
      return 'intento no registrado';
  }
}

const RUTA = '/instituto-politecnico-meriadock/api/formation/assessment';

function Parrafos({ texto, clave }: { texto: string; clave: string }) {
  return (
    <>
      {texto
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => (
          <p key={`${clave}-${i}`} className="mt-2 first:mt-0">
            {enLinea(p.replace(/\s*\n\s*/g, ' '), `${clave}-${i}`)}
          </p>
        ))}
    </>
  );
}

export function AssessmentForm({ assessmentId, questions }: { assessmentId: string; questions: AssessmentQuestion[] }) {
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState<Fallo | null>(null);
  const router = useRouter();
  const { setEnvio } = useEnvioActual();
  const solicitud = useRef<AbortController | null>(null);
  const resumen = useRef<HTMLDivElement>(null);

  // Al abandonar la página se cancela la solicitud en curso: una respuesta
  // tardía no altera una página que ya no está a la vista.
  useEffect(() => () => solicitud.current?.abort(), []);

  const respondidas = questions.filter((q) => respuestas[q.id]).length;

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (enviando || respondidas < questions.length) return;
    solicitud.current?.abort();
    const controlador = new AbortController();
    solicitud.current = controlador;
    setEnviando(true);
    setFallo(null);
    setResultado(null);
    setEnvio(null);

    let nuevoFallo: Fallo | null = null;
    let nuevoResultado: Resultado | null = null;
    try {
      const respuesta = await fetch(RUTA, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assessmentId, responses: respuestas }),
        signal: controlador.signal,
      });
      let cuerpo: unknown = null;
      try {
        cuerpo = await respuesta.json();
      } catch {
        cuerpo = null;
      }
      const datos = (cuerpo && typeof cuerpo === 'object' ? cuerpo : {}) as Record<string, unknown>;
      if (!respuesta.ok) {
        const registro = datos.registro === 'no-registrado' || datos.registro === 'incierto' ? datos.registro : 'incierto';
        nuevoFallo =
          typeof datos.error === 'string' && typeof datos.codigo === 'string'
            ? { codigo: datos.codigo, mensaje: datos.error, registro }
            : {
                // Respuesta ajena a la ruta (p. ej., un intermediario).
                codigo: 'registro-incierto',
                mensaje: `No fue posible obtener la calificación ni confirmar si tu intento se registró: ${REVISA_EL_HISTORIAL}`,
                registro: 'incierto',
              };
      } else {
        // Segunda comprobación en el navegador: un 200 sin resultado completo
        // y coherente tampoco se presenta como calificación.
        const comprobacion = comprobarResultado(cuerpo, questions.length);
        if (comprobacion.estado === 'valido') nuevoResultado = comprobacion.resultado;
        else
          nuevoFallo =
            comprobacion.estado === 'incompleto'
              ? {
                  codigo: 'respuesta-incompleta',
                  mensaje: `La respuesta recibida está incompleta, por lo que no se muestra ninguna calificación. Tu intento pudo haberse registrado: ${REVISA_EL_HISTORIAL}`,
                  registro: 'incierto',
                }
              : {
                  codigo: 'resultado-no-comprobable',
                  mensaje: `El resultado recibido no pudo comprobarse, por lo que no se muestra ninguna calificación. Tu intento pudo haberse registrado: ${REVISA_EL_HISTORIAL}`,
                  registro: 'incierto',
                };
      }
    } catch {
      if (controlador.signal.aborted) return;
      // Sin respuesta del servidor: el envío pudo no salir o pudo procesarse.
      nuevoFallo = {
        codigo: 'red',
        mensaje: `No fue posible comunicarse con el servicio. Revisa tu conexión; si el envío llegó a procesarse, el intento aparecerá en el historial: ${REVISA_EL_HISTORIAL}`,
        registro: 'desconocido',
      };
    }
    if (controlador.signal.aborted) return;
    solicitud.current = null;
    setEnviando(false);
    if (nuevoFallo) {
      setFallo(nuevoFallo);
      setEnvio({ estado: 'sin-resultado', registro: nuevoFallo.registro });
      // El servidor respondió, pero el registro no puede confirmarse: se
      // actualiza el historial (sin reenviar el intento).
      if (nuevoFallo.registro === 'incierto') router.refresh();
      return;
    }
    setResultado(nuevoResultado);
    if (nuevoResultado) setEnvio({ estado: 'resultado', intento: nuevoResultado.attempt_number, aprobado: nuevoResultado.passed });
    requestAnimationFrame(() => resumen.current?.focus());
    // Actualiza el historial de intentos y los estados de la página.
    router.refresh();
  };

  return (
    <form onSubmit={enviar} className="space-y-5 lg:space-y-6" noValidate>
      {questions.map((pregunta, indice) => {
        const retro = resultado?.feedback?.find((f) => f.id === pregunta.id);
        const legend = `pregunta-${pregunta.id}`;
        return (
          <fieldset
            key={pregunta.id}
            aria-describedby={retro ? `${legend}-retro` : undefined}
            className="rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-6 lg:p-8"
          >
            <legend className="sr-only">Pregunta {indice + 1}</legend>
            <p aria-hidden="true" className="text-antetitulo font-bold uppercase text-verde-700">
              Pregunta {indice + 1} de {questions.length}
            </p>
            <div className="mt-2 text-valor text-verde-950" id={legend}>
              <Parrafos texto={pregunta.prompt} clave={legend} />
            </div>
            <div role="radiogroup" aria-labelledby={legend} className="mt-5 grid gap-3">
              {pregunta.options.map((opcion) => {
                const marcada = respuestas[pregunta.id] === opcion.key;
                return (
                  <label
                    key={opcion.key}
                    className={`flex min-h-[56px] cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-verde-700 ${
                      marcada ? 'border-verde-900 bg-verde-50' : 'border-slate-200 bg-white hover:border-verde-200'
                    }`}
                  >
                    <input
                      type="radio"
                      name={pregunta.id}
                      value={opcion.key}
                      checked={marcada}
                      disabled={enviando}
                      onChange={() => {
                        setRespuestas((actuales) => ({ ...actuales, [pregunta.id]: opcion.key }));
                        if (resultado) {
                          setResultado(null);
                          setEnvio(null);
                        }
                      }}
                      className="mt-1 h-5 w-5 shrink-0 accent-verde-900 focus-visible:outline-none"
                    />
                    <span className="text-cuerpo text-slate-800">
                      <span className="font-bold text-verde-900">{opcion.key})</span>{' '}
                      {enLinea(opcion.text, `${pregunta.id}-${opcion.key}`)}
                    </span>
                  </label>
                );
              })}
            </div>
            {retro ? (
              <div
                id={`${legend}-retro`}
                className={`mt-5 rounded-xl border p-4 text-cuerpo ${
                  retro.correct ? 'border-emerald-200 bg-emerald-50 text-emerald-950' : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <p className="flex items-center gap-2 font-semibold">
                  {retro.correct ? <CheckCircle2 aria-hidden="true" size={18} /> : <Info aria-hidden="true" size={18} />}
                  {retro.correct ? 'Respuesta correcta' : 'Respuesta no correcta'}
                </p>
                <div className="mt-2">
                  {retro.correct && retro.explanation ? (
                    <Parrafos texto={retro.explanation} clave={`${legend}-exp`} />
                  ) : !retro.correct ? (
                    <p>Revisa el material de la sesión antes del siguiente intento.</p>
                  ) : null}
                </div>
              </div>
            ) : null}
          </fieldset>
        );
      })}

      <div className="flex flex-col gap-4 rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <p className="text-etiqueta text-slate-700" aria-live="polite">
          {respondidas} de {questions.length} {questions.length === 1 ? 'pregunta respondida' : 'preguntas respondidas'}
        </p>
        <Button type="submit" disabled={enviando || questions.length === 0 || respondidas < questions.length} icon={<Send size={18} />}>
          {enviando
            ? 'Calificando…'
            : resultado || fallo?.registro === 'incierto' || fallo?.registro === 'desconocido'
              ? 'Enviar un nuevo intento'
              : 'Enviar autoevaluación'}
        </Button>
      </div>

      {fallo ? (
        <div role="alert" data-codigo={fallo.codigo} data-registro={fallo.registro} className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-cuerpo text-red-900">
          <AlertCircle aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
          <div>
            <p data-envio="actual" className="font-semibold">
              Este envío: {desenlaceDelEnvio(fallo.codigo)}.
            </p>
            <p className="mt-1">{fallo.mensaje}</p>
            {fallo.registro !== 'no-registrado' ? (
              <p className="mt-2">
                El estado del encabezado y el historial de intentos proceden de los intentos registrados; no son el resultado de este envío.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div ref={resumen} tabIndex={-1} role="status" className="focus-visible:outline-offset-4">
        {resultado ? (
          <div
            className={`rounded-tarjeta border p-5 sm:p-6 ${resultado.passed ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}
          >
            <p data-envio="actual" className="text-antetitulo font-bold uppercase text-verde-700">
              Resultado de este envío · <span className="whitespace-nowrap">Intento {resultado.attempt_number}</span>
            </p>
            <p className="mt-1 text-seccion font-bold text-verde-950">
              {resultado.correct_count} de {resultado.total_questions} respuestas correctas · <span className="whitespace-nowrap">{resultado.score} %</span>
            </p>
            <p className="mt-2 text-cuerpo text-slate-700">
              {resultado.passed
                ? 'Autoevaluación aprobada.'
                : 'Todavía no se alcanza el criterio de aprobación. Puedes revisar el material de la sesión e intentarlo de nuevo.'}
            </p>
          </div>
        ) : null}
      </div>
    </form>
  );
}
