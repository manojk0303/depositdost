import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'DepositDost | A Move-In Record That Becomes Evidence At Move-Out',
  description: 'AI-powered tenant security deposit protection platform built with Google Gemini 4 Hydrogen, Decisions API, and Gemini 4 Neon for Bengaluru & Indian renters.',
  keywords: ['DepositDost', 'Gemini 4', 'Google Idea Sprints', 'Security Deposit', 'Bengaluru Renters', 'Model Tenancy Act'],
  authors: [{ name: 'Manojkumar K' }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-brand-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
