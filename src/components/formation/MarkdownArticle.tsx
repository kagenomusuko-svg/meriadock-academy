import type { ReactNode } from 'react';

function inline(text: string): ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return tokens.map((token, index) => {
    if (token.startsWith('**') && token.endsWith('**')) return <strong key={index}>{token.slice(2, -2)}</strong>;
    if (token.startsWith('`') && token.endsWith('`')) return <code key={index} className="rounded bg-slate-100 px-1 py-0.5 text-sm">{token.slice(1, -1)}</code>;
    if (token.startsWith('*') && token.endsWith('*')) return <em key={index}>{token.slice(1, -1)}</em>;
    const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return <a key={index} href={link[2]} target="_blank" rel="noreferrer" className="text-[#1E6B60] underline underline-offset-2">{link[1]}</a>;
    return <span key={index}>{token}</span>;
  });
}

export function MarkdownArticle({ markdown }: { markdown: string }) {
  const lines = markdown.replace(/\r/g, '').split('\n');
  const nodes: ReactNode[] = [];
  let paragraph: string[] = [];
  let list: Array<{ ordered: boolean; text: string }> = [];

  const flushParagraph = () => {
    if (!paragraph.length) return;
    nodes.push(<p key={`p-${nodes.length}`} className="leading-7 text-slate-700">{inline(paragraph.join(' '))}</p>);
    paragraph = [];
  };

  const flushList = () => {
    if (!list.length) return;
    const ordered = list[0].ordered;
    const Tag = ordered ? 'ol' : 'ul';
    nodes.push(
      <Tag key={`l-${nodes.length}`} className={`${ordered ? 'list-decimal' : 'list-disc'} space-y-2 pl-6 text-slate-700`}>
        {list.map((item, index) => <li key={index} className="leading-7">{inline(item.text)}</li>)}
      </Tag>
    );
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) { flushParagraph(); flushList(); continue; }
    if (/^---+$/.test(line.trim())) { flushParagraph(); flushList(); nodes.push(<hr key={`hr-${nodes.length}`} className="my-8 border-slate-200" />); continue; }
    const heading = line.match(/^(#{1,4})\s+(.+)$/);
    if (heading) {
      flushParagraph(); flushList();
      const level = heading[1].length;
      const classes = level === 1 ? 'text-3xl font-semibold text-slate-900' : level === 2 ? 'text-2xl font-semibold text-slate-900 mt-8' : 'text-xl font-semibold text-slate-900 mt-6';
      const Tag = (`h${Math.min(level, 4)}`) as keyof JSX.IntrinsicElements;
      nodes.push(<Tag key={`h-${nodes.length}`} className={classes}>{inline(heading[2])}</Tag>);
      continue;
    }
    const quote = line.match(/^>\s?(.*)$/);
    if (quote) { flushParagraph(); flushList(); nodes.push(<blockquote key={`q-${nodes.length}`} className="border-l-4 border-[#1E4C45] bg-[#F3F8F7] px-5 py-4 italic leading-7 text-slate-700">{inline(quote[1])}</blockquote>); continue; }
    const unordered = line.match(/^[-*]\s+(.+)$/);
    if (unordered) { flushParagraph(); list.push({ ordered: false, text: unordered[1] }); continue; }
    const ordered = line.match(/^\d+[.)]\s+(.+)$/);
    if (ordered) { flushParagraph(); list.push({ ordered: true, text: ordered[1] }); continue; }
    paragraph.push(line.trim());
  }

  flushParagraph(); flushList();
  return <article className="mx-auto max-w-3xl space-y-5">{nodes}</article>;
}
