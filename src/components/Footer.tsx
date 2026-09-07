const SITE_URL = 'https://www.meriadock.org.mx';

export function Footer() {
  return (
    <footer className="site-footer mt-8">
      <div className="mx-auto flex max-w-[1100px] flex-col items-start justify-between gap-6 px-4 py-8 md:flex-row">
        <div className="flex items-start gap-4">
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

        <div className="flex gap-8 text-sm">
          <div>
            <h4 className="font-semibold text-[var(--meriadock-silver)]">Institucional</h4>
            <ul className="mt-2 text-[var(--meriadock-silver)]">
              <li><a className="hover:text-white" href={`${SITE_URL}/transparencia`}>Transparencia</a></li>
              <li><a className="hover:text-white" href={`${SITE_URL}/aviso-de-privacidad`}>Aviso de Privacidad</a></li>
              <li>
                <a
                  className="hover:text-white"
                  href="https://drive.google.com/file/d/1iE31g4YxZgIZ2Z9GIJuSqmh9gX-fyh2F/view?usp=drive_link"
                >
                  Código de Conducta
                </a>
              </li>
              <li><a className="hover:text-white" href={`${SITE_URL}/queremos-escucharte`}>Queremos escucharte</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-[var(--meriadock-silver)]">Contáctanos</h4>
            <div className="mt-2 text-[var(--meriadock-silver)]">contacto@meriadock.org.mx</div>
            <div className="mt-3 flex gap-3 text-[var(--meriadock-silver)]">
              <a
                className="hover:text-white"
                href="https://www.youtube.com/@CentroMeriadock"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Canal de YouTube de Centro Meriadock"
              >
                YouTube
              </a>
            </div>
          </div>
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
