import type { Metadata } from 'next';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { SiteHeader } from '@/components/navigation/SiteHeader';
import { DesplazamientoDeAnclas } from '@/components/navigation/DesplazamientoDeAnclas';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/600.css';
import '@fontsource/eb-garamond/700.css';
import '@fontsource/eb-garamond/800.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Instituto Politécnico Meriadock',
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
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </div>
        <DesplazamientoDeAnclas />
      </body>
    </html>
  );
}
