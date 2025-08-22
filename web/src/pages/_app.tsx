import type { AppProps } from 'next/app';
import React from 'react';
import '../styles.css';
import Link from 'next/link';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <header className="header">
        <div className="brand">AI Family Doctor</div>
        <nav className="nav">
          <Link href="/">Login</Link>
          <Link href="/household">Household</Link>
          <Link href="/consults">Consults</Link>
          <Link href="/ai-consult">AI Consult</Link>
          <Link href="/pricing">Pricing</Link>
          <button
            className="btn secondary"
            onClick={() => {
              const root = document.documentElement;
              const dark = root.classList.toggle('theme-dark');
              try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
            }}
            style={{ marginLeft: 12 }}
          >Toggle theme</button>
        </nav>
      </header>
      <main className="container">
        <Component {...pageProps} />
      </main>
    </>
  );
}
