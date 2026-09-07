import type { Metadata } from 'next';
import { Footer } from '@/components/Footer';
import { InstitutionalHeader } from '@/components/InstitutionalHeader';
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
        <div className="flex min-h-screen flex-col">
          <InstitutionalHeader />
          <div className="flex-1">{children}</div>
          <Footer />
        </div>
      </body>
    </html>
  );
}
