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
          <span className="small" style={{ opacity: 0.8 }}>For you:</span>
          <Link href="/">Sign in</Link>
          <Link href="/household">Family</Link>
          <Link href="/consults">My Visits</Link>
          <Link href="/ai-consult">Ask a doctor (AI)</Link>
          <span className="small" style={{ marginLeft: 12, opacity: 0.8 }}>For clinicians:</span>
          <Link href="/clinician">Console</Link>
          <Link href="/pricing">Plans & Billing</Link>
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
      <div className="layout">
        <aside className="sidebar">
          <div className="brand">AI Family Doctor</div>
          <div className="group small" style={{ opacity: 0.8, marginTop: 8 }}>For you</div>
          <nav className="nav-vert">
            <Link href="/">Sign in</Link>
            <Link href="/household">Family</Link>
            <Link href="/consults">My Visits</Link>
            <Link href="/ai-consult">Ask a doctor (AI)</Link>
          </nav>
          <div className="group small" style={{ opacity: 0.8, marginTop: 12 }}>For clinicians</div>
          <nav className="nav-vert">
            <Link href="/clinician">Console</Link>
            <Link href="/pricing">Plans & Billing</Link>
          </nav>
          <button
            className="btn secondary"
            onClick={() => {
              const root = document.documentElement;
              const dark = root.classList.toggle('theme-dark');
              try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
            }}
            style={{ marginTop: 12 }}
          >Toggle theme</button>
        </aside>
        <main className="content container">
          <Component {...pageProps} />
        </main>
      </div>
    </>
  );
}
