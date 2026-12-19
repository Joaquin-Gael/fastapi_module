import { IconMenu2 } from '@tabler/icons-react';
import { useTheme } from '../../theme/ThemeProvider';
import { ThemeSwitcher } from './ThemeSwitcher';

const sectionTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/users': 'Usuarios',
  '/logs': 'Logs del sistema',
  '/settings': 'Ajustes',
};

export function Topbar({ pathname, onOpenMenu }: { pathname: string; onOpenMenu: () => void }) {
  const { themeDef } = useTheme();
  const title = sectionTitles[pathname] ?? 'Admin';

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/70 bg-sidebar/80 px-4 backdrop-blur-xl sm:px-6">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Abrir menú"
        className="rounded-md p-2 text-text-muted transition-colors hover:bg-card hover:text-text md:hidden"
      >
        <IconMenu2 size={20} />
      </button>

      <div className="flex min-w-0 items-center gap-2">
        <h2 className="truncate text-sm font-semibold text-text">{title}</h2>
        <span className="hidden rounded-full border border-border bg-card px-2 py-0.5 text-[10px] font-semibold text-text-muted sm:inline">
          {themeDef.label}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <ThemeSwitcher />
      </div>
    </header>
  );
}
