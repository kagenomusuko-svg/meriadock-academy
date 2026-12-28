/**
 * Datos institucionales reales usados por el marco del portal (fase 02).
 *
 * Fuente de los enlaces: pie de página de `meriadock-site`
 * (components/Footer.jsx) y texto de pages/ejes/educacion-formacion.jsx.
 * No añadir enlaces, redes, ubicaciones ni contactos que no existan (D-19).
 */
export const SITE_URL = 'https://www.meriadock.org.mx';

export const SELLO_URL = `${SITE_URL}/ac_seal.png`;
export const SELLO_ALT = 'Sello del Centro Multidisciplinario Meriadock';

export const INICIO_URL = `${SITE_URL}/home`;

export const NOMBRE_ACADEMIA = 'Academia Meriadock';
export const NOMBRE_INSTITUTO = 'Instituto Politécnico Meriadock';
export const NOMBRE_CENTRO = 'Centro Multidisciplinario Meriadock';
export const RAZON_SOCIAL = 'Formación y Asesoría A.C.';
export const LEMA = 'La fuerza interior nos impulsa, un pequeño apoyo de los demás nos bendice';

export const DESCRIPCION_ACADEMIA =
  'Academia Meriadock es el programa permanente mediante el cual la Asociación organiza su oferta de educación y formación en línea.';

export const ACCESOS_RAPIDOS: ReadonlyArray<{ etiqueta: string; href: string }> = [
  { etiqueta: 'Inicio', href: INICIO_URL },
  { etiqueta: 'Transparencia', href: `${SITE_URL}/transparencia` },
  { etiqueta: 'Aviso de Privacidad', href: `${SITE_URL}/aviso-de-privacidad` },
  {
    etiqueta: 'Código de Conducta',
    href: 'https://drive.google.com/file/d/1iE31g4YxZgIZ2Z9GIJuSqmh9gX-fyh2F/view?usp=drive_link',
  },
  { etiqueta: 'Queremos escucharte', href: `${SITE_URL}/queremos-escucharte` },
];

export const CORREO_CONTACTO = 'contacto@meriadock.org.mx';

export const CANAL_YOUTUBE = {
  etiqueta: 'Canal de YouTube del Centro Meriadock',
  href: 'https://www.youtube.com/@CentroMeriadock',
};
