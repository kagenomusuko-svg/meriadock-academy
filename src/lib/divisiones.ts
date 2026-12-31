/**
 * Divisiones del Instituto, en el orden en que se muestran en la portada.
 *
 * `visible: false` la deja latente: la imagen y la ficha siguen en el
 * repositorio, pero no aparece en el sitio. Si todas están latentes, la
 * sección completa se oculta.
 */
export interface Division {
  slug: string;
  nombre: string;
  visible: boolean;
}

export const DIVISIONES: readonly Division[] = [
  { slug: 'ciencias-economicas-y-empresariales', nombre: 'Ciencias Económicas y Empresariales', visible: true },
  { slug: 'educacion-y-desarrollo-profesional', nombre: 'Educación y Desarrollo Profesional', visible: true },
  { slug: 'metrologia-causal-e-investigacion-aplicada', nombre: 'Metrología Causal e Investigación Aplicada', visible: true },
  { slug: 'tecnologia-e-ingenieria-digital', nombre: 'Tecnología e Ingeniería Digital', visible: true },
  { slug: 'ciencias-juridicas-y-politicas', nombre: 'Ciencias Jurídicas y Políticas', visible: true },
  { slug: 'estudios-ontologicos-y-filosoficos', nombre: 'Estudios Ontológicos y Filosóficos', visible: true },
  { slug: 'ciencias-humanas-y-relaciones-sociales', nombre: 'Ciencias Humanas y Relaciones Sociales', visible: true },
];

export const DIVISIONES_VISIBLES = DIVISIONES.filter((division) => division.visible);

export const divisionVisible = (slug: string) => DIVISIONES_VISIBLES.find((division) => division.slug === slug);

/** Tipos de programa: las mismas imágenes para todas las divisiones. */
export const TIPOS_DE_PROGRAMA = [
  { slug: 'cursos', nombre: 'Cursos' },
  { slug: 'diplomados', nombre: 'Diplomados' },
  { slug: 'talleres', nombre: 'Talleres' },
] as const;
