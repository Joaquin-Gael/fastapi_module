import { NavLink } from 'react-router';
import {
  IconLayoutDashboard,
  IconLogout,
  IconSettings,
  IconTerminal2,
  IconUsers,
} from '@tabler/icons-react';
import { cn } from '../../lib/utils';
import { initials } from '../../lib/format';
import { useAuth } from '../../auth/AuthProvider';
import { Logo } from './Logo';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

const navItems: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: <IconLayoutDashboard size={18} />, end: true },
  { to: '/users', label: 'Usuarios', icon: <IconUsers size={18} /> },
  { to: '/logs', label: 'Logs', icon: <IconTerminal2 size={18} /> },
  { to: '/settings', label: 'Ajustes', icon: <IconSettings size={18} /> },
];

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();

  return (
    <div className="flex h-full flex-col bg-sidebar text-text">
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <a href="#/" onClick={onNavigate} className="rounded-md">
          <Logo />
        </a>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Navegación principal">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md border-l-2 px-3 py-2 text-sm transition-colors',
                isActive
                  ? 'border-accent bg-card font-semibold text-accent'
                  : 'border-transparent text-text-muted hover:bg-card hover:text-text',
              )
            }
          >
            {item.icon}
            {item.label}
          </NavLink>
        ))}

        <div className="pt-3">
          <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Recursos
          </p>
          <a
            href="/swagger"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-text-muted transition-colors hover:bg-card hover:text-text"
          >
            <span className="font-mono text-[13px] text-fastapi">{'{ }'}</span>
            API (Swagger)
            <span aria-hidden="true" className="ml-auto text-[10px]">↗</span>
          </a>
        </div>
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-md px-1 py-1">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-xs font-bold text-accent">
            {initials(user?.name)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-text">{user?.name ?? 'Administrador'}</p>
            <p className="truncate text-[10px] text-text-muted">{user?.email ?? ''}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-text-muted transition-colors hover:bg-secondary/10 hover:text-secondary"
        >
          <IconLogout size={18} />
          Cerrar sesión
        </button>
      </div>
    </div>
  );
}
