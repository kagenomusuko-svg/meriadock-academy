import type { Metadata } from 'next';
import { AuthModalProvider } from '@/components/AuthModalProvider';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/700.css';
import '@fontsource/eb-garamond/800.css';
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
      <body className="bg-verde-50">
        <AuthModalProvider>
          <div className="flex min-h-screen flex-col">
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
        </AuthModalProvider>
      </body>
    </html>
  );
}
