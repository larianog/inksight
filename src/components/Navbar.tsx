import React from 'react';
import { Compass, Moon, Plus, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.tsx';
import { strings } from '../strings.ts';

interface NavbarProps {
  currentPage: 'home' | 'upload';
  onNavigate: (page: 'home' | 'upload') => void;
  photoCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate, photoCount }) => {
  const { theme, toggleTheme } = useTheme();
  const targetTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button className="brand-button" onClick={() => onNavigate('home')} aria-label={strings.galleryTitle}>
          <span className="wordmark">{strings.brand}</span>
          <span className="brand-caption">{strings.archiveLabel}</span>
          <span className="mobile-brand-caption">{strings.gallery.toLowerCase()}</span>
        </button>

        <nav className="site-nav" aria-label={strings.brand}>
          <button
            className={`nav-button ${currentPage === 'home' ? 'is-current' : ''}`}
            onClick={() => onNavigate('home')}
            aria-current={currentPage === 'home' ? 'page' : undefined}
          >
            <Compass aria-hidden="true" />
            <span>{strings.gallery}</span>
            {photoCount !== undefined && <span className="nav-count">{photoCount}</span>}
          </button>
          <button
            className={`nav-button nav-button-primary ${currentPage === 'upload' ? 'is-current' : ''}`}
            onClick={() => onNavigate('upload')}
            aria-current={currentPage === 'upload' ? 'page' : undefined}
          >
            <Plus aria-hidden="true" />
            <span>{strings.addPhoto}</span>
          </button>
          <button
            className="theme-button"
            type="button"
            onClick={toggleTheme}
            aria-label={strings.themeTitle(targetTheme)}
            title={strings.themeTitle(targetTheme)}
          >
            {theme === 'dark' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            <span>{theme === 'dark' ? strings.dark : strings.light}</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
