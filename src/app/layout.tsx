import type { Metadata } from 'next';
import { AuthModalProvider } from '@/components/AuthModalProvider';
import { Footer } from '@/components/Footer';
import { InstitutionalHeader } from '@/components/InstitutionalHeader';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/700.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Academia Meriadock',
  description: 'Plataforma de formación, investigación y tecnología',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body className="bg-white">
        <AuthModalProvider>
          <div className="flex min-h-screen flex-col">
            <InstitutionalHeader />
            <div className="flex-1">{children}</div>
            <Footer />
          </div>
        </AuthModalProvider>
      </body>
    </html>
  );
}
