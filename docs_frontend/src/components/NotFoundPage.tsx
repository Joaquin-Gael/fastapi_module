export function NotFoundPage() {
  return (
    <div className="rounded-sm border border-border bg-card p-8 text-center">
      <p className="font-mono text-sm text-accent">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-text">
        Página no encontrada
      </h1>
      <p className="mt-2 text-sm text-text-muted">
        La página que buscas no existe o fue movida.
      </p>
      <a
        href="#/"
        className="mt-5 inline-block rounded-sm bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
      >
        Volver al inicio
      </a>
    </div>
  );
}
