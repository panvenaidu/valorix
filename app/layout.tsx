import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL } from '@/lib/constants';
import { ServiceWorker } from '@/components/layout/AppShell';
import { ConsentBanner } from '@/components/layout/Consent';
import { Backdrop } from '@/components/layout/Backdrop';
import { Glass } from '@/components/layout/Glass';
import { ThemeBar } from '@/components/layout/Theme';
import { Motion } from '@/components/layout/Motion';
import { THEME_SCRIPT } from '@/lib/theme';
import './globals.css';
import './theme.css';
import './motion.css';
import './glass.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: {
    default: `${SITE_NAME} — VALORANT Dashboard`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'VALORANT',
    'Valorix',
    'VALORANT companion',
    'VALORANT match history',
    'VALORANT stats',
    'VALORANT tracker',
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  metadataBase: new URL(SITE_URL),
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — VALORANT Dashboard`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — VALORANT Dashboard`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
  applicationName: SITE_NAME,
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: 'black',
  },
  formatDetection: { telephone: false },
  verification: {
    ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { other: { 'msvalidate.01': process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } } : {}),
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

// ── Root Layout ───────────────────────────────────────
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className={inter.variable} suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <ThemeBar />
        <Backdrop />
        {children}
        <Motion />
        <Glass />
        <ServiceWorker />
        <ConsentBanner />
      </body>
    </html>
  );
}
