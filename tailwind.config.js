/** @type {import('tailwindcss').Config} */

// Fichas del sistema visual de Academia Meriadock (fase 02).
// Fuente: docs/transformacion-visual/02_CORRESPONDENCIA_VISUAL.md, §5
// (correspondencia cromática aprobada por D-18; tipografía D-17;
// medidas §5.3; ampliación tableta/escritorio §5.4, D-16).
const serif = ['"EB Garamond"', 'Garamond', '"Times New Roman"', 'Times', 'serif'];

module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Identidad institucional (se conserva el nombre heredado).
        institutional: {
          dark: '#1E4C45',
          light: '#D9D9D9',
        },
        verde: {
          50: '#F6F8F7', // fondo del área operativa
          100: '#E7F0EE', // fondo del avatar, mosaico de ícono
          200: '#BFD3CE', // borde del avatar, bordes suaves
          400: '#7BA69E', // sólo decorativo (punto de acento, geometría)
          700: '#1E6B60', // acento sobre blanco (antetítulos, íconos)
          800: '#2A5E55', // extremo claro del degradado de identidad
          900: '#1E4C45', // identidad sólida
          950: '#173C37', // títulos; extremo oscuro del degradado
          975: '#0F2A26', // fondo oscuro de acceso
        },
        plata: '#D9D9D9',
        superficie: '#F8FAF9', // ficha o tarjeta secundaria
        tinte: {
          gris: '#EEF1F0',
          verde: '#E3ECEA',
        },
      },
      fontFamily: {
        sans: serif,
        serif,
        mono: serif,
      },
      fontSize: {
        // [móvil] y [escritorio] según §5.2; los componentes combinan ambos.
        'titulo': ['2rem', { lineHeight: '2.375rem' }], // 32/38
        'titulo-lg': ['2.75rem', { lineHeight: '3.25rem' }], // 44/52
        'titulo-curso': ['1.75rem', { lineHeight: '2.125rem' }], // 28/34
        'titulo-curso-lg': ['2.25rem', { lineHeight: '2.75rem' }], // 36/44
        'seccion': ['1.4375rem', { lineHeight: '1.875rem' }], // 23/30
        'seccion-lg': ['1.625rem', { lineHeight: '2.125rem' }], // 26/34
        'antetitulo': ['0.8125rem', { lineHeight: '1.125rem', letterSpacing: '0.16em' }], // 13/18
        'cifra': ['1.875rem', { lineHeight: '2.125rem' }], // 30/34
        'cifra-lg': ['2.25rem', { lineHeight: '2.5rem' }], // 36/40
        'etiqueta': ['1.0625rem', { lineHeight: '1.375rem' }], // 17/22
        'etiqueta-lg': ['1.125rem', { lineHeight: '1.5rem' }], // 18/24
        'cuerpo': ['1.125rem', { lineHeight: '1.75rem' }], // 18/28
        'auxiliar': ['0.9375rem', { lineHeight: '1.25rem' }], // 15/20
        'campo': ['1rem', { lineHeight: '1.375rem' }], // 16/22
        'valor': ['1.125rem', { lineHeight: '1.625rem' }], // 18/26
        'lectura': ['1.1875rem', { lineHeight: '1.9375rem' }], // 19/31
        'lectura-lg': ['1.25rem', { lineHeight: '2.125rem' }], // 20/34
      },
      borderRadius: {
        boton: '10px',
        hamburguesa: '12px',
        tarjeta: '20px',
      },
      boxShadow: {
        flotante: '0 6px 18px -6px rgba(15, 42, 38, 0.18), 0 1px 3px rgba(15, 42, 38, 0.08)',
        tarjeta: '0 1px 2px rgba(15, 42, 38, 0.05)',
        boton: '0 1px 2px rgba(15, 42, 38, 0.08)',
        cajon: '8px 0 24px -8px rgba(15, 42, 38, 0.25)',
      },
      maxWidth: {
        // Contenedor de contenido + margen lateral (§5.4).
        'marco-tableta': '784px', // 720 + 2 × 32
        'marco-escritorio': '1200px', // 1120 + 2 × 40
        formulario: '480px',
        lectura: '720px',
      },
      width: {
        cajon: '72vw',
      },
    },
  },
  plugins: [],
};
