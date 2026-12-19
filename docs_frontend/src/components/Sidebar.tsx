import { useLocation } from 'react-router';

interface SidebarItem {
  label: string;
  href: string;
  match: string;
}

interface SidebarGroup {
  title: string;
  items: SidebarItem[];
}

const groups: SidebarGroup[] = [
  {
    title: 'Primeros pasos',
    items: [
      { label: 'Overview', href: '#/', match: '/' },
      { label: 'Instalación', href: '#/installation', match: '/installation' },
      {
        label: 'Primeros pasos',
        href: '#/getting-started',
        match: '/getting-started',
      },
    ],
  },
  {
    title: 'Guías',
    items: [
      { label: 'Arquitectura', href: '#/architecture', match: '/architecture' },
      { label: 'Contribuir', href: '#/contributing', match: '/contributing' },
    ],
  },
  {
    title: 'Recursos',
    items: [
      { label: 'Changelog', href: '#/changelog', match: '/changelog' },
      { label: 'Preguntas frecuentes', href: '#/faq', match: '/faq' },
    ],
  },
];

export function Sidebar() {
  const { pathname } = useLocation();

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
        Documentación
      </p>

      <nav className="space-y-6">
        {groups.map((group) => (
          <section key={group.title} className="space-y-1">
            <h3 className="px-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              {group.title}
            </h3>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.match;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2 rounded-sm border-l-2 px-3 py-2 text-sm transition-colors ${
                      active
                        ? 'border-accent bg-card text-accent'
                        : 'border-transparent text-text-muted hover:bg-card hover:text-text'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>
          </section>
        ))}

        <section className="space-y-1 border-t border-border pt-4">
          <h3 className="px-2 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
            Herramientas API
          </h3>
          <a
            href="#/playground"
            aria-current={pathname === '/playground' ? 'page' : undefined}
            className={`flex items-center gap-2 rounded-sm border-l-2 px-3 py-2 text-sm transition-colors ${
              pathname === '/playground'
                ? 'border-accent bg-card text-accent'
                : 'border-transparent text-text-muted hover:bg-card hover:text-text'
            }`}
          >
            API Playground
            <span className="ml-auto rounded-full bg-secondary/15 px-1.5 text-[9px] font-bold uppercase text-secondary">
              new
            </span>
          </a>
          <a
            href="/swagger"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-sm border-l-2 border-transparent px-3 py-2 text-sm text-text-muted hover:bg-card hover:text-text transition-colors"
          >
            Swagger UI
            <span aria-hidden="true" className="text-[10px]">↗</span>
          </a>
        </section>
      </nav>

      <div className="mt-auto rounded-sm border border-border bg-card p-4">
        <h4 className="mb-1 text-sm font-semibold text-text">
          ¿Necesitas ayuda?
        </h4>
        <p className="mb-3 text-xs text-text-muted">
          Abre un issue en GitHub o consulta las preguntas frecuentes.
        </p>
        <a
          href="#/faq"
          className="text-xs text-accent underline underline-offset-2 hover:text-accent-hover"
        >
          Ir a FAQ
        </a>
      </div>
    </div>
  );
}
