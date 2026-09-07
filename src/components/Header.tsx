'use client';

import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';

interface HeaderProps {
  userName?: string;
}

export function Header({ userName }: HeaderProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const supabase = createClient();
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
    };
    getUser();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <div className="border-b border-gray-200 bg-white" aria-label="Navegación de Academia Meriadock">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-14 items-center justify-between gap-4">
          <Link href="/dashboard" className="text-sm font-semibold text-institutional-dark">
            Academia Meriadock
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            <Link href="/dashboard" className="text-sm text-gray-700 transition hover:text-institutional-dark">
              Dashboard
            </Link>
            <Link href="/profile" className="text-sm text-gray-700 transition hover:text-institutional-dark">
              Perfil
            </Link>
          </nav>

          <div className="hidden items-center gap-4 md:flex">
            {(userName || user?.email) && (
              <span className="max-w-[240px] truncate text-sm text-gray-500">
                {userName || user?.email}
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 text-sm text-gray-700 transition hover:text-institutional-dark"
            >
              <LogOut size={16} />
              Salir
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen((value) => !value)}
            className="text-institutional-dark md:hidden"
            aria-expanded={isOpen}
            aria-controls="academy-mobile-navigation"
          >
            {isOpen ? <X size={22} /> : <Menu size={22} />}
            <span className="sr-only">Abrir navegación de Academia</span>
          </button>
        </div>

        {isOpen && (
          <div id="academy-mobile-navigation" className="border-t border-gray-100 pb-4 md:hidden">
            <nav className="flex flex-col gap-1 pt-3">
              <Link href="/dashboard" className="py-2 text-sm text-gray-700">Dashboard</Link>
              <Link href="/profile" className="py-2 text-sm text-gray-700">Perfil</Link>
              {(userName || user?.email) && (
                <span className="py-2 text-sm text-gray-500">{userName || user?.email}</span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-2 py-2 text-left text-sm text-gray-700"
              >
                <LogOut size={16} />
                Salir
              </button>
            </nav>
          </div>
        )}
      </div>
    </div>
  );
}
