import React, { useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { UploadPage } from './pages/UploadPage.tsx';
import { strings } from './strings.ts';

function MainApp() {
  const [currentPage, setCurrentPage] = useState<'home' | 'upload'>('home');

  useEffect(() => {
    document.title = `${strings.brand} — ${strings.archiveLabel}`;
  }, []);

  return (
    <div className="app-shell">
      <Navbar currentPage={currentPage} onNavigate={setCurrentPage} />
      <div className="app-content">
        {currentPage === 'home' ? (
          <HomePage onNavigateToAdd={() => setCurrentPage('upload')} />
        ) : (
          <UploadPage onNavigateToGallery={() => setCurrentPage('home')} />
        )}
      </div>
      <footer className="site-footer">
        <span className="footer-wordmark">{strings.brand}</span>
        <span>{strings.footerDescription}</span>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <MainApp />
    </ThemeProvider>
  );
}
