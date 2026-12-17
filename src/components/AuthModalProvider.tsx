'use client';

import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertCircle,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

type AuthMode = 'login' | 'register' | null;

interface AuthModalContextValue {
  openLogin: () => void;
  openRegister: () => void;
}

const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function useAuthModal() {
  const context = useContext(AuthModalContext);

  if (!context) {
    throw new Error('useAuthModal must be used inside AuthModalProvider');
  }

  return context;
}

export function AuthModalProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>(null);
  const [registered, setRegistered] = useState(false);

  useEffect(() => {
    if (pathname === '/login') {
      setMode('login');
    } else if (pathname === '/register') {
      setMode('register');
    }
  }, [pathname]);

  useEffect(() => {
    if (!mode) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMode(null);
        if (pathname === '/login' || pathname === '/register') {
          router.push('/');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, pathname, router]);

  const value = useMemo(
    () => ({
      openLogin: () => {
        setRegistered(false);
        setMode('login');
      },
      openRegister: () => {
        setRegistered(false);
        setMode('register');
      },
    }),
    []
  );

  const closeModal = () => {
    setMode(null);
    setRegistered(false);

    if (pathname === '/login' || pathname === '/register') {
      router.push('/');
    }
  };

  const closeAfterAuth = () => {
    setMode(null);
    setRegistered(false);
  };

  const switchToLogin = (fromRegistration = false) => {
    setRegistered(fromRegistration);
    setMode('login');
  };

  const switchToRegister = () => {
    setRegistered(false);
    setMode('register');
  };

  return (
    <AuthModalContext.Provider value={value}>
      {children}
      {mode && (
        <AuthModal
          mode={mode}
          registered={registered}
          onClose={closeModal}
          onAuthenticated={closeAfterAuth}
          onLogin={() => switchToLogin(false)}
          onRegister={switchToRegister}
          onRegistrationComplete={() => switchToLogin(true)}
        />
      )}
    </AuthModalContext.Provider>
  );
}

function AuthModal({
  mode,
  registered,
  onClose,
  onAuthenticated,
  onLogin,
  onRegister,
  onRegistrationComplete,
}: {
  mode: Exclude<AuthMode, null>;
  registered: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
  onLogin: () => void;
  onRegister: () => void;
  onRegistrationComplete: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 px-4 py-8 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-7 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
          aria-label="Cerrar"
        >
          <X size={22} />
        </button>

        {mode === 'login' ? (
          <LoginForm
            registered={registered}
            onRegister={onRegister}
            onAuthenticated={onAuthenticated}
          />
        ) : (
          <RegisterForm
            onLogin={onLogin}
            onRegistrationComplete={onRegistrationComplete}
          />
        )}
      </div>
    </div>
  );
}

function LoginForm({
  registered,
  onRegister,
  onAuthenticated,
}: {
  registered: boolean;
  onRegister: () => void;
  onAuthenticated: () => void;
}) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message || 'Error al iniciar sesión');
        setLoading(false);
        return;
      }

      onAuthenticated();
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Error inesperado');
      setLoading(false);
    }
  };

  return (
    <>
      <h1 id="auth-modal-title" className="pr-10 text-2xl font-bold text-gray-900">
        Bienvenido
      </h1>
      <p className="mb-7 mt-2 text-gray-600">
        Inicia sesión en tu cuenta de Academia.
      </p>

      {registered && (
        <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          Cuenta creada. Si tu correo requiere verificación, confírmalo antes de iniciar sesión.
        </div>
      )}

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <AlertCircle className="mt-0.5 text-red-600" size={20} />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="label-field">
            <Mail className="mr-2 inline" size={16} />
            Correo electrónico
          </label>
          <input
            autoFocus
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="tu@email.com"
            className="input-field"
            autoComplete="email"
            required
            disabled={loading}
          />
        </div>

        <div>
          <label className="label-field">
            <Lock className="mr-2 inline" size={16} />
            Contraseña
          </label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="input-field"
            autoComplete="current-password"
            required
            disabled={loading}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
        </button>
      </form>

      <div className="mt-6 border-t border-gray-200 pt-6 text-sm text-gray-600">
        <p>
          ¿No tienes cuenta?{' '}
          <button
            type="button"
            onClick={onRegister}
            className="font-medium text-institutional-dark hover:underline"
          >
            Regístrate aquí
          </button>
        </p>
        <p className="mt-2">
          ¿Olvidaste tu contraseña?{' '}
          <Link
            href="/forgot-password"
            className="font-medium text-institutional-dark hover:underline"
          >
            Recupérala aquí
          </Link>
        </p>
      </div>
    </>
  );
}

function RegisterForm({
  onLogin,
  onRegistrationComplete,
}: {
  onLogin: () => void;
  onRegistrationComplete: () => void;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message || 'Error al registrarse');
        setLoading(false);
        return;
      }

      if (data.user) {
        await supabase
          .from('user_profiles')
          .update({
            first_name: firstName,
            last_name: lastName,
          })
          .eq('user_id', data.user.id);
      }

      onRegistrationComplete();
    } catch {
      setError('Error inesperado');
      setLoading(false);
    }
  };

  return (
    <>
      <h1 id="auth-modal-title" className="pr-10 text-2xl font-bold text-gray-900">
        Crear cuenta
      </h1>
      <p className="mb-7 mt-2 text-gray-600">Únete a Academia Meriadock.</p>

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <AlertCircle className="mt-0.5 text-red-600" size={20} />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="label-field">
              <User className="mr-2 inline" size={16} />
              Nombre
            </label>
            <input
              autoFocus
              type="text"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
              placeholder="Juan"
              className="input-field"
              autoComplete="given-name"
              required
              disabled={loading}
            />
          </div>
          <div>
            <label className="label-field">Apellido</label>
            <input
              type="text"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
              placeholder="Pérez"
              className="input-field"
              autoComplete="family-name"
              required
              disabled={loading}
            />
          </div>
        </div>

        <div>
          <label className="label-field">
            <Mail className="mr-2 inline" size={16} />
            Correo electrónico
          </label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="tu@email.com"
            className="input-field"
            autoComplete="email"
            required
            disabled={loading}
          />
        </div>

        <div>
          <label className="label-field">
            <Lock className="mr-2 inline" size={16} />
            Contraseña
          </label>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            className="input-field"
            autoComplete="new-password"
            required
            disabled={loading}
          />
        </div>

        <div>
          <label className="label-field">
            <Lock className="mr-2 inline" size={16} />
            Confirmar contraseña
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="••••••••"
            className="input-field"
            autoComplete="new-password"
            required
            disabled={loading}
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? 'Registrando...' : 'Crear cuenta'}
        </button>
      </form>

      <div className="mt-6 border-t border-gray-200 pt-6 text-sm text-gray-600">
        ¿Ya tienes cuenta?{' '}
        <button
          type="button"
          onClick={onLogin}
          className="font-medium text-institutional-dark hover:underline"
        >
          Inicia sesión aquí
        </button>
      </div>
    </>
  );
}
