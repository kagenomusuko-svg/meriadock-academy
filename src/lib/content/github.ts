import 'server-only';

export type GitHubContentKind =
  | 'content'
  | 'reading'
  | 'activity'
  | 'private_tool'
  | 'assessment'
  | 'supplemental';

interface GitHubEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
}

export interface ContentResource {
  slug: string;
  title: string;
  kind: GitHubContentKind;
  path: string;
  group: string;
  order: number;
}

const DEFAULT_REF = process.env.DIPLOMADOS_CONTENT_REF || 'main';
const INSTITUTIONAL_AUTHOR = 'Miguel Hilario Olvera Aguilar';

function encodePath(path: string) {
  return path
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

async function githubRequest<T>(repository: string, path: string, ref = DEFAULT_REF): Promise<T> {
  const token = process.env.GITHUB_CONTENT_TOKEN;
  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(
    `https://api.github.com/repos/${repository}/contents/${encodePath(path)}?ref=${encodeURIComponent(ref)}`,
    { headers, next: { revalidate: 300 } }
  );

  if (!response.ok) {
    const hint = token
      ? ''
      : ' Configura GITHUB_CONTENT_TOKEN con acceso de lectura al repositorio privado.';
    throw new Error(`No fue posible leer el contenido académico (${response.status}).${hint}`);
  }

  return response.json() as Promise<T>;
}

export async function listDirectory(repository: string, path: string): Promise<GitHubEntry[]> {
  const result = await githubRequest<GitHubEntry[]>(repository, path);
  if (!Array.isArray(result)) throw new Error('La ruta académica no es un directorio.');
  return result.sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export async function readMarkdown(repository: string, path: string): Promise<string> {
  const result = await githubRequest<{ content?: string; encoding?: string }>(repository, path);
  if (!result.content || result.encoding !== 'base64') {
    throw new Error('El recurso académico no contiene Markdown legible.');
  }
  return Buffer.from(result.content.replace(/\n/g, ''), 'base64').toString('utf8');
}

function stripOrder(name: string) {
  return name.replace(/^\d+[_-]?/, '').replace(/\.md$/i, '');
}

function orderFromName(name: string) {
  const match = name.match(/^(\d+)/);
  return match ? Number(match[1]) : 999;
}

function humanize(name: string) {
  const base = stripOrder(name).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const replacements: Record<string, string> = {
    Proposito: 'Propósito',
    'Conceptos clave': 'Conceptos clave',
    Apertura: 'Apertura',
    Evaluacion: 'Evaluación',
    Epilogo: 'Epílogo',
    'Texto de cierre': 'Texto de cierre',
    'Relaciones clave': 'Relaciones clave',
    'Lecturas de relectura': 'Lecturas de relectura',
    'Que es este diplomado': 'Qué es este diplomado',
    'Que es y que no es': 'Qué es y qué no es',
    'Que no es': 'Qué no es',
    'Como esta organizado': 'Cómo está organizado',
    'Como se trabaja en cada sesion': 'Cómo se trabaja en cada sesión',
    'Como se trabaja y acredita': 'Cómo se trabaja y acredita',
    'Como se acredita': 'Cómo se acredita',
    'Antes de comenzar': 'Antes de comenzar',
  };
  return replacements[base] || base;
}

function cleanHeadingText(value: string) {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[\*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBlockTitle(markdown: string) {
  const match = markdown.match(/^#{1,6}\s+Bloque\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/im);
  return match?.[1] ? cleanHeadingText(match[1]) : null;
}

function extractActivityTitle(markdown: string) {
  const match = markdown.match(/^#{1,6}\s+Actividad\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/im);
  return match?.[1] ? cleanHeadingText(match[1]) : null;
}

function extractReadingDescriptor(markdown: string) {
  const headings = Array.from(markdown.matchAll(/^#{1,6}\s+(.+?)\s*$/gm));

  for (const match of headings) {
    const raw = match[1]?.trim();
    if (!raw) continue;

    const clean = cleanHeadingText(raw);
    if (!clean) continue;
    if (/^Lectura\s+\d+\b/i.test(clean)) continue;
    if (/^Sesión\s+\d+\b/i.test(clean)) continue;
    return raw;
  }

  return null;
}

function extractReadingTitle(markdown: string) {
  const descriptor = extractReadingDescriptor(markdown);
  return descriptor ? cleanHeadingText(descriptor) : null;
}

function extractMarkedWork(value: string) {
  const italic = value.match(/\*([^*\r\n]+)\*/);
  if (italic?.[1]) return cleanHeadingText(italic[1]);

  const guillemets = value.match(/«([^»\r\n]+)»/);
  if (guillemets?.[1]) return cleanHeadingText(guillemets[1]);

  const curlyQuotes = value.match(/“([^”\r\n]+)”/);
  if (curlyQuotes?.[1]) return cleanHeadingText(curlyQuotes[1]);

  return null;
}

function stripAuthorPrefix(value: string, author: string | null) {
  if (!author) return value;

  const normalizedValue = value.toLocaleLowerCase('es-MX');
  const normalizedAuthor = author.toLocaleLowerCase('es-MX');
  if (!normalizedValue.startsWith(normalizedAuthor)) return value;

  const rest = value
    .slice(author.length)
    .replace(/^\s*[,·:—–-]\s*/, '')
    .trim();
  return rest || value;
}

function extractReadingAuthor(markdown: string) {
  const metadata = markdown.match(/^\*\*Autor:\*\*[ \t]*([^\r\n]+)$/im);
  if (metadata?.[1]) return cleanHeadingText(metadata[1]);

  const heading = markdown.match(/^#\s+Lectura\s+\d+\s*·\s*(.+?)\s*$/im);
  if (heading?.[1]) return cleanHeadingText(heading[1]);

  const descriptor = extractReadingDescriptor(markdown);
  if (!descriptor) return null;

  const markerIndex = descriptor.search(/\*[^*\r\n]+\*|«[^»\r\n]+»|“[^”\r\n]+”/);
  if (markerIndex > 0) {
    const prefix = cleanHeadingText(descriptor.slice(0, markerIndex))
      .replace(/[,\s·:—–-]+$/g, '')
      .trim();
    if (prefix) return prefix;
  }

  return null;
}

function simplifyWorkLabel(value: string, author: string | null) {
  let work = stripAuthorPrefix(cleanHeadingText(value), author)
    .replace(/\s*\(\d{4}(?:\s*[–-]\s*\d{4})?\)\s*$/, '')
    .trim();

  work = work.split(/\s+(?:·|—|–|-)\s+/)[0]?.trim() || work;
  work = work
    .replace(/,\s*(?:Cap(?:ítulo|\.)?|Libro|Canto|§|Secci[oó]n|Estudios?)\b.*$/i, '')
    .trim();

  return work || null;
}

function extractReadingWork(markdown: string, author: string | null) {
  const descriptor = extractReadingDescriptor(markdown);
  if (descriptor) {
    const marked = extractMarkedWork(descriptor);
    if (marked) return marked;

    const simplified = simplifyWorkLabel(descriptor, author);
    if (simplified) return simplified;
  }

  const metadata = markdown.match(/^\*\*Obra:\*\*[ \t]*([^\r\n]+)$/im);
  if (!metadata?.[1]) return null;

  const marked = extractMarkedWork(metadata[1]);
  if (marked) return marked;

  return simplifyWorkLabel(metadata[1], author);
}

function isInstitutionalAuthor(author: string | null) {
  return Boolean(
    author &&
    author.toLocaleLowerCase('es-MX') === INSTITUTIONAL_AUTHOR.toLocaleLowerCase('es-MX')
  );
}

function extractInstitutionalReadingLabel(markdown: string) {
  const author = extractReadingAuthor(markdown);
  if (!isInstitutionalAuthor(author)) return null;

  const title = extractReadingTitle(markdown);
  if (!title) return null;

  const chapterTitle = title.replace(/^.*?\s+[—–-]\s+/, '').trim();
  return chapterTitle || title;
}

function extractExternalReadingLabel(markdown: string) {
  const author = extractReadingAuthor(markdown);
  if (!author || isInstitutionalAuthor(author)) return null;

  const work = extractReadingWork(markdown, author);
  if (!work) return null;

  return `${work} · ${author}`;
}

async function titleForResource(
  repository: string,
  path: string,
  name: string,
  kind: GitHubContentKind,
) {
  const fallback = humanize(name);
  const isBlock = /^Bloque\s+\d+$/i.test(fallback);
  if (!isBlock && kind !== 'reading' && kind !== 'activity') return fallback;

  const markdown = await readMarkdown(repository, path);
  if (kind === 'reading') {
    return extractExternalReadingLabel(markdown) || extractInstitutionalReadingLabel(markdown) || extractReadingTitle(markdown) || fallback;
  }
  if (kind === 'activity') {
    return extractActivityTitle(markdown) || fallback;
  }
  return extractBlockTitle(markdown) || fallback;
}

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function classify(name: string, parent = ''): GitHubContentKind {
  const value = `${parent}/${name}`.toLowerCase();
  if (value.includes('evaluacion')) return 'assessment';
  if (value.includes('herramienta')) return 'private_tool';
  if (value.includes('actividad')) return 'activity';
  if (value.includes('lectura')) return 'reading';
  return 'content';
}

function groupFor(kind: GitHubContentKind) {
  switch (kind) {
    case 'reading': return 'Lecturas';
    case 'activity': return 'Actividades';
    case 'private_tool': return 'Trabajo privado';
    case 'assessment': return 'Evaluación';
    default: return 'Contenido';
  }
}

export async function discoverResources(repository: string, directory: string): Promise<ContentResource[]> {
  const entries = await listDirectory(repository, directory);
  const resources: ContentResource[] = [];

  for (const entry of entries) {
    if (entry.type === 'file' && entry.name.toLowerCase().endsWith('.md')) {
      const kind = classify(entry.name);
      resources.push({
        slug: slugify(entry.name),
        title: await titleForResource(repository, entry.path, entry.name, kind),
        kind,
        path: entry.path,
        group: groupFor(kind),
        order: orderFromName(entry.name),
      });
      continue;
    }

    if (entry.type === 'dir') {
      const children = await listDirectory(repository, entry.path);
      for (const child of children) {
        if (child.type !== 'file' || !child.name.toLowerCase().endsWith('.md')) continue;
        const kind = classify(child.name, entry.name);
        resources.push({
          slug: slugify(`${entry.name}-${child.name}`),
          title: await titleForResource(repository, child.path, child.name, kind),
          kind,
          path: child.path,
          group: groupFor(kind),
          order: orderFromName(entry.name) * 100 + orderFromName(child.name),
        });
      }
    }
  }

  return resources.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'es'));
}
