import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Living Sketchbook',
  description: 'A bio-organic canvas where sketches breathe.',
  keywords: ['generative art', 'creative coding', 'WebGL', 'interactive'],
  authors: [{ name: 'Living Sketchbook' }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#020805',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* Courier for that lab-notebook feel */}
      </head>
      <body>{children}</body>
    </html>
  );
}