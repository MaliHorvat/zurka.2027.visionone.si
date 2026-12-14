import './globals.css';

const site = process.env.SITE_URL || 'https://zurka.2027.visionone.si';

export const metadata = {
  metadataBase: new URL(site),
  title: 'Party do posronega 2027 – Mega super bombastično',
  description: 'Silvestrovo 2026 → 2027. Kultivator team. Prijava obvezna, izgovori sramotni.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Party do posronega 2027 – Na silo na silo 🎆',
    description: 'Si povabljen? Vpiši skrivno kodo in povej, ali prideš. Dezerterji gredo na sramotilno tablo.',
    type: 'website',
  },
};

export const viewport = { themeColor: '#0b0906' };

export default function RootLayout({ children }) {
  return (
    <html lang="sl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bungee&family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,800;1,600&display=swap"
        />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🍾</text></svg>" />
      </head>
      <body>{children}</body>
    </html>
  );
}
