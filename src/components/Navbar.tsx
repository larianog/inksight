import React from 'react';
import { Moon, Sun } from './Icons.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { strings } from '../strings.ts';

interface NavbarProps {
  onNavigateToHome: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onNavigateToHome }) => {
  const { theme, toggleTheme } = useTheme();
  const targetTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button className="brand-button" onClick={onNavigateToHome} aria-label={strings.galleryTitle}>
          <span className="wordmark">{strings.brand}</span>
          <span className="mobile-brand-caption">{strings.gallery.toLowerCase()}</span>
        </button>

        <div className="site-nav">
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
        </div>
      </div>
    </header>
  );
};
