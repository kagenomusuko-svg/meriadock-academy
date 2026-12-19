'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, Maximize2, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist/types/src/display/api';
import { Button, buttonClasses } from '@/components/ui/Button';

/**
 * Lector integrado de PDF (fase 07, F07-01; D-39). Usa pdf.js (compilación
 * «legacy», compatible con Safari anterior a 17.4):
 *
 * - El PDF se pide al mismo dominio sólo por rangos (`disableStream`,
 *   `disableAutoFetch`): se descargan las partes de las páginas que se leen,
 *   no el libro entero (medido: un libro de 282 páginas y 6 MB abre con
 *   una fracción del archivo).
 * - Sólo se dibujan las páginas cercanas a la vista; las lejanas liberan su
 *   lienzo para contener la memoria en libros de cientos de páginas.
 * - Cada página lleva su capa de texto: el texto se puede seleccionar y lo
 *   leen los lectores de pantalla. El lienzo es decorativo.
 * - Sin evaluación de código (`isEvalSupported: false`), acorde con la CSP.
 * - Un fallo se informa como tal, con reintento y descarga.
 */

type PdfJs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');

let pdfjsCargado: Promise<PdfJs> | null = null;

function cargarPdfJs(): Promise<PdfJs> {
  if (!pdfjsCargado) {
    pdfjsCargado = import('pdfjs-dist/legacy/build/pdf.mjs').then((pdfjs) => {
      if (!pdfjs.GlobalWorkerOptions.workerPort) {
        pdfjs.GlobalWorkerOptions.workerPort = new Worker(
          new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url),
          { type: 'module' },
        );
      }
      return pdfjs;
    });
    pdfjsCargado.catch(() => {
      pdfjsCargado = null;
    });
  }
  return pdfjsCargado;
}

const ZOOM_MINIMO = 0.5;
const ZOOM_MAXIMO = 3;
const PASO_DE_ZOOM = 0.25;
/** Ancho máximo de lectura al 100 %: en escritorio, una página a todo el marco sería ilegible de alto. */
const ANCHO_MAXIMO_DE_LECTURA = 860;
/** Margen de anticipación para dibujar y distancia a la que se libera una página. */
const MARGEN_DE_DIBUJO = '1200px 0px';

interface Medidas {
  ancho: number;
  alto: number;
}

function Pagina({
  pdfjs,
  documento,
  numero,
  total,
  escala,
  medidasBase,
  alVerse,
}: {
  pdfjs: PdfJs;
  documento: PDFDocumentProxy;
  numero: number;
  total: number;
  escala: number;
  medidasBase: Medidas;
  alVerse: (numero: number) => void;
}) {
  const contenedor = useRef<HTMLElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const capaDeTexto = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(false);
  // Medidas reales de la página a la escala vigente; mientras no se dibuja,
  // las de la primera página (los libros tienen un tamaño de página uniforme).
  const [real, setReal] = useState<(Medidas & { escala: number }) | null>(null);
  const medidas = real && real.escala === escala ? real : medidasBase;
  const [estado, setEstado] = useState<'pendiente' | 'lista' | 'error'>('pendiente');

  useEffect(() => {
    const elemento = contenedor.current;
    if (!elemento) return undefined;
    const proximidad = new IntersectionObserver((entradas) => setCerca(entradas.some((e) => e.isIntersecting)), {
      rootMargin: MARGEN_DE_DIBUJO,
    });
    const visibilidad = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) alVerse(numero);
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    proximidad.observe(elemento);
    visibilidad.observe(elemento);
    return () => {
      proximidad.disconnect();
      visibilidad.disconnect();
    };
  }, [numero, alVerse]);

  useEffect(() => {
    const canvas = lienzo.current;
    const capa = capaDeTexto.current;
    if (!canvas || !capa) return undefined;
    if (!cerca) {
      // Página lejana: se libera el lienzo y la capa de texto.
      canvas.width = 0;
      canvas.height = 0;
      capa.replaceChildren();
      setEstado('pendiente');
      return undefined;
    }
    let cancelada = false;
    let tarea: RenderTask | null = null;
    let capaDePdf: InstanceType<PdfJs['TextLayer']> | null = null;
    (async () => {
      let pagina: PDFPageProxy;
      try {
        pagina = await documento.getPage(numero);
        if (cancelada) return;
        const vista = pagina.getViewport({ scale: escala });
        setReal({ ancho: vista.width, alto: vista.height, escala });
        const densidad = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(vista.width * densidad);
        canvas.height = Math.floor(vista.height * densidad);
        const contexto = canvas.getContext('2d');
        if (!contexto) throw new Error('sin contexto');
        tarea = pagina.render({
          canvasContext: contexto,
          viewport: vista,
          transform: densidad !== 1 ? [densidad, 0, 0, densidad, 0, 0] : undefined,
        });
        await tarea.promise;
        if (cancelada) return;
        capa.replaceChildren();
        capaDePdf = new pdfjs.TextLayer({ textContentSource: pagina.streamTextContent(), container: capa, viewport: vista });
        await capaDePdf.render();
        if (!cancelada) setEstado('lista');
      } catch (error) {
        if (cancelada || (error as { name?: string })?.name === 'RenderingCancelledException') return;
        setEstado('error');
      }
    })();
    return () => {
      cancelada = true;
      tarea?.cancel();
      capaDePdf?.cancel();
    };
  }, [cerca, documento, numero, escala, pdfjs]);

  return (
    <section
      ref={contenedor}
      aria-label={`Página ${numero} de ${total}`}
      data-pagina={numero}
      data-estado={estado}
      className="lector-pdf-pagina relative mx-auto bg-white shadow-tarjeta"
      style={{ width: medidas.ancho, height: medidas.alto, ['--scale-factor' as string]: escala }}
    >
      <canvas ref={lienzo} aria-hidden="true" className="absolute inset-0 h-full w-full" />
      <div ref={capaDeTexto} className="textLayer" />
      {estado === 'error' ? (
        <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-cuerpo text-slate-600">
          No se pudo mostrar esta página.
        </p>
      ) : null}
    </section>
  );
}

export function LectorPdf({ url, titulo }: { url: string; titulo: string }) {
  const [pdfjs, setPdfjs] = useState<PdfJs | null>(null);
  const [documento, setDocumento] = useState<PDFDocumentProxy | null>(null);
  const [medidasBase, setMedidasBase] = useState<Medidas | null>(null);
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando');
  const [intento, setIntento] = useState(0);
  const [ancho, setAncho] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [paginaActual, setPaginaActual] = useState(1);
  const [destino, setDestino] = useState('');
  const marco = useRef<HTMLDivElement>(null);

  // Ancho disponible: la escala «ajustada al ancho» depende de él.
  useEffect(() => {
    const elemento = marco.current;
    if (!elemento) return undefined;
    const medir = () => setAncho(elemento.clientWidth);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    let cancelado = false;
    let tarea: ReturnType<PdfJs['getDocument']> | null = null;
    setEstado('cargando');
    setDocumento(null);
    (async () => {
      try {
        const lib = await cargarPdfJs();
        if (cancelado) return;
        tarea = lib.getDocument({ url, isEvalSupported: false, disableAutoFetch: true, disableStream: true });
        const cargado = await tarea.promise;
        const primera = await cargado.getPage(1);
        const vista = primera.getViewport({ scale: 1 });
        if (cancelado) return;
        setPdfjs(lib);
        setMedidasBase({ ancho: vista.width, alto: vista.height });
        setDocumento(cargado);
        setPaginaActual(1);
        setEstado('listo');
      } catch {
        if (!cancelado) setEstado('error');
      }
    })();
    return () => {
      cancelado = true;
      void tarea?.destroy();
    };
  }, [url, intento]);

  const alVerse = useCallback((numero: number) => setPaginaActual(numero), []);

  const total = documento?.numPages ?? 0;
  const escalaDeAncho = medidasBase && ancho ? Math.min(ancho, ANCHO_MAXIMO_DE_LECTURA) / medidasBase.ancho : 1;
  const escala = Math.max(0.1, escalaDeAncho * zoom);
  const medidasEscaladas = medidasBase ? { ancho: medidasBase.ancho * escala, alto: medidasBase.alto * escala } : null;

  const irAPagina = (evento: React.FormEvent) => {
    evento.preventDefault();
    const n = Number(destino);
    if (!Number.isInteger(n) || n < 1 || n > total) return;
    document.querySelector(`[data-pagina="${n}"]`)?.scrollIntoView({ block: 'start' });
    setDestino('');
  };

  const descarga = (
    <a href={url} download className={buttonClasses('outline', false, 'h-11 px-4')}>
      <Download aria-hidden="true" size={18} className="shrink-0" />
      <span>Descargar PDF</span>
    </a>
  );

  return (
    <div className="space-y-4">
      <div
        role="toolbar"
        aria-label={`Controles de lectura de ${titulo}`}
        className="sticky top-[73px] z-40 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-tarjeta backdrop-blur sm:p-3"
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(ZOOM_MINIMO, z - PASO_DE_ZOOM))}
            disabled={estado !== 'listo' || zoom <= ZOOM_MINIMO}
            aria-label="Reducir"
            className="inline-flex h-11 w-11 items-center justify-center rounded-hamburguesa border border-slate-200 text-verde-900 hover:bg-verde-50 disabled:opacity-50"
          >
            <ZoomOut aria-hidden="true" size={20} />
          </button>
          <span className="min-w-[3.5rem] text-center text-etiqueta font-semibold text-slate-700" aria-live="polite">
            {Math.round(zoom * 100)} %
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(ZOOM_MAXIMO, z + PASO_DE_ZOOM))}
            disabled={estado !== 'listo' || zoom >= ZOOM_MAXIMO}
            aria-label="Ampliar"
            className="inline-flex h-11 w-11 items-center justify-center rounded-hamburguesa border border-slate-200 text-verde-900 hover:bg-verde-50 disabled:opacity-50"
          >
            <ZoomIn aria-hidden="true" size={20} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            disabled={estado !== 'listo' || zoom === 1}
            aria-label="Ajustar al ancho"
            className="inline-flex h-11 w-11 items-center justify-center rounded-hamburguesa border border-slate-200 text-verde-900 hover:bg-verde-50 disabled:opacity-50"
          >
            <Maximize2 aria-hidden="true" size={18} />
          </button>
        </div>
        {estado === 'listo' ? (
          <form onSubmit={irAPagina} className="flex items-center gap-2 text-etiqueta text-slate-700">
            <p className="whitespace-nowrap">
              Página <span className="font-semibold text-verde-950">{paginaActual}</span> de {total}
            </p>
            <input
              id="lector-pagina"
              inputMode="numeric"
              pattern="[0-9]*"
              value={destino}
              onChange={(e) => setDestino(e.target.value.replace(/\D/g, ''))}
              placeholder="Ir a"
              aria-label="Ir a la página"
              className="h-11 w-16 rounded-lg border border-slate-300 px-2 text-center"
            />
            <button type="submit" className="inline-flex h-11 min-w-[44px] items-center justify-center rounded-lg bg-verde-900 px-3 font-semibold text-white">
              Ir
            </button>
          </form>
        ) : null}
      </div>

      <div ref={marco} className="w-full">
        {estado === 'cargando' ? (
          <div role="status" aria-live="polite" className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
            <span aria-hidden="true" className="h-12 w-12 animate-spin rounded-full border-4 border-verde-100 border-t-verde-900" />
            <p className="text-cuerpo text-slate-600">Abriendo la obra…</p>
          </div>
        ) : null}

        {estado === 'error' ? (
          <div role="alert" data-estado="fallo-pdf" className="mx-auto max-w-formulario rounded-tarjeta border border-slate-200/80 bg-white p-6 text-center shadow-tarjeta sm:p-8">
            <span aria-hidden="true" className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-tinte-gris text-verde-900">
              <AlertTriangle size={28} />
            </span>
            <p className="text-seccion font-bold text-verde-950">No se pudo abrir la obra</p>
            <p className="mt-2 text-cuerpo text-slate-600">
              Ocurrió un error al cargar el PDF. Puedes intentarlo de nuevo o descargarlo para leerlo en tu dispositivo.
            </p>
            <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Button onClick={() => setIntento((n) => n + 1)} icon={<RotateCw size={18} />}>
                Reintentar
              </Button>
              {descarga}
            </div>
          </div>
        ) : null}

        {estado === 'listo' && documento && pdfjs && medidasEscaladas ? (
          <div className="lector-pdf space-y-4 overflow-x-auto pb-4" data-paginas={total}>
            {Array.from({ length: total }, (_, i) => (
              <Pagina
                key={i + 1}
                pdfjs={pdfjs}
                documento={documento}
                numero={i + 1}
                total={total}
                escala={escala}
                medidasBase={medidasEscaladas}
                alVerse={alVerse}
              />
            ))}
          </div>
        ) : null}
      </div>

      {estado === 'listo' ? <div className="flex justify-center">{descarga}</div> : null}
    </div>
  );
}
