import localFont from 'next/font/local'

// Self-hosted so `next build` never fetches from Google Fonts. Google sometimes
// serves extensionless `/l/font?kit=…` URLs that crash next/font/google's
// loader (TypeError reading '1' in loader.js), failing builds at random.
//
// Files: Google's latin-subset variable WOFF2s (SIL OFL 1.1, see src/fonts/OFL-*.txt).
// Weight ranges match what was previously requested from Google. Characters outside
// the latin subset (e.g. ł, ő) fall back to the system font, as they did before.

// Root layout fonts, exposed as CSS variables consumed in globals.css.
export const geistSans = localFont({
  src: [{ path: '../fonts/Geist-latin-var.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-geist-sans',
  display: 'swap',
  adjustFontFallback: 'Arial',
})

export const geistMono = localFont({
  src: [{ path: '../fonts/GeistMono-latin-var.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-geist-mono',
  display: 'swap',
  adjustFontFallback: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
})

export const dmSans = localFont({
  src: [{ path: '../fonts/DMSans-latin-var.woff2', weight: '400 700', style: 'normal' }],
  display: 'swap',
  adjustFontFallback: 'Arial',
})

export const archivo = localFont({
  src: [{ path: '../fonts/Archivo-latin-var.woff2', weight: '600 800', style: 'normal' }],
  display: 'swap',
  adjustFontFallback: 'Arial',
})
