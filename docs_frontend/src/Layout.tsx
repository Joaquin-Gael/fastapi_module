import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { RightRail } from './components/RightRail';
import { ThemeContext, type Theme } from './lib/theme-context';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem('theme');
  if (saved === 'dark' || saved === 'light') return saved;
  // The approved design is dark-first.
  return 'dark';
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const { pathname } = useLocation();
  const wide = pathname === '/playground';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    root.classList.add(theme);
    root.style.colorScheme = theme;
    try {
      window.localStorage.setItem('theme', theme);
    } catch {
      /* localStorage may be unavailable */
    }
  }, [theme]);

  const toggleTheme = () =>
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={theme}>
      <div className="min-h-screen bg-bg text-text font-sans transition-colors duration-200">
        <Navbar theme={theme} onThemeToggle={toggleTheme} />

        <div className="flex">
          <aside className="hidden md:block fixed top-[72px] bottom-0 left-0 w-[260px] z-10 overflow-y-auto border-r border-border bg-sidebar">
            <Sidebar />
          </aside>

          <main className="flex-1 min-w-0 md:ml-[260px] md:mr-[240px]">
            <div className={`mx-auto px-6 py-8 ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>{children}</div>
          </main>

          <RightRail />
        </div>
      </div>
    </ThemeContext.Provider>
  );
}
