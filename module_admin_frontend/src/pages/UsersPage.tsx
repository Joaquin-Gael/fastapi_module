import { useEffect, useMemo, useState } from 'react';
import {
  IconChevronLeft,
  IconChevronRight,
  IconPencil,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconUserCheck,
  IconUserOff,
  IconUsers,
} from '@tabler/icons-react';
import { api, ApiError } from '../lib/api';
import { useAsync } from '../lib/useAsync';
import { initials } from '../lib/format';
import { useAuth } from '../auth/AuthProvider';
import { Alert } from '../components/ui/Alert';
import { Badge, StatusDot } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Dialog } from '../components/ui/Dialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Input, Select } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { Toggle } from '../components/ui/Toggle';
import type { User } from '../types/api';

type ActiveFilter = 'all' | 'active' | 'inactive';

const pageSizes = [10, 25, 50, 100];

export function UsersPage() {
  const { user: me } = useAuth();
  const [limit, setLimit] = useState(25);
  const [offset, setOffset] = useState(0);
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>('all');
  const [search, setSearch] = useState('');

  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, loading, error, reload } = useAsync(
    () =>
      api.listUsers({
        limit,
        offset,
        active: activeFilter === 'all' ? undefined : activeFilter === 'active',
      }),
    [limit, offset, activeFilter],
  );

  const users = data ?? [];
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (user) =>
        user.name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term),
    );
  }, [users, search]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const changeFilter = (value: ActiveFilter) => {
    setActiveFilter(value);
    setOffset(0);
  };

  const changeLimit = (value: number) => {
    setLimit(value);
    setOffset(0);
  };

  const toggleActive = async (user: User) => {
    setBusyId(user.id);
    setActionError(null);
    try {
      await api.updateUser(user.id, { active: !user.active });
      setNotice(user.active ? `Usuario ${user.name} desactivado.` : `Usuario ${user.name} activado.`);
      reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.detail : String(err));
    } finally {
      setBusyId(null);
    }
  };

  const openDelete = (user: User) => {
    setDeleteError(null);
    setDeleting(user);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    setDeleteError(null);
    try {
      await api.deleteUser(deleting.id);
      setNotice(`Usuario ${deleting.name} desactivado (soft delete).`);
      setDeleting(null);
      reload();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.detail : String(err));
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Usuarios"
        description="Lista, edita y desactiva las cuentas registradas."
        actions={
          <Button variant="outline" size="sm" onClick={reload} loading={loading} icon={<IconRefresh size={14} />}>
            Refrescar
          </Button>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-border p-3 lg:flex-row lg:items-end">
          <div className="flex-1">
            <Input
              label="Buscar (en esta página)"
              name="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="nombre o email…"
              leading={<IconSearch size={16} />}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:w-auto">
            <Select
              label="Estado"
              name="active"
              value={activeFilter}
              onChange={(event) => changeFilter(event.target.value as ActiveFilter)}
            >
              <option value="all">Todos</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </Select>
            <Select
              label="Por página"
              name="limit"
              value={limit}
              onChange={(event) => changeLimit(Number(event.target.value))}
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {notice ? (
          <div className="px-3 pt-3">
            <Alert tone="success">{notice}</Alert>
          </div>
        ) : null}
        {actionError ? (
          <div className="px-3 pt-3">
            <Alert tone="error">{actionError}</Alert>
          </div>
        ) : null}
        {error ? (
          <div className="px-3 pt-3">
            <Alert tone="error" title="Error al cargar usuarios">{error}</Alert>
          </div>
        ) : null}

        {loading && users.length === 0 ? (
          <div className="flex items-center gap-2 p-6 text-sm text-text-muted">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
            Cargando usuarios…
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<IconUsers size={18} />}
            title={search ? 'Sin coincidencias' : 'No hay usuarios'}
            description={
              search
                ? 'Prueba con otro término de búsqueda.'
                : 'Ajusta los filtros o registra nuevas cuentas.'
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wider text-text-muted">
                  <th className="px-4 py-2 font-semibold">Usuario</th>
                  <th className="px-4 py-2 font-semibold">Email</th>
                  <th className="px-4 py-2 font-semibold">Estado</th>
                  <th className="px-4 py-2 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const isMe = me?.id === user.id;
                  const busy = busyId === user.id;
                  return (
                    <tr key={user.id} className="border-b border-border last:border-0 hover:bg-card-hover/60">
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-card-hover text-[11px] font-bold text-text-muted">
                            {initials(user.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-text">
                              {user.name}
                              {isMe ? <span className="ml-1.5 text-[10px] text-accent">(tú)</span> : null}
                            </p>
                            <p className="truncate font-mono text-[10px] text-text-muted">{user.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-text-muted">{user.email}</td>
                      <td className="px-4 py-2.5">
                        <StatusDot active={user.active} />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setEditing(user)}
                            title="Editar"
                            aria-label={`Editar ${user.name}`}
                            className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-card hover:text-accent"
                          >
                            <IconPencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleActive(user)}
                            disabled={busy}
                            title={user.active ? 'Desactivar' : 'Activar'}
                            aria-label={user.active ? `Desactivar ${user.name}` : `Activar ${user.name}`}
                            className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-card hover:text-tertiary disabled:opacity-50"
                          >
                            {user.active ? <IconUserOff size={16} /> : <IconUserCheck size={16} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDelete(user)}
                            title="Desactivar (soft delete)"
                            aria-label={`Desactivar ${user.name}`}
                            className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-secondary/10 hover:text-secondary"
                          >
                            <IconTrash size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2.5">
          <p className="text-xs text-text-muted">
            {users.length === 0
              ? 'Sin resultados'
              : `Mostrando ${offset + 1}–${offset + users.length}${
                  users.length === limit ? ' (puede haber más)' : ''
                }`}
            {search ? ` · ${filtered.length} filtrados` : ''}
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
              disabled={users.length < limit || loading}
              onClick={() => setOffset((value) => value + limit)}
            >
              Siguiente
              <IconChevronRight size={14} />
            </Button>
          </div>
        </div>
      </Card>

      {editing ? (
        <EditUserDialog
          key={editing.id}
          user={editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            setNotice(message);
            reload();
          }}
        />
      ) : null}

      <Dialog
        open={Boolean(deleting)}
        onClose={() => {
          if (!deleteLoading) setDeleting(null);
        }}
        title="Desactivar usuario"
        description="La cuenta quedará inactiva (soft delete). Podrás reactivarla luego."
        size="sm"
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setDeleting(null)} disabled={deleteLoading}>
              Cancelar
            </Button>
            <Button variant="danger" size="sm" onClick={confirmDelete} loading={deleteLoading}>
              Desactivar
            </Button>
          </>
        }
      >
        <p className="text-sm text-text">
          ¿Desactivar a <span className="font-semibold">{deleting?.name}</span> ({deleting?.email})?
        </p>
        {deleteError ? (
          <Alert tone="error" className="mt-3">
            {deleteError}
          </Alert>
        ) : null}
      </Dialog>

      <div className="flex flex-wrap gap-2 text-[11px] text-text-muted">
        <Badge tone="outline">GET /admin/users</Badge>
        <Badge tone="outline">PATCH /admin/users/{'{id}'}</Badge>
        <Badge tone="outline">DELETE /admin/users/{'{id}'} → soft delete</Badge>
      </div>
    </div>
  );
}

function EditUserDialog({
  user,
  onClose,
  onSaved,
}: {
  user: User;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState(user.name);
  const [active, setActive] = useState(user.active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    const payload: { name?: string; active?: boolean } = {};
    if (name.trim() && name.trim() !== user.name) payload.name = name.trim();
    if (active !== user.active) payload.active = active;

    if (Object.keys(payload).length === 0) {
      setSaving(false);
      onClose();
      return;
    }

    try {
      await api.updateUser(user.id, payload);
      onSaved(`Usuario ${name.trim() || user.name} actualizado.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={saving ? () => undefined : onClose}
      title="Editar usuario"
      description={user.email}
      size="sm"
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button size="sm" onClick={save} loading={saving}>
            Guardar cambios
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <Input label="Nombre" name="name" value={name} onChange={(event) => setName(event.target.value)} />
        <Toggle
          id="user-active"
          checked={active}
          onChange={setActive}
          label="Cuenta activa"
          hint="Los usuarios inactivos no pueden iniciar sesión."
        />
      </div>
    </Dialog>
  );
}
