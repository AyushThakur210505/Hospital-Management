import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { SessionProvider } from 'next-auth/react';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: {
    default: 'Hospital OPD Queue System - Book Appointments Online',
    template: '%s | Hospital OPD Queue System',
  },
  description: 'Skip the queue! Book hospital OPD appointments online, get instant queue tokens, and track live consultation progress from home.',
  keywords: ['hospital appointment', 'OPD booking', 'queue management', 'doctor appointment', 'hospital queue'],
  openGraph: {
    title: 'Hospital OPD Queue System',
    description: 'Book hospital appointments online and track your queue in real-time.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <SessionProvider>
          {children}
          <Toaster />
        </SessionProvider>
      </body>
    </html>
  );
}
