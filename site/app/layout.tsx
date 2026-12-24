import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/dm-mono/latin-400.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';

export const metadata: Metadata = {
  title: { default: 'VarVarLinks Golf Co. | Custom clubs and club repair in Raeford, NC', template: '%s | VarVarLinks Golf Co.' },
  description: 'Independent golf club repair and custom builds in Raeford, North Carolina. Serving Pinehurst, Southern Pines and the Sandhills.',
  robots: { index: false, follow: false }, // Local preview. Remove at launch.
};
export const viewport: Viewport = { themeColor: '#FFC5CC' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a><Header /><main id="main" tabIndex={-1}>{children}</main><Footer /></body></html>;
}
