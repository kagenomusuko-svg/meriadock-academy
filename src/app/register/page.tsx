import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { IdentityBackdrop } from '@/components/ui/PublicShell';
import { SITE_URL } from '@/lib/institucional';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = {
  title: 'Crear cuenta · Instituto Politécnico Meriadock',
};

/**
 * Registro como página completa (CAP-03; D-04): banda de identidad,
 * título de dos pesos, regreso al portal y tarjeta blanca con el
 * formulario. Sin fotografías ni recursos de terceros.
 */
export default function RegisterPage() {
  return (
    <main className="bg-verde-50">
      <IdentityBackdrop as="section" className="text-center">
        <div className="marco py-10 sm:py-14">
          <p className="text-antetitulo font-bold uppercase text-plata">Instituto Politécnico Meriadock</p>
          <p className="mt-3 text-seccion font-bold uppercase tracking-[0.06em] text-white lg:text-seccion-lg">
            Crea tu cuenta
          </p>
          <p className="mx-auto mt-3 max-w-xl text-cuerpo text-plata">
            El registro es personal. Los datos que proporciones se tratarán conforme al{' '}
            <a
              href={`${SITE_URL}/aviso-de-privacidad`}
              className="font-semibold text-white underline underline-offset-4 hover:text-plata"
            >
              Aviso de Privacidad
            </a>
            .
          </p>
        </div>
      </IdentityBackdrop>

      <div className="marco pb-14 pt-8 sm:pb-20 sm:pt-12">
        <h1
          id="titulo-pagina"
          className="text-[2.375rem] leading-[2.75rem] text-verde-950 sm:text-[2.75rem] sm:leading-[3.25rem]"
        >
          <span className="font-normal">Crea tu </span>
          <span className="font-extrabold">cuenta</span>
        </h1>
        <Link
          href="/"
          className="mt-4 inline-flex h-11 items-center gap-2 rounded-boton border-2 border-verde-900 bg-white px-4 text-etiqueta font-semibold text-verde-900 transition hover:bg-verde-50"
        >
          <ArrowLeft aria-hidden="true" size={18} />
          Volver al portal
        </Link>

        <section
          aria-labelledby="registro-datos"
          className="mx-auto mt-8 max-w-[560px] rounded-tarjeta border border-slate-200/80 bg-white p-6 shadow-flotante sm:p-8"
        >
          <header className="mb-7 text-center">
            <h2 id="registro-datos" className="text-seccion font-bold text-verde-950 lg:text-seccion-lg">
              Datos de la cuenta
            </h2>
            <p className="mt-2 text-cuerpo text-slate-600">
              Completa los datos requeridos para crear tu cuenta en el Instituto Politécnico Meriadock.
            </p>
          </header>
          <RegisterForm />
        </section>
      </div>
    </main>
  );
}
