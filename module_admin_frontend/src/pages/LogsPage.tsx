import { useEffect, useState } from 'react';
import {
  IconChevronLeft,
  IconChevronRight,
  IconRefresh,
  IconSearch,
  IconTerminal2,
} from '@tabler/icons-react';
import { api } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { formatDate, humanize, timeAgo } from '../lib/format';
import { Alert } from '../components/ui/Alert';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import type { LogEntry } from '../types/api';

const pageSizes = [25, 50, 100, 200];

function levelTone(level: string): BadgeTone {
  switch (level) {
    case 'critical':
      return 'secondary';
    case 'high':
      return 'tertiary';
    case 'medium':
      return 'accent';
    default:
      return 'muted';
  }
}

function statusTone(status: string): BadgeTone {
  switch (status) {
    case 'success':
      return 'accent';
    case 'failure':
      return 'secondary';
    case 'pending':
      return 'tertiary';
    default:
      return 'muted';
  }
}

function typeTone(type: string): BadgeTone {
  switch (type) {
    case 'info':
      return 'fastapi';
    case 'error':
      return 'secondary';
    case 'warning':
      return 'tertiary';
    default:
      return 'muted';
  }
}

function actionTone(action: string): BadgeTone {
  switch (action) {
    case 'create':
      return 'accent';
    case 'update':
      return 'tertiary';
    case 'delete':
      return 'secondary';
    case 'read':
      return 'fastapi';
    default:
      return 'muted';
  }
}

export function LogsPage() {
  const [wordKey, setWordKey] = useState('');
  const [appliedWord, setAppliedWord] = useState('');
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);

  const { data, loading, error, reload } = useAsync(
    () => api.logs({ offset, limit, wordKey: appliedWord }),
    [offset, limit, appliedWord],
  );

  const logs = data ?? [];

  useEffect(() => {
    // al cambiar el tamaño de página, vuelve al inicio
    setOffset(0);
  }, [limit]);

  const applySearch = (event: React.FormEvent) => {
    event.preventDefault();
    setAppliedWord(wordKey.trim());
    setOffset(0);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Logs del sistema"
        description="Eventos registrados por el backend. Filtrá por palabra clave y paginá los resultados."
        actions={
          <Button variant="outline" size="sm" onClick={reload} loading={loading} icon={<IconRefresh size={14} />}>
            Refrescar
          </Button>
        }
      />

      <Card>
        <form className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:items-end" onSubmit={applySearch}>
          <div className="flex-1">
            <Input
              label="Palabra clave"
              name="word_key"
              value={wordKey}
              onChange={(event) => setWordKey(event.target.value)}
              placeholder="buscar en los logs…"
              leading={<IconSearch size={16} />}
            />
          </div>
          <div className="w-full sm:w-32">
            <Select
              label="Por página"
              name="limit"
              value={limit}
              onChange={(event) => setLimit(Number(event.target.value))}
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" size="md" icon={<IconSearch size={15} />}>
            Buscar
          </Button>
        </form>

        {error ? (
          <div className="px-3 pt-3">
            <Alert tone="error" title="No se pudieron cargar los logs">{error}</Alert>
          </div>
        ) : null}

        {loading && logs.length === 0 ? (
          <div className="flex items-center gap-2 p-6 text-sm text-text-muted">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
            Cargando logs…
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={<IconTerminal2 size={18} />}
            title="No hay logs"
            description={appliedWord ? `Sin resultados para “${appliedWord}”.` : 'El backend no devolvió registros.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-text-muted">
                  <th className="px-4 py-2 font-semibold">Fecha</th>
                  <th className="px-4 py-2 font-semibold">Nivel</th>
                  <th className="px-4 py-2 font-semibold">Estado</th>
                  <th className="px-4 py-2 font-semibold">Tipo</th>
                  <th className="px-4 py-2 font-semibold">Acción</th>
                  <th className="px-4 py-2 font-semibold">Mensaje</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log: LogEntry) => (
                  <tr key={log.id} className="border-b border-border last:border-0 hover:bg-card-hover/60">
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <p className="text-xs text-text">{formatDate(log.createdAt)}</p>
                      <p className="text-[10px] text-text-muted">{timeAgo(log.createdAt)}</p>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={levelTone(log.level)}>{humanize(log.level)}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={statusTone(log.status)}>{humanize(log.status)}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={typeTone(log.type)}>{humanize(log.type)}</Badge>
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={actionTone(log.action)}>{humanize(log.action)}</Badge>
                    </td>
                    <td className="max-w-md px-4 py-2.5">
                      <p className="truncate font-mono text-xs text-text" title={log.finalMessage || log.message}>
                        {log.finalMessage || log.message || '—'}
                      </p>
                      <p className="truncate font-mono text-[10px] text-text-muted" title={log.id}>
                        {log.id}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2.5">
          <p className="text-xs text-text-muted">
            {logs.length === 0
              ? 'Sin resultados'
              : `Mostrando ${offset + 1}–${offset + logs.length}${
                  logs.length === limit ? ' (puede haber más)' : ''
                }`}
          </p>
          <div className="flex items-center gap-1">
            <Button
              variant="secondary"
              size="sm"
              disabled={offset === 0 || loading}
              onClick={() => setOffset((value) => Math.max(0, value - limit))}
              icon={<IconChevronLeft size={14} />}
            >
              Anterior
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={logs.length < limit || loading}
              onClick={() => setOffset((value) => value + limit)}
            >
              Siguiente
              <IconChevronRight size={14} />
            </Button>
          </div>
        </div>
      </Card>

      <div className="flex flex-wrap gap-2 text-[11px] text-text-muted">
        <Badge tone="outline">POST /admin/logs</Badge>
        <Badge tone="outline">form-urlencoded: offset, limit, word_key</Badge>
      </div>
    </div>
  );
}
