import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { HydrationGate } from '@/components/HydrationGate';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'PrepPilot — Prepare with purpose',
  description:
    'Personal career and interview preparation OS: plan your days, learn systematically, practise coding and measure interview readiness.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <HydrationGate>{children}</HydrationGate>
      </body>
    </html>
  );
}
