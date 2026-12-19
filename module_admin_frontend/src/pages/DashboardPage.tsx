import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import {
  IconArrowRight,
  IconBox,
  IconRefresh,
  IconServer,
  IconTerminal2,
  IconUserCheck,
  IconUserOff,
  IconUsers,
} from '@tabler/icons-react';
import { api, API_BASE } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { humanize } from '../lib/format';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';

export function DashboardPage() {
  const users = useAsync(() => api.listUsers({ limit: 200 }), []);
  const models = useAsync(() => api.models(false), []);
  const health = useAsync(() => api.health(), []);
  const [refreshing, setRefreshing] = useState(false);

  const userList = users.data ?? [];
  const activeUsers = userList.filter((user) => user.active).length;
  const inactiveUsers = userList.length - activeUsers;
  const modelList = models.data ?? [];

  const groupedModels = useMemo(() => {
    const groups = new Map<string, typeof modelList>();
    for (const model of modelList) {
      const tag = model.tag || 'Otros';
      const bucket = groups.get(tag) ?? [];
      bucket.push(model);
      groups.set(tag, bucket);
    }
    return Array.from(groups.entries());
  }, [modelList]);

  const refreshRegistry = async () => {
    setRefreshing(true);
    try {
      await api.models(true);
      models.reload();
    } finally {
      setRefreshing(false);
    }
  };

  const backendOnline = Boolean(health.data) && !health.error;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        description="Resumen del estado del backend, usuarios y modelos registrados en el admin."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Usuarios"
          value={users.loading ? '…' : userList.length}
          hint={userList.length >= 200 ? 'Mostrando hasta 200' : 'Total visibles'}
          icon={<IconUsers size={16} />}
          tone="accent"
        />
        <StatCard
          label="Activos"
          value={users.loading ? '…' : activeUsers}
          hint="Con acceso habilitado"
          icon={<IconUserCheck size={16} />}
          tone="fastapi"
        />
        <StatCard
          label="Inactivos"
          value={users.loading ? '…' : inactiveUsers}
          hint="Deshabilitados"
          icon={<IconUserOff size={16} />}
          tone="secondary"
        />
        <StatCard
          label="Modelos"
          value={models.loading ? '…' : modelList.length}
          hint="En el registry"
          icon={<IconBox size={16} />}
          tone="tertiary"
        />
      </div>

      {users.error ? <Alert tone="error" title="No se pudieron cargar los usuarios">{users.error}</Alert> : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader
            title="Modelos registrados"
            description="Registry expuesto por el admin (Redis o data/register.json)."
            actions={
              <Button
                variant="outline"
                size="sm"
                onClick={refreshRegistry}
                loading={refreshing}
                icon={<IconRefresh size={14} />}
              >
                Recargar
              </Button>
            }
          />
          {models.loading ? (
            <CardBody className="text-sm text-text-muted">Cargando registry…</CardBody>
          ) : models.error ? (
            <CardBody>
              <Alert tone="error">{models.error}</Alert>
            </CardBody>
          ) : modelList.length === 0 ? (
            <EmptyState
              icon={<IconBox size={18} />}
              title="Sin modelos registrados"
              description="El registry está vacío o no se pudo leer."
            />
          ) : (
            <div className="divide-y divide-border">
              {groupedModels.map(([tag, items]) => (
                <div key={tag} className="p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Badge tone="fastapi">{tag}</Badge>
                    <span className="text-[11px] text-text-muted">{items.length} modelo(s)</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((model) => (
                      <div
                        key={model.table_name}
                        className="flex items-center justify-between gap-2 rounded-md border border-border bg-bg px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-text">{humanize(model.name)}</p>
                          <p className="truncate font-mono text-[10px] text-text-muted">{model.table_name}</p>
                        </div>
                        <span className="shrink-0 text-[10px] text-text-muted">
                          {model.fields?.length ?? 0} campos
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Backend" description="Conexión con la API" />
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-muted">Estado</span>
                <Badge tone={backendOnline ? 'accent' : health.loading ? 'muted' : 'secondary'}>
                  {health.loading ? 'Comprobando…' : backendOnline ? 'En línea' : 'Sin conexión'}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-text-muted">Endpoint</span>
                <code className="truncate font-mono text-[11px] text-accent">{API_BASE || 'mismo origen'}</code>
              </div>
              <div className="flex items-center gap-2 text-xs text-text-muted">
                <IconServer size={14} />
                {health.data?.status ? humanize(health.data.status) : health.error ? 'No disponible' : '—'}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Accesos rápidos" />
            <CardBody className="space-y-2">
              <Link
                to="/users"
                className="flex items-center gap-2 rounded-md border border-border bg-bg px-3 py-2 text-sm text-text transition-colors hover:border-accent hover:text-accent"
              >
                <IconUsers size={16} />
                Gestionar usuarios
                <IconArrowRight size={14} className="ml-auto" />
              </Link>
              <Link
                to="/logs"
                className="flex items-center gap-2 rounded-md border border-border bg-bg px-3 py-2 text-sm text-text transition-colors hover:border-accent hover:text-accent"
              >
                <IconTerminal2 size={16} />
                Ver logs
                <IconArrowRight size={14} className="ml-auto" />
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
