import { IconCheck, IconLogout, IconPalette, IconRefresh, IconSettings } from '@tabler/icons-react';
import { useAuth } from '../auth/AuthProvider';
import { useTheme } from '../theme/ThemeProvider';
import { cn } from '../lib/utils';
import { initials } from '../lib/format';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';

export function SettingsPage() {
  const { themes, theme, setTheme, themeDef, accent, setAccent } = useTheme();
  const { user, logout } = useAuth();

  const accentValue = accent ?? themeDef.swatches[2];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ajustes"
        description="Personaliza la apariencia y revisa los datos de tu cuenta. Las preferencias se guardan en este navegador."
      />

      <Card>
        <CardHeader
          title="Tema de la interfaz"
          description="Elige entre los temas incluidos. Se aplican al instante y se recuerdan."
          actions={<IconPalette size={18} className="text-text-muted" />}
        />
        <CardBody>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {themes.map((def) => {
              const selected = def.id === theme;
              return (
                <button
                  key={def.id}
                  type="button"
                  onClick={() => setTheme(def.id)}
                  aria-pressed={selected}
                  className={cn(
                    'group rounded-lg border p-3 text-left transition-colors',
                    selected
                      ? 'border-accent bg-accent/5'
                      : 'border-border bg-bg hover:border-accent/60 hover:bg-card-hover',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="flex overflow-hidden rounded border border-black/20">
                      {def.swatches.map((color) => (
                        <span key={color} className="h-6 w-5" style={{ backgroundColor: color }} />
                      ))}
                    </span>
                    {selected ? <IconCheck size={16} className="text-accent" /> : null}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-text">{def.label}</p>
                  <p className="text-[11px] text-text-muted">{def.description}</p>
                </button>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Color de acento"
          description="Sobrescribe el acento del tema actual. Es opcional; el resto de colores sigue al tema."
          actions={<IconSettings size={18} className="text-text-muted" />}
        />
        <CardBody>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3">
              <input
                type="color"
                aria-label="Color de acento"
                value={accentValue}
                onChange={(event) => setAccent(event.target.value)}
                className="h-10 w-14 cursor-pointer rounded-md border border-border bg-bg p-1"
              />
              <div>
                <p className="text-sm font-medium text-text">
                  {accent ? 'Acento personalizado' : 'Acento del tema'}
                </p>
                <p className="font-mono text-[11px] text-text-muted">{accentValue}</p>
              </div>
            </div>
            {accent ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAccent(null)}
                icon={<IconRefresh size={14} />}
              >
                Restablecer al tema
              </Button>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {['#d6e681', '#5eead4', '#86efac', '#f18f01', '#ed254e', '#8b5cf6', '#38bdf8'].map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setAccent(color)}
                aria-label={`Usar ${color}`}
                className="h-6 w-6 rounded-full border border-black/20 ring-offset-2 ring-offset-card hover:ring-2 hover:ring-accent"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Cuenta" description="Sesión actual" />
          <CardBody className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-accent/30 bg-accent/10 text-sm font-bold text-accent">
                {initials(user?.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-text">{user?.name ?? '—'}</p>
                <p className="truncate text-xs text-text-muted">{user?.email ?? '—'}</p>
              </div>
            </div>

            {user?.scopes?.length ? (
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">Scopes</p>
                <div className="flex flex-wrap gap-1">
                  {user.scopes.map((scope) => (
                    <Badge key={scope} tone="fastapi">
                      {scope}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            {user?.groups?.length ? (
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">Grupos</p>
                <div className="flex flex-wrap gap-1">
                  {user.groups.map((group) => (
                    <Badge key={group} tone="muted">
                      {group}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}

            <Button variant="danger" size="sm" onClick={logout} icon={<IconLogout size={15} />}>
              Cerrar sesión
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Extender los temas" description="Cómo añadir o ajustar temas" />
          <CardBody className="space-y-3 text-sm text-text-muted">
            <p>
              Cada tema es un bloque <code className="font-mono text-accent">[data-theme="…"]</code> en{' '}
              <code className="font-mono text-accent">src/styles/theme.css</code> que define las mismas variables.
            </p>
            <p>
              Para crear uno nuevo: copia un bloque, cambia los colores y registra su metadato en{' '}
              <code className="font-mono text-accent">src/theme/themes.ts</code>. El selector y los ajustes se
              actualizan solos.
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs">
              <li>Variables: bg, sidebar, card, border, text, accent, secondary, tertiary…</li>
              <li>El acento personalizado se guarda por navegador (<code className="font-mono">localStorage</code>).</li>
              <li>El tema elegido se restaura antes del primer pintado (sin parpadeo).</li>
            </ul>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Preferencias del navegador" description="Puedes limpiar todo desde aquí." />
        <CardBody>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAccent(null);
              setTheme('dark');
            }}
            icon={<IconRefresh size={14} />}
          >
            Restablecer apariencia (tema Carbón, sin acento)
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
