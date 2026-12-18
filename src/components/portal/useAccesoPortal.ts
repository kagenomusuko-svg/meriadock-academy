'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { esFalloTransitorio } from '@/lib/fallos';

/**
 * Acceso a una página del portal (fase 04, corrección O-03-04).
 *
 * Antes, el perfil y la administración trataban cualquier `getUser` fallido
 * o cancelado como «sin sesión» y hacían `router.push('/login')`; en
 * WebKit, al abandonar la página mientras cargaba, la solicitud cancelada
 * redirigía al acceso y secuestraba la navegación. Ahora se distinguen:
 *
 * 1. `sin-sesion`: no hay sesión (o el servicio la rechaza): se sustituye la
 *    página por el acceso.
 * 2. `fallo-transitorio`: fallo de comunicación o error del servicio: se
 *    informa y se ofrece reintentar; no se infiere un cierre de sesión.
 * 3. cancelación al abandonar la página: el resultado se descarta (la
 *    página se desmontó, cambió de ruta o se está descargando).
 * 4. cuenta suspendida y 5. cuenta inactiva: se sustituye la página por el
 *    aviso correspondiente.
 * 6. `sin-autorizacion`: la persona está autenticada pero no tiene el
 *    permiso de la función (se presenta explícitamente; la ocultación de
 *    una entrada no sustituye esta comprobación).
 *
 * Una respuesta tardía (de una consulta anterior o de una página
 * abandonada) nunca redirige: cada consulta lleva un número de generación
 * y sólo la vigente, con la página montada en la misma ruta, actúa.
 *
 * Un cierre de sesión posterior (en esta u otra pestaña) retira el estado
 * autorizado sin navegar: el encabezado decide el destino del cierre.
 */
export type Acceso =
  | { estado: 'verificando' }
  | { estado: 'autorizado'; user: User }
  | { estado: 'sin-autorizacion'; user: User }
  | { estado: 'fallo-transitorio' }
  | { estado: 'sesion-concluida' }
  | { estado: 'redirigiendo'; destino: string };

type Cliente = ReturnType<typeof createClient>;

async function estadoDeCuenta(supabase: Cliente): Promise<{ error: boolean; status: string | null }> {
  const { data, error } = await supabase.rpc('get_my_account_status');
  if (error) return { error: true, status: null };
  const fila = Array.isArray(data) ? data[0] : data;
  return { error: false, status: (fila as { status?: string } | null)?.status ?? null };
}

export function useAccesoPortal({ permiso }: { permiso?: string } = {}) {
  const router = useRouter();
  const [acceso, setAcceso] = useState<Acceso>({ estado: 'verificando' });
  const generacion = useRef(0);
  const montado = useRef(true);
  const abandonando = useRef(false);
  const usuario = useRef<string | null>(null);

  const verificar = useCallback(async () => {
    const actual = ++generacion.current;
    const ruta = window.location.pathname;
    const vigente = () =>
      montado.current && actual === generacion.current && !abandonando.current && window.location.pathname === ruta;
    const redirigir = (destino: string) => {
      setAcceso({ estado: 'redirigiendo', destino });
      router.replace(destino);
    };

    setAcceso({ estado: 'verificando' });
    try {
      const supabase = createClient();
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (!vigente()) return;
      if (!user) {
        if (esFalloTransitorio(error)) setAcceso({ estado: 'fallo-transitorio' });
        else redirigir('/login');
        return;
      }

      const cuenta = await estadoDeCuenta(supabase);
      if (!vigente()) return;
      if (cuenta.error) return setAcceso({ estado: 'fallo-transitorio' });
      if (cuenta.status === 'suspended') return redirigir('/account-suspended');
      if (cuenta.status === 'inactive') return redirigir('/account-inactive');

      if (permiso) {
        const { data: permitido, error: errorPermiso } = await supabase.rpc('can_do', {
          p_permission_name: permiso,
        });
        if (!vigente()) return;
        if (errorPermiso) return setAcceso({ estado: 'fallo-transitorio' });
        usuario.current = user.id;
        if (permitido !== true) return setAcceso({ estado: 'sin-autorizacion', user });
      }

      usuario.current = user.id;
      setAcceso({ estado: 'autorizado', user });
    } catch {
      if (!vigente()) return;
      setAcceso({ estado: 'fallo-transitorio' });
    }
  }, [permiso, router]);

  useEffect(() => {
    montado.current = true;
    abandonando.current = false;
    void verificar();

    const alSalir = () => {
      abandonando.current = true;
    };
    const alVolver = () => {
      abandonando.current = false;
    };
    window.addEventListener('pagehide', alSalir);
    window.addEventListener('pageshow', alVolver);

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === 'SIGNED_OUT') {
        generacion.current += 1;
        usuario.current = null;
        setAcceso((previo) => (previo.estado === 'redirigiendo' ? previo : { estado: 'sesion-concluida' }));
        return;
      }
      if (evento === 'SIGNED_IN' && usuario.current && sesion?.user.id !== usuario.current) {
        // Otra cuenta en otra pestaña: el estado mostrado ya no corresponde.
        setTimeout(() => void verificar(), 0);
      }
    });

    return () => {
      montado.current = false;
      generacion.current += 1;
      window.removeEventListener('pagehide', alSalir);
      window.removeEventListener('pageshow', alVolver);
      subscription.unsubscribe();
    };
  }, [verificar]);

  return { acceso, reintentar: verificar };
}
