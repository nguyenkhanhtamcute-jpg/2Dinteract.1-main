import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ThemeProviderWrapper } from '@/components/theme-provider';
import { Header } from '@/components/header';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: '2Dinteract — English Speaking Practice',
  description:
    'Practice English speaking with prompts, live transcription, instant scoring and 2D semantic visualization.',
  openGraph: {
    images: [
      {
        url: 'https://bolt.new/static/og_default.png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: [
      {
        url: 'https://bolt.new/static/og_default.png',
      },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} overflow-x-hidden`}>
        <ThemeProviderWrapper>
          <div className="flex min-h-screen flex-col overflow-x-hidden bg-gradient-to-b from-background via-background to-teal-50/50 dark:to-teal-950/10">
            <Header />
            <main className="mx-auto w-full max-w-5xl flex-1 overflow-x-hidden px-4 py-8 sm:px-6 sm:py-10">
              {children}
            </main>
            <footer className="border-t border-border/60 py-6">
              <p className="text-center text-sm text-muted-foreground">
                2Dinteract — Practice English, one conversation at a time.
              </p>
            </footer>
          </div>
        </ThemeProviderWrapper>
      </body>
    </html>
  );
}
