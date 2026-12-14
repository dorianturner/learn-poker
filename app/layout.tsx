import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import '@/styles/app.css';
import { THEME_SCRIPT } from '@/lib/theme';
import { ProgressProvider } from '@/components/ProgressProvider';
import { Shell } from '@/components/Shell';
import { SwRegisterLazy as SwRegister } from '@/components/SwRegisterLazy';

const inter = Inter({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-inter', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-mono-jb', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Poker Training', template: '%s · Poker Training' },
  description: 'Short notes and fast scored games that take a numerate beginner to a winning NL25 6-max cash player.',
  applicationName: 'Poker Training',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Poker', statusBarStyle: 'default' },
  icons: { icon: [{ url: '/icons/icon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', sizes: '192x192' }], apple: '/icons/apple-touch-icon.png' },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${inter.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ProgressProvider>
          <Shell>{children}</Shell>
          <SwRegister />
        </ProgressProvider>
      </body>
    </html>
  );
}
