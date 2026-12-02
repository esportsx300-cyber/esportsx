import type { Metadata } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import { MotionProvider } from '@/components/ui/MotionProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { getSiteUrl } from '@/lib/supabase/config';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    template: '%s | E-SPORT X',
    default: 'E-SPORT X — Competitive Gaming & Esports Arena',
  },
  description:
    'Production-grade competitive esports platform for verified tournaments, team rosters, structured brackets, match centers, and seasonal leaderboards.',
  applicationName: 'E-SPORT X',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${spaceGrotesk.variable} dark h-full`}
    >
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="min-h-full bg-[#09090D] text-[#F8FAFC] font-sans antialiased flex flex-col">
        <MotionProvider>
          <ToastProvider>{children}</ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
