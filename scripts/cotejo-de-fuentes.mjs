// Cotejo de las fuentes académicas (ampliación correctiva 01 de la fase 05,
// AC05-02 y AC05-03).
//
// Ejecuta, fuera de Next.js y sin red, el descubrimiento y la preparación
// vigentes de Academia (src/lib/content/github.ts,
// src/lib/formation/presentacion.ts y src/lib/content/assessment.ts) sobre
// una copia local, de sólo lectura, del repositorio de contenidos. Las
// solicitudes a la API de contenidos de GitHub se sirven desde esa copia con
// la misma forma de respuesta (como e2e/github-simulado.cjs). No escribe en
// la copia ni en ningún servicio.
//
// Uso:
//   node --experimental-strip-types --import ./scripts/registro-de-cotejo.mjs \
//     scripts/cotejo-de-fuentes.mjs <copia-de-diplomados> [<archivo.json>]
//
// Salida: resumen por sesión en la consola y, si se indica, el detalle en
// JSON (sólo estructura, títulos visibles, categorías y comprobaciones; sin
// texto de los recursos ni contenido de las autoevaluaciones).
import fs from 'node:fs';
import path from 'node:path';

const REPOSITORIO = 'kagenomusuko-svg/diplomados';
const raiz = path.resolve(process.argv[2] || '../diplomados');
const salida = process.argv[3];
if (!fs.existsSync(raiz)) throw new Error(`No existe la copia de contenidos: ${raiz}`);

// --- Simulación de la API de contenidos sobre la copia local -------------
const PREFIJO = `https://api.github.com/repos/${REPOSITORIO}/contents/`;
let solicitudes = 0;
globalThis.fetch = async (entrada) => {
  const url = typeof entrada === 'string' ? entrada : entrada.url;
  if (!url.startsWith(PREFIJO)) return new Response('{}', { status: 404 });
  solicitudes += 1;
  const relativa = new URL(url).pathname
    .slice(`/repos/${REPOSITORIO}/contents/`.length)
    .split('/')
    .map(decodeURIComponent)
    .join('/');
  const absoluta = path.resolve(raiz, relativa);
  if (!absoluta.startsWith(raiz) || !fs.existsSync(absoluta)) return new Response('{}', { status: 404 });
  const cuerpo = fs.statSync(absoluta).isDirectory()
    ? fs.readdirSync(absoluta, { withFileTypes: true }).map((e) => ({
        name: e.name,
        path: `${relativa}/${e.name}`,
        type: e.isDirectory() ? 'dir' : 'file',
      }))
    : { encoding: 'base64', content: fs.readFileSync(absoluta).toString('base64') };
  return new Response(JSON.stringify(cuerpo), { status: 200 });
};

const contenido = await import('../src/lib/content/github.ts');
const { discoverResources, readMarkdown } = contenido;
// Ausentes en versiones anteriores a AC05 (permite cotejar el estado previo).
const identificarLectura = contenido.identificarLectura || (() => null);
const presentacion = await import('../src/lib/formation/presentacion.ts');
const presentarRecursos = presentacion.presentarRecursos || ((r) => r);
const {
  GRUPOS_DE_SESION,
  prepararRecursoDeSesion,
  prepararRecursoDePresentacion,
  recursosEnOrdenDeLectura,
  tituloVisible,
} = presentacion;
const { parseAssessmentMarkdown } = await import('../src/lib/content/assessment.ts');

// --- Comprobaciones -------------------------------------------------------
const limpiar = (t) =>
  t
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
const normalizar = (t) =>
  limpiar(t)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[«»"“”'’.,:;]/g, '')
    .toLowerCase();

function archivosMarkdown(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return archivosMarkdown(p, base);
    return e.name.toLowerCase().endsWith('.md') ? [path.relative(raiz, p)] : [];
  });
}

function encabezados(markdown) {
  return markdown
    .split(/\r?\n/)
    .map((l) => l.match(/^#\s+(\S.*)$/)?.[1])
    .filter(Boolean)
    .map(limpiar);
}

/** Metadatos editoriales (§5.3) visibles entre el título y la primera sección. */
const ETIQUETA_EDITORIAL = /^(?:Sesi[oó]n|Estatuto|Estatus|Tipo|Autor(?:a|as|es)?|Obras?|Edici[oó]n(?:\s[^:]*)?|Selecci[oó]n(?:\s[^:]*)?|Versi[oó]n(?:\s[^:]*)?|Tramo sugerido|Lectura requerida|Tema de lectura|Fuente(?:\s[^:]*)?|Funci[oó]n|ISBN(?:\s[^:]*)?|DOI(?:\s[^:]*)?)$/i;
function metadatosIniciales(markdown) {
  const lineas = markdown.split(/\r?\n/);
  const i = lineas.findIndex((l) => /^#\s+\S/.test(l));
  const fin = lineas.findIndex((l, j) => j > i && /^#{1,6}\s/.test(l));
  return lineas
    .slice(i + 1, fin < 0 ? undefined : fin)
    .map((l) => l.trim().match(/^\*\*([^*]{1,60}?):\*\*/)?.[1])
    .filter((e) => e && ETIQUETA_EDITORIAL.test(e.trim()));
}

const NOMBRE_TECNICO = /_|[a-záéíóúñ][A-ZÁÉÍÓÚÑ]|\.md\b|\bGuia\b/;
// Ampliación correctiva 02: también rutas `Paradigma/…` (p. ej.
// `Paradigma/corpus/fuentes/`) y secciones o etiquetas de control editorial.
// Las URL (enlaces de acceso) no cuentan como rutas técnicas.
const RUTA_TECNICA = /`[^`\n]*\/[^`\n]*\.md`|`Paradigma\/[^`\n]*`|\bSesion_\d+|(?<![\w/:.])(?:Paradigma\/)?corpus\/[\w/-]+/;
const CONTROL_EDITORIAL = /control\s+editorial/i;

function incidencias({ recurso, tarjeta, h1s, preparado, carpeta, identidad }) {
  const lista = [];
  if (NOMBRE_TECNICO.test(tarjeta)) lista.push('nombre-tecnico');
  if (carpeta && /lectura/i.test(carpeta) && recurso.kind !== 'reading') lista.push('categoria-distinta-de-su-carpeta');
  if (h1s.length === 0) lista.push('sin-titulo');
  if (h1s.length > 1) lista.push(`varios-h1(${h1s.length})`);
  const h1 = normalizar(h1s[0] || '');
  if (identidad?.tipo === 'externa') {
    if (!h1.startsWith(normalizar(identidad.obra || ''))) lista.push('titulo-distinto-del-encabezado');
  } else if (h1 !== normalizar(tarjeta)) {
    lista.push('titulo-distinto-del-encabezado');
  }
  const meta = metadatosIniciales(preparado);
  if (meta.length) lista.push(`metadatos-visibles(${meta.join(', ')})`);
  if (RUTA_TECNICA.test(preparado)) lista.push('ruta-tecnica-en-el-texto');
  if (CONTROL_EDITORIAL.test(preparado)) lista.push('control-editorial-visible');
  if (/^(?:Lectura|Sesi[oó]n)\s+\d+\b/i.test(h1s[0] || '')) lista.push('encabezado-organizativo');
  if (/^(?:Acceso al texto|Instrucci[oó]n de lectura|Por qu[eé] se lee)$/i.test(limpiar(tarjeta))) lista.push('titulo-de-seccion-interna');
  return lista;
}

/** Número documental de un recurso: carpeta y archivo (null si la carpeta no está numerada). */
function numeroDocumental(relativa) {
  const partes = relativa.split('/');
  const n = (t) => (t.match(/^(\d+)/) ? Number(t.match(/^(\d+)/)[1]) : null);
  if (partes.length === 1) return [n(partes[0]), 0];
  return [n(partes[0]), n(partes[1]) ?? 0];
}

// --- Recorrido ------------------------------------------------------------
const cursos = fs
  .readdirSync(raiz, { withFileTypes: true })
  .filter((e) => e.isDirectory() && fs.existsSync(path.join(raiz, e.name, 'Presentacion_Diplomado')))
  .map((e) => e.name)
  .sort();

const resultado = { fuente: REPOSITORIO, cursos: [] };

for (const curso of cursos) {
  const entradaCurso = { curso, presentacion: null, sesiones: [] };

  // Presentación del programa.
  {
    const dir = `${curso}/Presentacion_Diplomado`;
    const recursos = await discoverResources(REPOSITORIO, dir);
    const archivos = archivosMarkdown(path.join(raiz, dir));
    const filas = [];
    for (const r of recursos) {
      const preparado = prepararRecursoDePresentacion(await readMarkdown(REPOSITORIO, r.path));
      const tarjeta = tituloVisible(r.title);
      const h1s = encabezados(/^#\s+\S/m.test(preparado) ? preparado : `# ${tarjeta}\n\n${preparado}`);
      filas.push({
        archivo: path.basename(r.path),
        slug: r.slug,
        tarjeta,
        h1: h1s[0] || null,
        incidencias: incidencias({ recurso: { ...r, kind: 'supplemental' }, tarjeta, h1s, preparado, carpeta: null, identidad: null }),
      });
    }
    entradaCurso.presentacion = {
      descubiertos: recursos.length,
      archivos: archivos.length,
      omitidos: archivos.filter((a) => !recursos.some((r) => r.path === a)),
      recursos: filas,
    };
  }

  const sesiones = fs
    .readdirSync(path.join(raiz, curso), { withFileTypes: true })
    .filter((e) => e.isDirectory() && /^Sesion_\d+/.test(e.name))
    .map((e) => e.name)
    .sort();

  for (const sesion of sesiones) {
    const dir = `${curso}/${sesion}`;
    const descubiertos = await discoverResources(REPOSITORIO, dir);
    const recursos = presentarRecursos(descubiertos);
    const archivos = archivosMarkdown(path.join(raiz, dir));
    const evaluaciones = recursos.filter((r) => r.kind === 'assessment');
    const orden = recursosEnOrdenDeLectura(recursos);
    const visibles = recursos.filter((r) => r.kind !== 'assessment' && GRUPOS_DE_SESION.includes(r.group));
    const slugs = recursos.map((r) => r.slug);
    const numeroDeEvaluacion = evaluaciones[0] ? Number(path.basename(evaluaciones[0].path).match(/^\d+/)?.[0]) : null;

    const filas = [];
    for (const [i, r] of orden.entries()) {
      const markdown = await readMarkdown(REPOSITORIO, r.path);
      let preparado = prepararRecursoDeSesion(markdown, r.kind);
      const tarjeta = tituloVisible(r.title);
      if (!/^#\s+\S/m.test(preparado)) preparado = `# ${tarjeta}\n\n${preparado}`;
      const h1s = encabezados(preparado);
      const relativa = path.relative(dir, r.path);
      const carpeta = relativa.includes('/') ? relativa.split('/')[0] : null;
      const identidad = r.kind === 'reading' ? identificarLectura(markdown) : null;
      const original = descubiertos.find((d) => d.path === r.path);
      filas.push({
        posicion: i + 1,
        archivo: relativa,
        categoria: r.group,
        tarjeta,
        h1: h1s[0] || null,
        anterior: i > 0 ? tituloVisible(orden[i - 1].title) : '(sesión)',
        siguiente: i < orden.length - 1 ? tituloVisible(orden[i + 1].title) : evaluaciones.length ? 'Autoevaluación de la sesión' : '(fin)',
        lectura: identidad ? { tipo: identidad.tipo, autor: identidad.autor, obra: identidad.obra } : null,
        categoriaCorregida: original && original.kind !== r.kind ? `${original.kind} → ${r.kind}` : null,
        numero: numeroDocumental(relativa),
        incidencias: incidencias({ recurso: r, tarjeta, h1s, preparado, carpeta, identidad }),
      });
    }

    const herramientas = recursos.filter((r) => r.kind === 'private_tool');
    let preguntas = null;
    if (evaluaciones[0]) {
      try {
        preguntas = parseAssessmentMarkdown(await readMarkdown(REPOSITORIO, evaluaciones[0].path)).questions.length;
      } catch {
        preguntas = 'error';
      }
    }

    // Orden documental (numeración de la fuente) frente al recorrido visible.
    // Se excluyen las carpetas sin número (se ubican por categoría) y el
    // trabajo privado numerado tras la autoevaluación (que es terminal).
    const comparables = filas.filter(
      (f) => f.numero[0] !== null && !(f.categoria === 'Trabajo privado' && numeroDeEvaluacion !== null && f.numero[0] > numeroDeEvaluacion),
    );
    const documental = [...comparables].sort((a, b) => a.numero[0] - b.numero[0] || a.numero[1] - b.numero[1]);
    const ordenDistinto = comparables.some((f, i) => f !== documental[i]);

    entradaCurso.sesiones.push({
      sesion,
      ordenDistintoDelDocumental: ordenDistinto,
      sinNumero: filas.filter((f) => f.numero[0] === null).map((f) => f.archivo),
      archivos: archivos.length,
      descubiertos: recursos.length,
      visibles: visibles.length,
      porCategoria: Object.fromEntries(GRUPOS_DE_SESION.map((g) => [g, visibles.filter((r) => r.group === g).length])),
      evaluaciones: evaluaciones.map((r) => path.relative(dir, r.path)),
      preguntas,
      herramientas: herramientas.map((r) => path.relative(dir, r.path)),
      herramientasNumeradasTrasLaEvaluacion: herramientas
        .filter((r) => numeroDeEvaluacion !== null && Number(path.basename(r.path).match(/^\d+/)?.[0]) > numeroDeEvaluacion)
        .map((r) => path.relative(dir, r.path)),
      carpetasDeLecturas: [...new Set(recursos.map((r) => path.relative(dir, r.path)).filter((p) => p.includes('/')).map((p) => p.split('/')[0]))],
      omitidos: archivos.filter((a) => !recursos.some((r) => r.path === a)).map((a) => path.relative(dir, a)),
      duplicados: slugs.filter((s, i) => slugs.indexOf(s) !== i),
      ultimoAntesDeLaEvaluacion: orden.at(-1) ? tituloVisible(orden.at(-1).title) : null,
      recursos: filas,
    });
  }
  resultado.cursos.push(entradaCurso);
}

// --- Informe --------------------------------------------------------------
let totalSesiones = 0;
let totalRecursos = 0;
const totalIncidencias = {};
for (const c of resultado.cursos) {
  console.log(`\n== ${c.curso} · presentación: ${c.presentacion.descubiertos}/${c.presentacion.archivos} recursos`);
  for (const r of c.presentacion.recursos) {
    if (r.incidencias.length) console.log(`   [P] ${r.archivo}: ${r.tarjeta} | h1: ${r.h1} | ${r.incidencias.join('; ')}`);
  }
  for (const s of c.sesiones) {
    totalSesiones += 1;
    totalRecursos += s.descubiertos;
    const cat = Object.values(s.porCategoria).join('/');
    console.log(
      `-- ${s.sesion}: ${s.descubiertos}/${s.archivos} descubiertos, ${s.visibles} visibles (C/L/A/P ${cat}), evaluación: ${s.evaluaciones.join(', ') || 'NINGUNA'} (${s.preguntas} preguntas)` +
        (s.herramientasNumeradasTrasLaEvaluacion.length ? `, herramienta tras la evaluación: ${s.herramientasNumeradasTrasLaEvaluacion.join(', ')}` : '') +
        (s.omitidos.length ? `, OMITIDOS: ${s.omitidos.join(', ')}` : '') +
        (s.duplicados.length ? `, DUPLICADOS: ${s.duplicados.join(', ')}` : '') +
        (s.ordenDistintoDelDocumental ? ', ORDEN DISTINTO DEL DOCUMENTAL' : '') +
        (s.sinNumero.length ? `, sin número: ${s.sinNumero.length}` : ''),
    );
    for (const r of s.recursos) {
      for (const inc of r.incidencias) totalIncidencias[inc.replace(/\(.*\)/, '')] = (totalIncidencias[inc.replace(/\(.*\)/, '')] || 0) + 1;
      if (r.incidencias.length || r.categoriaCorregida) console.log(`   ${r.posicion}. [${r.categoria}${r.lectura ? ' ' + r.lectura.tipo : ''}] ${r.archivo}: «${r.tarjeta}» | h1: «${r.h1}» | ${[r.categoriaCorregida && 'categoría ' + r.categoriaCorregida, ...r.incidencias].filter(Boolean).join('; ')}`);
    }
  }
}
console.log(`\nSesiones: ${totalSesiones}; recursos descubiertos: ${totalRecursos}; solicitudes simuladas: ${solicitudes}`);
console.log('Incidencias:', JSON.stringify(totalIncidencias));
if (salida) fs.writeFileSync(salida, JSON.stringify(resultado, null, 2));
