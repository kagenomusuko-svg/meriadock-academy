import { CORREO_CONTACTO, DESCRIPCION_INSTITUTO, SITE_URL } from '@/lib/institucional';

/**
 * F07-03 — Preguntas frecuentes (FD-11; D-44: borrador verificable).
 *
 * Cada respuesta describe el funcionamiento real de Academia y cita, en
 * `fuente`, la pantalla, el texto o la regla de la que procede (informe
 * 18, §2). No se incluyen costos, fechas, plazos ni políticas que no
 * consten. Si cambia el comportamiento descrito, se actualiza aquí.
 */
export interface Enlace {
  texto: string;
  href: string;
  /** Destino fuera de Academia (correo o sitio institucional). */
  externo?: boolean;
}

export interface Pregunta {
  id: string;
  pregunta: string;
  /** Párrafos de texto llano. */
  respuesta: string[];
  /** Acciones bajo la respuesta (áreas táctiles de 44 px; protocolo §6). */
  enlaces?: Enlace[];
  /** Origen comprobado de la respuesta (no se muestra). */
  fuente: string;
}

export interface Grupo {
  id: string;
  titulo: string;
  preguntas: Pregunta[];
}

const correo: Enlace = { texto: 'Escribir por correo', href: `mailto:${CORREO_CONTACTO}`, externo: true };

export const PREGUNTAS_FRECUENTES: Grupo[] = [
  {
    id: 'cuenta',
    titulo: 'Cuenta y acceso',
    preguntas: [
      {
        id: 'que-es',
        pregunta: '¿Qué es el Instituto Politécnico Meriadock?',
        respuesta: [
          DESCRIPCION_INSTITUTO,
          'Para recorrer los programas de Formación y consultar la Biblioteca necesitas una cuenta con la sesión iniciada.',
        ],
        fuente: 'src/lib/institucional.ts (DESCRIPCION_INSTITUTO); comprobación de acceso de servidor en Formación y Biblioteca',
      },
      {
        id: 'crear-cuenta',
        pregunta: '¿Cómo creo una cuenta?',
        respuesta: [
          'En la página de acceso, elige «Crear cuenta» y escribe tu nombre, tu apellido, tu correo electrónico y una contraseña de al menos 6 caracteres.',
          'Si el correo no estaba registrado, recibirás un mensaje para confirmar tu cuenta. Confírmala antes de iniciar sesión.',
        ],
        enlaces: [{ texto: 'Crear cuenta', href: '/register' }],
        fuente: 'src/app/register/RegisterForm.tsx (campos y longitud mínima); src/app/login/LoginForm.tsx (aviso «Solicitud de registro recibida»)',
      },
      {
        id: 'recuperar-contrasena',
        pregunta: 'Olvidé mi contraseña, ¿qué hago?',
        respuesta: [
          'En la página de acceso, elige «Recuperar contraseña» y escribe el correo de tu cuenta. Recibirás un enlace para establecer una contraseña nueva.',
          'Si al abrirlo el enlace ya no es válido, solicita uno nuevo desde la misma página.',
        ],
        enlaces: [{ texto: 'Recuperar contraseña', href: '/forgot-password' }],
        fuente: 'src/app/login/LoginForm.tsx; src/app/forgot-password; src/app/reset-password (estado «Enlace no válido»)',
      },
      {
        id: 'datos-perfil',
        pregunta: '¿Cómo actualizo mis datos?',
        respuesta: ['En «Mi perfil», elige «Editar datos». Puedes actualizar tu nombre, el nombre que se muestra, tu teléfono y tu puesto o cargo.'],
        fuente: 'src/app/profile/page.tsx (botón «Editar datos» y campos editables)',
      },
      {
        id: 'cuenta-suspendida',
        pregunta: 'Mi cuenta aparece suspendida o inactiva. ¿Qué significa?',
        respuesta: [
          `Mientras la cuenta está suspendida o inactiva no es posible usar el portal. Si crees que se trata de un error o deseas reactivarla, escribe a ${CORREO_CONTACTO}.`,
        ],
        enlaces: [correo],
        fuente: 'src/app/account-suspended y src/app/account-inactive; correo de contacto institucional (D-19)',
      },
    ],
  },
  {
    id: 'formacion',
    titulo: 'Formación',
    preguntas: [
      {
        id: 'iniciar-programa',
        pregunta: '¿Cómo inicio un programa?',
        respuesta: [
          'En Formación, el catálogo académico muestra los programas publicados. Abre el programa y elige «Iniciar programa»: se registra tu inscripción y se habilitan sus sesiones, tu avance y las autoevaluaciones.',
        ],
        fuente: 'src/app/formacion/(catalogo)/page.tsx; src/app/formacion/[courseSlug]/(programa)/page.tsx (texto de «Modalidad de acceso»); RPC start_course',
      },
      {
        id: 'acceso-autorizacion',
        pregunta: '¿Qué significa «Acceso sujeto a autorización»?',
        respuesta: [
          'El programa requiere una autorización vigente para tu cuenta, que concede la administración del Instituto. Se comprueba al iniciar el programa. En la página del programa verás si tu autorización está vigente, vencida o revocada.',
          `Para solicitarla, escribe a ${CORREO_CONTACTO}.`,
        ],
        enlaces: [correo],
        fuente: 'modalidadDeAcceso (src/components/formation/Formacion.tsx); F07-02 (concesiones y texto del titular); RPC start_course',
      },
      {
        id: 'programas-con-costo',
        pregunta: '¿Algunos programas tienen costo?',
        respuesta: [
          'Sí. En el catálogo, cada programa indica si es «Gratuito» o «Con costo»; en un programa con costo, su página muestra el importe registrado.',
          `El Instituto no recibe pagos en línea. Para inscribirte en un programa con costo, escribe a ${CORREO_CONTACTO}. Una vez confirmado el pago, la administración concede el acceso a tu cuenta y podrás iniciar el programa desde su página.`,
        ],
        enlaces: [correo],
        fuente: 'F07-04, D-45 (modalidadDeAcceso y costo registrado en src/lib/costos.ts; inscripción por correo y concesión de F07-02)',
      },
      {
        id: 'acreditar',
        pregunta: '¿Cómo se acredita un programa?',
        respuesta: [
          'Completando los requisitos de sus sesiones: registrar el recorrido de cada sesión que lo exige («Registrar el recorrido de la sesión») y aprobar cada autoevaluación obligatoria. La pestaña «Resumen» del programa muestra el avance de cada requisito.',
        ],
        fuente: 'docs/ALTA_DE_NUEVOS_CURSOS.md §11 (regla de acreditación); CompleteSessionButton; tarjetas «Requisito por sesión» del programa',
      },
      {
        id: 'repetir-autoevaluacion',
        pregunta: 'Si no apruebo una autoevaluación, ¿puedo intentarlo de nuevo?',
        respuesta: [
          'Sí. Si no alcanzas el criterio de aprobación, puedes revisar el material de la sesión y enviar un nuevo intento. Para acreditar basta con tener un intento aprobado en cada autoevaluación obligatoria.',
        ],
        fuente: 'página de autoevaluación («Enviar un nuevo intento»); docs/ALTA_DE_NUEVOS_CURSOS.md §11 («al menos un intento aprobado»)',
      },
      {
        id: 'certificado',
        pregunta: '¿Cuándo y cómo obtengo mi certificado?',
        respuesta: [
          'El certificado se emite al acreditar el programa y aparece en la pestaña «Certificado» del programa. Desde ahí puedes consultarlo e imprimirlo o guardarlo en PDF («Imprimir / guardar PDF»). No se envía por correo.',
        ],
        fuente: 'AGENTS.md y docs/ALTA_DE_NUEVOS_CURSOS.md §12 (emisión al acreditar; sin PDF almacenado ni cola de correo); src/app/certificado/[token]',
      },
      {
        id: 'verificar-certificado',
        pregunta: '¿Cómo se comprueba que un certificado es auténtico?',
        respuesta: [
          'Cada certificado incluye un código QR que lleva a su página de verificación pública, sin necesidad de cuenta. Ahí constan el folio, la persona titular, el programa y la fecha de emisión, e indica si el certificado está vigente o revocado.',
        ],
        fuente: 'src/lib/certificates/qr.ts; src/app/verificar-certificado/[token]/page.tsx (datos y estados)',
      },
    ],
  },
  {
    id: 'biblioteca',
    titulo: 'Biblioteca',
    preguntas: [
      {
        id: 'que-ofrece',
        pregunta: '¿Qué ofrece la Biblioteca?',
        respuesta: [
          'Las publicaciones que el Centro Meriadock difunde en su sitio. Con tu sesión iniciada puedes consultar la ficha de cada obra, leerla en el propio Instituto y descargarla en PDF.',
        ],
        fuente: 'F07-01 (catálogo, ficha, lector integrado y descarga; acceso sólo con sesión, D-39)',
      },
    ],
  },
  {
    id: 'contacto',
    titulo: 'Contacto',
    preguntas: [
      {
        id: 'otra-consulta',
        pregunta: 'Tengo otra consulta. ¿A dónde me dirijo?',
        respuesta: [`Escribe a ${CORREO_CONTACTO}. También puedes usar «Queremos escucharte» en el sitio del Centro Meriadock.`],
        enlaces: [correo, { texto: 'Queremos escucharte', href: `${SITE_URL}/queremos-escucharte`, externo: true }],
        fuente: 'src/lib/institucional.ts (CORREO_CONTACTO y enlace «Queremos escucharte», D-19)',
      },
    ],
  },
];
