import { Link } from 'react-router';
import { IconArrowLeft, IconError404 } from '@tabler/icons-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <IconError404 size={44} className="text-text-muted" />
      <h1 className="text-xl font-bold text-text">Página no encontrada</h1>
      <p className="max-w-sm text-sm text-text-muted">
        La ruta que buscas no existe dentro del panel de administración.
      </p>
      <Link to="/">
        <Button variant="outline" size="sm" icon={<IconArrowLeft size={15} />}>
          Volver al dashboard
        </Button>
      </Link>
    </div>
  );
}
