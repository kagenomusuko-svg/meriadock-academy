import { ArrowLeft, BookMarked, ClipboardCheck, FileWarning, Hash, LockKeyhole, Route } from 'lucide-react';
import { cargarSesion, leerRecursosDeSesion } from '@/lib/formation/contexto';
import { GRUPOS_DE_SESION, tituloVisible } from '@/lib/formation/presentacion';
import { CompleteSessionButton } from '@/components/formation/CompleteSessionButton';
import { NavegacionSecuencial, descripcionDeAutoevaluacion, estadoDeSesion } from '@/components/formation/Formacion';
import { ResourceTile } from '@/components/formation/ResourceTile';
import { Reintentar } from '@/components/portal/Reintentar';
import { ButtonLink } from '@/components/ui/Button';
import { DataTile, IdentityCard, SectionCard } from '@/components/ui/Cards';
import { Callout } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/States';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Sesión del programa (fase 05; CAP-07, CAP-12). Tarjeta de identidad con
 * los datos registrados de la sesión (sin fechas: el registro no las
 * contiene), recursos por categoría —sólo las que tienen recursos reales—,
 * autoevaluación con su criterio registrado, cierre del recorrido y
 * navegación entre sesiones con su nombre real.
 */
export const dynamic = 'force-dynamic';

const SLUG_DE_GRUPO: Record<(typeof GRUPOS_DE_SESION)[number], string> = {
  Contenido: 'contenido',
  Lecturas: 'lecturas',
  Actividades: 'actividades',
  'Práctica con Prometeo': 'practica-con-prometeo',
  'Trabajo privado': 'trabajo-privado',
};

export default async function SesionPage({ params }: { params: { courseSlug: string; moduleSlug: string } }) {
  const carga = await cargarSesion(params.courseSlug, params.moduleSlug);
  if (carga.estado === 'pagina') return carga.pagina;
  const { curso, sesion, sesiones, indice } = carga.contexto;

  const recursos = await leerRecursosDeSesion(curso, sesion);
  const base = `/formacion/${curso.slug}/${sesion.slug}`;
  const anterior = indice > 0 ? sesiones[indice - 1] : null;
  const siguiente = indice < sesiones.length - 1 ? sesiones[indice + 1] : null;
  const estado = estadoDeSesion(sesion);
  const evaluacion = sesion.evaluacion?.publicada ? sesion.evaluacion : null;

  const navegables = recursos.estado === 'ok' ? recursos.valor.filter((r) => r.kind !== 'assessment') : [];
  const grupos = GRUPOS_DE_SESION.map((grupo) => ({ grupo, items: navegables.filter((r) => r.group === grupo) })).filter(
    (g) => g.items.length > 0,
  );

  return (
    <main className="marco space-y-6 py-8 sm:py-10 lg:space-y-8 lg:py-12">
      <IdentityCard as="header" labelledBy="sesion-titulo">
        <div className="mb-6 max-w-sm">
          <ButtonLink href={`/formacion/${curso.slug}#sesiones`} variant="light" fullWidth icon={<ArrowLeft size={18} />}>
            Volver al programa
          </ButtonLink>
        </div>
        <Eyebrow tone="dark" icon={<BookMarked size={16} />}>
          Sesión {sesion.numero}
        </Eyebrow>
        <AccentTitle tone="dark" size="course" id="sesion-titulo" className="mt-2">
          {sesion.title}
        </AccentTitle>
        {sesion.description ? <p className="mt-4 max-w-3xl text-cuerpo text-white/85">{sesion.description}</p> : null}
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: <BookMarked size={20} />, label: 'Programa', value: curso.title },
            { icon: <Hash size={20} />, label: 'Sesión', value: `Sesión ${sesion.numero} de ${sesiones.length}` },
            {
              icon: <Route size={20} />,
              label: 'Recorrido',
              value: sesion.recorrido ? (sesion.recorrido.registrado ? 'Completado' : 'Pendiente') : 'Sin registro requerido',
            },
            {
              icon: <ClipboardCheck size={20} />,
              label: 'Autoevaluación',
              value: sesion.evaluacion ? (sesion.evaluacion.aprobada ? 'Aprobada' : 'Pendiente') : 'Sin autoevaluación',
            },
          ].map((dato) => (
            <li key={dato.label}>
              <DataTile icon={dato.icon} label={dato.label} value={dato.value} />
            </li>
          ))}
        </ul>
        {estado.completa ? (
          <p className="mt-4 text-etiqueta font-semibold text-white">{curso.institutional_review ? 'Recorrido registrado.' : 'Sesión completada: recorrido registrado y autoevaluación aprobada.'}</p>
        ) : null}
      </IdentityCard>

      {recursos.estado === 'error' ? (
        <div role="alert" className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3 text-cuerpo">
            <FileWarning aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-red-800" />
            <div>
              <p className="font-semibold text-red-900">No se pudieron cargar los recursos de la sesión.</p>
              <p className="mt-1 text-red-800">La fuente académica no respondió correctamente. El contenido no se ha retirado: inténtalo de nuevo en un momento.</p>
            </div>
          </div>
          <Reintentar variant="outline" />
        </div>
      ) : grupos.length === 0 && !evaluacion ? (
        <SectionCard>
          <EmptyState dashed icon={<BookMarked />} title="Esta sesión todavía no tiene recursos publicados" />
        </SectionCard>
      ) : null}

      {grupos.map(({ grupo, items }) => {
        const id = `grupo-${SLUG_DE_GRUPO[grupo]}`;
        return (
          <SectionCard key={grupo} labelledBy={id}>
            <AccentTitle as="h2" size="section" accent={false} id={id} className="mb-4 lg:mb-6">
              {grupo}
            </AccentTitle>
            {grupo === 'Trabajo privado' ? (
              <div className="mb-5">
                <Callout eyebrow="Trabajo privado" icon={<LockKeyhole size={16} />}>
                  Estos recursos son de trabajo personal: no se entregan ni forman parte de la calificación.
                </Callout>
              </div>
            ) : null}
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((recurso) => (
                <li key={recurso.path}>
                  <ResourceTile title={tituloVisible(recurso.title)} kind={recurso.kind} href={`${base}/recurso/${recurso.slug}`} />
                </li>
              ))}
            </ul>
          </SectionCard>
        );
      })}

      {evaluacion ? (
        <SectionCard labelledBy="grupo-evaluacion">
          <AccentTitle as="h2" size="section" accent={false} id="grupo-evaluacion" className="mb-4 lg:mb-6">
            Evaluación
          </AccentTitle>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <ResourceTile
              title="Autoevaluación de la sesión"
              kind="assessment"
              href={`${base}/evaluacion`}
              subtitle={evaluacion.aprobada ? 'Evaluación · aprobada' : 'Evaluación'}
              detail={descripcionDeAutoevaluacion(evaluacion) ?? undefined}
            />
          </div>
        </SectionCard>
      ) : null}

      {sesion.recorrido ? (
        <SectionCard labelledBy="cierre-titulo">
          <AccentTitle as="h2" size="section" accent={false} id="cierre-titulo">
            Cierre de la sesión
          </AccentTitle>
          <p className="mb-5 mt-2 max-w-3xl text-cuerpo text-slate-600">
            Cuando hayas recorrido los materiales de esta sesión, registra su recorrido. {curso.institutional_review ? 'Tu avance se conserva sin emitir documentos.' : 'La sesión se completa al registrar el recorrido y aprobar su autoevaluación.'}
          </p>
          <CompleteSessionButton lessonId={sesion.recorrido.leccionId} completed={sesion.recorrido.registrado} />
        </SectionCard>
      ) : null}

      <NavegacionSecuencial
        etiqueta="Navegación entre sesiones"
        anterior={anterior ? { href: `/formacion/${curso.slug}/${anterior.slug}`, titulo: `Sesión ${anterior.numero} · ${anterior.title}` } : null}
        siguiente={siguiente ? { href: `/formacion/${curso.slug}/${siguiente.slug}`, titulo: `Sesión ${siguiente.numero} · ${siguiente.title}` } : null}
      />
    </main>
  );
}
