import { discoverResources, readMarkdown, type ContentResource } from '@/lib/content/github';
import { comprobarAccesoAFormacion } from '@/lib/formation/acceso';
import { ErrorDeFuente } from '@/lib/formation/contexto';
import { prepararRecursoDePresentacion, tituloVisible } from '@/lib/formation/presentacion';
import { leerPrograma } from '@/lib/formation/server';
import {
  EnlaceDeRegreso,
  EstadoDeFormacion,
  FalloDeAcceso,
  FalloDeConsulta,
  NavegacionSecuencial,
} from '@/components/formation/Formacion';
import { MarkdownArticle } from '@/components/formation/MarkdownArticle';

/**
 * Recurso de la presentación del programa (fase 05). Lectura editorial como
 * la de los recursos de sesión. La presentación es parte de la oferta
 * publicada: se consulta sin inscripción, sólo en programas publicados.
 */
export const dynamic = 'force-dynamic';

export default async function RecursoDePresentacionPage({ params }: { params: { courseSlug: string; resourceSlug: string } }) {
  const acceso = await comprobarAccesoAFormacion();
  if (acceso.estado !== 'ok') return <FalloDeAcceso motivo={acceso.estado} />;
  const volverAFormacion = { href: '/formacion', texto: 'Volver a Formación' };

  const programa = await leerPrograma(acceso.supabase, params.courseSlug);
  if (programa.estado === 'error') return <FalloDeConsulta que="el programa" volver={volverAFormacion} />;
  if (programa.estado === 'inexistente')
    return (
      <EstadoDeFormacion
        variante="inexistente"
        titulo="No encontramos este programa"
        mensaje="La dirección no corresponde a ningún programa de la Academia. Revisa el enlace o consulta el catálogo académico."
        volver={volverAFormacion}
      />
    );
  if (programa.estado === 'no-publicado')
    return (
      <EstadoDeFormacion
        variante="no-publicado"
        titulo="Este programa no está disponible actualmente"
        mensaje="El programa no está publicado en este momento."
        volver={volverAFormacion}
      />
    );
  const curso = programa.valor;
  const volverAlPrograma = { href: `/formacion/${curso.slug}#presentacion`, texto: 'Volver al programa' };
  const noEncontrado = (
    <EstadoDeFormacion
      variante="inexistente"
      titulo="No encontramos este recurso"
      mensaje="La dirección no corresponde a ningún recurso de la presentación del programa."
      volver={volverAlPrograma}
    />
  );
  if (!curso.source_repository || !curso.source_root) return noEncontrado;

  let recursos: ContentResource[];
  try {
    recursos = await discoverResources(curso.source_repository, `${curso.source_root}/Presentacion_Diplomado`);
  } catch {
    return <ErrorDeFuente volver={volverAlPrograma} />;
  }
  const indice = recursos.findIndex((r) => r.slug === params.resourceSlug);
  if (indice < 0) return noEncontrado;
  const recurso = recursos[indice];

  let markdown: string;
  try {
    markdown = await readMarkdown(curso.source_repository, recurso.path);
  } catch {
    return <ErrorDeFuente volver={volverAlPrograma} />;
  }
  let preparado = prepararRecursoDePresentacion(markdown);
  if (!/^#\s+\S/m.test(preparado)) preparado = `# ${tituloVisible(recurso.title)}\n\n${preparado}`;

  const anterior = indice > 0 ? recursos[indice - 1] : null;
  const siguiente = indice < recursos.length - 1 ? recursos[indice + 1] : null;
  const base = `/formacion/${curso.slug}/presentacion/recurso`;

  return (
    <main className="marco space-y-6 py-6 sm:py-8 lg:space-y-8 lg:py-10">
      <div className="mx-auto max-w-[44rem] space-y-4">
        <EnlaceDeRegreso href={volverAlPrograma.href}>{curso.title}</EnlaceDeRegreso>
        <p className="text-antetitulo font-bold uppercase text-verde-700">Presentación del programa</p>
      </div>
      <div className="mx-auto max-w-[44rem] rounded-tarjeta border border-slate-200/80 bg-white px-5 py-8 shadow-tarjeta sm:px-10 sm:py-12 lg:px-16 lg:py-14">
        <MarkdownArticle markdown={preparado} />
      </div>
      <div className="mx-auto max-w-[44rem]">
        <NavegacionSecuencial
          etiqueta="Navegación entre recursos de la presentación"
          anterior={anterior ? { href: `${base}/${anterior.slug}`, titulo: tituloVisible(anterior.title) } : null}
          siguiente={siguiente ? { href: `${base}/${siguiente.slug}`, titulo: tituloVisible(siguiente.title) } : null}
        />
      </div>
    </main>
  );
}
