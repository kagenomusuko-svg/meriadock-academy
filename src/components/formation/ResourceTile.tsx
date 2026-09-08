import Link from 'next/link';
import { BookOpen, CheckSquare, Compass, FileText, Lightbulb, PencilLine } from 'lucide-react';
import type { GitHubContentKind } from '@/lib/content/github';

const config: Record<GitHubContentKind, { icon: typeof FileText; shell: string; label: string }> = {
  content: { icon: FileText, shell: 'bg-sky-600', label: 'Contenido' },
  reading: { icon: BookOpen, shell: 'bg-amber-500', label: 'Lectura' },
  activity: { icon: PencilLine, shell: 'bg-rose-500', label: 'Actividad' },
  private_tool: { icon: Compass, shell: 'bg-violet-600', label: 'Trabajo privado' },
  assessment: { icon: CheckSquare, shell: 'bg-emerald-700', label: 'Evaluación' },
  supplemental: { icon: Lightbulb, shell: 'bg-teal-600', label: 'Recurso' },
};

export function ResourceTile({ title, kind, href, subtitle }: { title: string; kind: GitHubContentKind; href: string; subtitle?: string }) {
  const item = config[kind];
  const Icon = item.icon;
  return (
    <Link href={href} className="group min-h-[154px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className={`${item.shell} flex h-[92px] items-center justify-center`}><Icon size={44} strokeWidth={1.6} className="text-white" /></div>
      <div className="px-3 py-3">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{subtitle || item.label}</div>
        <div className="mt-1 text-sm font-semibold leading-5 text-slate-800 group-hover:text-[#1E4C45]">{title}</div>
      </div>
    </Link>
  );
}
