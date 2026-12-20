import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Predict — Play with knowledge',
  description: 'Free prediction contests. Earn virtual points and compete on skill.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
