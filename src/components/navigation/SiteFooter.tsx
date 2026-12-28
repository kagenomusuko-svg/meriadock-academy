import Link from 'next/link';
import { HelpCircle, Mail, Youtube } from 'lucide-react';
import { InstitutionalLockup } from '@/components/ui/Identity';
import {
  ACCESOS_RAPIDOS,
  CANAL_YOUTUBE,
  CORREO_CONTACTO,
  DESCRIPCION_INSTITUTO,
  LEMA,
  NOMBRE_CENTRO,
  RAZON_SOCIAL,
} from '@/lib/institucional';

const heading = 'text-antetitulo font-bold uppercase text-plata';
const link = 'flex min-h-[44px] items-center text-cuerpo text-white/90 underline-offset-4 hover:text-white hover:underline';

/**
 * Pie institucional (CAP-13; D-19): verde sólido con filete plata; sólo
 * enlaces, canales y datos reales de Meriadock. La clase `site-footer` se
 * conserva: el certificado la oculta al imprimir.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer border-t-[3px] border-plata">
      <div className="mx-auto grid w-full gap-10 px-6 pb-8 pt-10 sm:max-w-marco-tableta sm:grid-cols-2 sm:gap-x-8 sm:px-8 lg:max-w-marco-escritorio lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-10 lg:px-10 lg:pt-14">
        <div className="sm:col-span-2 lg:col-span-1">
          <div className="inline-flex max-w-full rounded-lg bg-white px-4 py-3">
            <InstitutionalLockup sealSize={48} />
          </div>
          <p className="mt-6 max-w-xl text-cuerpo text-plata">{DESCRIPCION_INSTITUTO}</p>
          <p className="mt-3 max-w-xl text-auxiliar italic text-plata">«{LEMA}»</p>
          <ul className="mt-6 flex gap-4" aria-label="Canales">
            <li>
              <a
                href={CANAL_YOUTUBE.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${CANAL_YOUTUBE.etiqueta} (se abre en una pestaña nueva)`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <Youtube aria-hidden="true" size={20} />
              </a>
            </li>
          </ul>
        </div>

        <nav aria-labelledby="pie-accesos">
          <h2 id="pie-accesos" className={heading}>
            Accesos rápidos
          </h2>
          <ul className="mt-4 space-y-1">
            {ACCESOS_RAPIDOS.map((item) => (
              <li key={item.href}>
                <a className={link} href={item.href}>
                  {item.etiqueta}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={heading}>Contacto</h2>
          <ul className="mt-4 space-y-1">
            <li>
              <a className={`${link} gap-3`} href={`mailto:${CORREO_CONTACTO}`}>
                <Mail aria-hidden="true" size={18} className="shrink-0" />
                <span className="break-all">{CORREO_CONTACTO}</span>
              </a>
            </li>
            {/* F07-03 (FD-11, D-44): página real de preguntas frecuentes. */}
            <li>
              <Link className={`${link} gap-3`} href="/preguntas-frecuentes">
                <HelpCircle aria-hidden="true" size={18} className="shrink-0" />
                Preguntas frecuentes
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <p className="mx-auto w-full px-6 py-5 text-center text-auxiliar text-plata sm:max-w-marco-tableta sm:px-8 lg:max-w-marco-escritorio lg:px-10">
          © {year} {NOMBRE_CENTRO}, {RAZON_SOCIAL} Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
