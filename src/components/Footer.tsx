const SITE_URL = 'https://www.meriadock.org.mx';

export function Footer() {
  return (
    <footer className="site-footer mt-8">
      <div className="mx-auto flex max-w-[1100px] flex-col items-start justify-between gap-6 px-4 py-8 md:flex-row">
        <div className="flex items-start gap-4">
          <a
            href={`${SITE_URL}/home`}
            aria-label="Ir al sitio principal de Centro Multidisciplinario Meriadock"
            className="shrink-0"
          >
            <img
              src={`${SITE_URL}/logo.svg`}
              alt="Logo AC"
              style={{
                width: 96,
                height: 96,
                objectFit: 'contain',
                filter: 'grayscale(1) brightness(0.95) invert(0.95) saturate(0%)',
                imageRendering: 'auto',
                color: '#D9D9D9',
              }}
            />
          </a>

          <div>
            <div className="font-semibold text-[var(--meriadock-silver)]">
              Centro Multidisciplinario Meriadock
            </div>
            <div className="mb-2 text-sm text-[var(--meriadock-silver)]">
              Formación y Asesoría A.C.
            </div>
            <div className="text-sm italic text-[var(--meriadock-silver)]">
              &quot;La fuerza interior nos impulsa, un pequeño apoyo de los demás nos bendice&quot;
            </div>
          </div>
        </div>

        <div className="text-sm">
          <a
            className="text-[var(--meriadock-silver)] transition hover:text-white"
            href={`${SITE_URL}/aviso-de-privacidad`}
          >
            Aviso de Privacidad
          </a>
        </div>
      </div>

      <div className="border-t py-4" style={{ borderColor: 'rgba(217,217,217,0.08)' }}>
        <div className="mx-auto max-w-[1100px] px-4 text-sm text-[var(--meriadock-silver)]">
          © {new Date().getFullYear()} Centro Multidisciplinario Meriadock — Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
}
