import './styles.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'DecentraCloud',
  description: 'Secure, encrypted file sharing with an on-chain audit trail',
  icons: { icon: '/favicon.svg' }
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
