'use client';

import { createClient } from '@/lib/supabase/client';
import { useAuthModal } from '@/components/AuthModalProvider';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BookOpen, Users, Beaker, ArrowRight } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const { openLogin, openRegister } = useAuthModal();

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        router.push('/dashboard');
      }
    };

    checkAuth();
  }, [router]);

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-b from-institutional-dark to-gray-50 text-white py-20 sm:py-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl sm:text-6xl font-bold mb-6">
            Academia Meriadock
          </h1>
          <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
            Una plataforma integral de formación, investigación y desarrollo
            tecnológico. Conecta, aprende y crece con nosotros.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              type="button"
              onClick={openRegister}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-institutional-dark font-semibold rounded-lg hover:shadow-lg transition"
            >
              Crear cuenta gratis
              <ArrowRight size={20} />
            </button>
            <button
              type="button"
              onClick={openLogin}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 border-2 border-white text-white font-semibold rounded-lg hover:bg-white/10 transition"
            >
              Tengo cuenta
            </button>
          </div>
        </div>
      </section>

      {/* Características */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-center mb-16 text-gray-900">
            Pilares de Academia Meriadock
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Formación */}
            <div className="bg-gradient-to-b from-blue-50 to-white border border-blue-200 rounded-lg p-8">
              <BookOpen size={40} className="text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Formación
              </h3>
              <p className="text-gray-600">
                Programas educativos estructurados, cursos especializados y
                espacios de aprendizaje colaborativo diseñados para potenciar
                tus capacidades.
              </p>
            </div>

            {/* Investigación */}
            <div className="bg-gradient-to-b from-green-50 to-white border border-green-200 rounded-lg p-8">
              <Beaker size={40} className="text-green-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Investigación y Desarrollo
              </h3>
              <p className="text-gray-600">
                Generamos conocimiento y desarrollamos herramientas que
                amplíen nuestra capacidad para comprender y resolver problemas
                complejos.
              </p>
            </div>

            {/* Comunidad */}
            <div className="bg-gradient-to-b from-purple-50 to-white border border-purple-200 rounded-lg p-8">
              <Users size={40} className="text-purple-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                Trabajo Comunitario
              </h3>
              <p className="text-gray-600">
                Diseñamos e implementamos iniciativas que generan condiciones
                materiales de posibilidad para personas y comunidades.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
