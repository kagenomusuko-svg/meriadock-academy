import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthLayout } from '@/components/ui/PublicShell';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = {
  title: 'Acceso al portal · Academia Meriadock',
};

export default function LoginPage() {
  return (
    <AuthLayout>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
