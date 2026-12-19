import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { IconLock, IconMail, IconShieldLock } from '@tabler/icons-react';
import { useAuth } from '../auth/AuthProvider';
import { ApiError, API_BASE } from '../lib/api';
import { Alert } from '../components/ui/Alert';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Logo } from '../components/layout/Logo';
import { ThemeSwitcher } from '../components/layout/ThemeSwitcher';

export function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === 'authenticated') {
    return <Navigate to={from || '/'} replace />;
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate(from || '/', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : err instanceof Error
            ? err.message
            : 'No se pudo iniciar sesión.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-bg px-4 py-10">
      <div className="absolute right-4 top-4">
        <ThemeSwitcher />
      </div>

      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo className="justify-center" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-text">Iniciar sesión</h1>
            <p className="mt-1 text-xs text-text-muted">
              Accede al panel de administración de fastapi-module.
            </p>
          </div>
        </div>

        <Card className="p-5">
          <form className="space-y-4" onSubmit={onSubmit}>
            {error ? <Alert tone="error">{error}</Alert> : null}

            <Input
              label="Email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="admin@example.com"
              leading={<IconMail size={16} />}
            />

            <Input
              label="Contraseña"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              leading={<IconLock size={16} />}
            />

            <Button type="submit" className="w-full" loading={loading} icon={<IconShieldLock size={16} />}>
              Entrar al panel
            </Button>
          </form>
        </Card>

        <p className="mt-4 text-center text-[11px] leading-relaxed text-text-muted">
          Requiere una cuenta con permisos de administrador.
          {import.meta.env.DEV ? (
            <>
              {' '}
              API: <code className="font-mono text-accent">{API_BASE || 'mismo origen (proxy)'}</code>
            </>
          ) : null}
        </p>
      </div>
    </div>
  );
}
