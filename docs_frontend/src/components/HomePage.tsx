import { FlipWords } from './ui/flip-words';
import ColourfulText from './ui/colourful-text';
import { PointerHighlight } from './ui/pointer-highlight';
import { CodeBlock } from './ui/code-block';
import { CloudShader } from './ui/cloud-shader';
import { useTheme } from '../lib/theme-context';

const quickStart = `from fastapi import FastAPI
from fastapi_module import setup_module

app = FastAPI(title="Mi API Modular", version="1.0.0")

# Registra /auth, /user, /admin y /docs automáticamente
setup_module(app)`;

const words = ['modular', 'rápida', 'segura', 'completa'];

interface RouterCard {
  name: string;
  route: string;
  description: string;
  dot: string;
  hover: string;
  routeText: string;
  bar: string;
}

const routers: RouterCard[] = [
  {
    name: 'Autenticación',
    route: '/auth',
    description:
      'Registro, inicio de sesión y sesiones protegidas con tokens JWT.',
    dot: 'bg-secondary',
    hover: 'hover:border-secondary',
    routeText: 'text-secondary',
    bar: 'from-secondary/80 to-secondary/0',
  },
  {
    name: 'Gestión de Usuarios',
    route: '/user',
    description: 'Perfiles, datos de cuenta y cambio de contraseña.',
    dot: 'bg-tertiary',
    hover: 'hover:border-tertiary',
    routeText: 'text-tertiary',
    bar: 'from-tertiary/80 to-tertiary/0',
  },
  {
    name: 'Administración',
    route: '/admin',
    description: 'Panel de administración y consulta de logs del sistema.',
    dot: 'bg-accent',
    hover: 'hover:border-accent',
    routeText: 'text-accent',
    bar: 'from-accent/80 to-accent/0',
  },
  {
    name: 'Documentación Viva',
    route: '/docs',
    description: 'Esta misma documentación, servida como sitio estático.',
    dot: 'bg-fastapi',
    hover: 'hover:border-fastapi',
    routeText: 'text-fastapi',
    bar: 'from-fastapi/80 to-fastapi/0',
  },
];

export function HomePage() {
  const theme = useTheme();

  return (
    <div className="space-y-12">
      <section className="relative -mx-6 overflow-hidden rounded-b-2xl border-b border-border px-6 py-10">
        {theme === 'light' && (
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <CloudShader
              className="h-full min-h-0 opacity-80"
              speed={0.6}
              count={6}
              cloudColor="#ffffff"
              skyTopColor="#bcd8ef"
              skyBottomColor="#eef3e4"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-bg/10 via-bg/40 to-bg" />
          </div>
        )}

        <div className="relative z-10">
          <PointerHighlight
            containerClassName="mb-5"
            rectangleClassName="rounded-md border-secondary/60"
            pointerClassName="text-secondary"
          >
            <span className="inline-flex items-center rounded-md bg-card/90 px-3 py-1.5 text-xs font-medium text-text">
              Una línea · cuatro routers incluidos
            </span>
          </PointerHighlight>

          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-text sm:text-5xl">
            Construye APIs{' '}
            <FlipWords words={words} className="font-bold" />
            <br />
            con <span className="text-fastapi">fastapi</span><span className="text-accent">-module</span>
          </h1>

          <p className="mt-5 max-w-2xl text-lg font-semibold">
            <ColourfulText text="Arquitectura modular para tus APIs" />
          </p>

          <p className="mt-2 max-w-2xl text-base leading-relaxed text-text-muted">
            Autenticación, usuarios, administración y documentación listos con
            una sola línea de código — sin repetir el mismo boilerplate.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="#/getting-started"
              className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent shadow-[0_0_24px_-8px_var(--accent)] transition-colors hover:bg-accent-hover"
            >
              Comenzar
            </a>
            <a
              href="#/installation"
              className="rounded-md border border-border bg-card/80 px-5 py-2.5 text-sm font-medium text-text transition-colors hover:border-tertiary hover:text-tertiary"
            >
              Instalar
            </a>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-text">
          Inicialización en una línea
        </h2>
        <p className="mb-3 text-sm text-text-muted">
          Integra todos los routers base en tu aplicación existente.
        </p>
        <CodeBlock
          language="python"
          filename="main.py"
          code={quickStart}
          highlightLines={[7]}
        />
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold text-text">
          Routers incluidos por defecto
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {routers.map((router) => (
            <a
              key={router.route}
              href="#/"
              className={`group relative overflow-hidden rounded-md border border-border bg-card p-4 transition-colors ${router.hover}`}
            >
              <span
                className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${router.bar}`}
              />
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-text">
                  <span className={`h-2 w-2 rounded-full ${router.dot}`} />
                  {router.name}
                </h3>
                <code
                  className={`rounded-sm border border-border bg-bg px-1.5 py-0.5 font-mono text-[11px] ${router.routeText}`}
                >
                  {router.route}
                </code>
              </div>
              <p className="text-sm leading-relaxed text-text-muted">
                {router.description}
              </p>
            </a>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { value: '4', label: 'routers listos', tone: 'text-secondary' },
          { value: '1', label: 'línea de setup', tone: 'text-tertiary' },
          { value: '0', label: 'boilerplate', tone: 'text-accent' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-md border border-border bg-card p-4 text-center"
          >
            <p className={`text-3xl font-bold ${stat.tone}`}>{stat.value}</p>
            <p className="mt-1 text-xs text-text-muted">{stat.label}</p>
          </div>
        ))}
      </section>

      <footer className="border-t border-border pt-4 text-xs text-text-muted">
        Construido sobre{' '}
        <span className="font-medium text-fastapi">FastAPI</span> · Licencia MIT
      </footer>
    </div>
  );
}
