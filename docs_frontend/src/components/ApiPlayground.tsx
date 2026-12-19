import { useMemo, useRef, useState } from 'react';
import { CodeBlock } from './ui/code-block';
import { cn } from '../lib/utils';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';
type BodyMode = 'none' | 'json' | 'xml' | 'text' | 'form-urlencoded' | 'form-data';
type AuthType = 'none' | 'bearer' | 'basic';
type ReqTab = 'params' | 'headers' | 'auth' | 'body';
type ResTab = 'body' | 'headers' | 'raw';

interface KV {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

interface FormField extends KV {
  type: 'text' | 'file';
  file: File | null;
}

interface ResponseState {
  ok: boolean;
  status: number;
  statusText: string;
  timeMs: number;
  size: number;
  headers: [string, string][];
  body: string;
  contentType: string;
  url: string;
}

interface HistoryEntry {
  id: string;
  method: HttpMethod;
  url: string;
  status: number | null;
  timeMs: number | null;
  ts: number;
}

const methods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

let seq = 0;
function uid() {
  seq += 1;
  return `row-${seq}-${Math.random().toString(36).slice(2, 7)}`;
}

function blankKV(): KV {
  return { id: uid(), key: '', value: '', enabled: true };
}

function blankFormField(): FormField {
  return { id: uid(), key: '', value: '', enabled: true, type: 'text', file: null };
}

const METHOD_COLOR: Record<HttpMethod, string> = {
  GET: 'text-fastapi',
  POST: 'text-accent',
  PUT: 'text-tertiary',
  PATCH: 'text-tertiary',
  DELETE: 'text-secondary',
  HEAD: 'text-text-muted',
  OPTIONS: 'text-text-muted',
};

function statusTone(status: number) {
  if (status >= 200 && status < 300) return 'border-accent/50 bg-accent/10 text-accent';
  if (status >= 300 && status < 400) return 'border-tertiary/50 bg-tertiary/10 text-tertiary';
  return 'border-secondary/50 bg-secondary/10 text-secondary';
}

function languageFor(contentType: string) {
  if (contentType.includes('json')) return 'json';
  if (contentType.includes('xml')) return 'markup';
  if (contentType.includes('html')) return 'markup';
  if (contentType.includes('javascript')) return 'javascript';
  return 'text';
}

function readableBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const PRESETS: { label: string; method: HttpMethod; url: string; body?: string; bodyMode?: BodyMode }[] = [
  { label: 'OpenAPI', method: 'GET', url: '/openapi.json' },
  { label: 'Health', method: 'GET', url: '/health' },
  {
    label: 'Login',
    method: 'POST',
    url: '/auth/login',
    bodyMode: 'form-urlencoded',
  },
  {
    label: 'Registro',
    method: 'POST',
    url: '/auth/register',
    bodyMode: 'form-urlencoded',
  },
  { label: 'Auth /me', method: 'GET', url: '/auth/me' },
  { label: 'User /me', method: 'GET', url: '/user/me' },
  { label: 'Admin users', method: 'GET', url: '/admin/users' },
];

export function ApiPlayground() {
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState('/openapi.json');

  const [params, setParams] = useState<KV[]>([blankKV()]);
  const [headers, setHeaders] = useState<KV[]>([
    { id: uid(), key: 'Accept', value: 'application/json', enabled: true },
    blankKV(),
  ]);

  const [authType, setAuthType] = useState<AuthType>('none');
  const [bearer, setBearer] = useState('');
  const [basicUser, setBasicUser] = useState('');
  const [basicPass, setBasicPass] = useState('');

  const [bodyMode, setBodyMode] = useState<BodyMode>('none');
  const [bodyText, setBodyText] = useState('');
  const [urlencoded, setUrlencoded] = useState<KV[]>([blankKV()]);
  const [formData, setFormData] = useState<FormField[]>([blankFormField()]);

  const [reqTab, setReqTab] = useState<ReqTab>('params');
  const [resTab, setResTab] = useState<ResTab>('body');

  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ResponseState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const canSendBody = method !== 'GET' && method !== 'HEAD';

  const finalUrl = useMemo(() => {
    try {
      const target = new URL(url || '/', window.location.origin);
      for (const p of params) {
        if (p.enabled && p.key) target.searchParams.append(p.key, p.value);
      }
      return target.toString();
    } catch {
      return url;
    }
  }, [url, params]);

  const updateRow = <T extends KV>(setter: React.Dispatch<React.SetStateAction<T[]>>, id: string, patch: Partial<T>) => {
    setter((rows) => rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setMethod(preset.method);
    setUrl(preset.url);
    setBodyMode(preset.bodyMode ?? 'none');
    setBodyText(preset.body ?? '');
    setResponse(null);
    setError(null);
    if (preset.bodyMode === 'form-urlencoded') setReqTab('body');
  };

  const formatBody = () => {
    try {
      setBodyText(JSON.stringify(JSON.parse(bodyText), null, 2));
    } catch {
      /* invalid JSON, leave as-is */
    }
  };

  const abort = () => {
    abortRef.current?.abort();
  };

  const send = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    setResponse(null);
    setCopied(false);

    const controller = new AbortController();
    abortRef.current = controller;
    const timeout = setTimeout(() => controller.abort(), 30000);
    const started = performance.now();

    try {
      const target = new URL(url || '/', window.location.origin);
      for (const p of params) {
        if (p.enabled && p.key) target.searchParams.append(p.key, p.value);
      }

      const requestHeaders = new Headers();
      for (const row of headers) {
        if (row.enabled && row.key) requestHeaders.set(row.key, row.value);
      }
      if (authType === 'bearer' && bearer) {
        requestHeaders.set('Authorization', `Bearer ${bearer}`);
      } else if (authType === 'basic') {
        requestHeaders.set('Authorization', `Basic ${btoa(`${basicUser}:${basicPass}`)}`);
      }

      let body: BodyInit | undefined;
      if (canSendBody && bodyMode !== 'none') {
        if (bodyMode === 'json') {
          body = bodyText;
          if (!requestHeaders.has('Content-Type')) requestHeaders.set('Content-Type', 'application/json');
        } else if (bodyMode === 'xml') {
          body = bodyText;
          if (!requestHeaders.has('Content-Type')) requestHeaders.set('Content-Type', 'application/xml');
        } else if (bodyMode === 'text') {
          body = bodyText;
          if (!requestHeaders.has('Content-Type')) requestHeaders.set('Content-Type', 'text/plain');
        } else if (bodyMode === 'form-urlencoded') {
          const usp = new URLSearchParams();
          for (const row of urlencoded) if (row.enabled && row.key) usp.append(row.key, row.value);
          body = usp;
        } else if (bodyMode === 'form-data') {
          const fd = new FormData();
          for (const row of formData) {
            if (!row.enabled || !row.key) continue;
            if (row.type === 'file' && row.file) fd.append(row.key, row.file);
            else fd.append(row.key, row.value);
          }
          body = fd;
        }
      }

      const res = await fetch(target.toString(), {
        method,
        headers: requestHeaders,
        body,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const elapsed = Math.round(performance.now() - started);
      const text = await res.text();
      const contentType = res.headers.get('content-type') ?? '';

      let formatted = text;
      if (contentType.includes('json')) {
        try {
          formatted = JSON.stringify(JSON.parse(text), null, 2);
        } catch {
          /* keep raw */
        }
      }

      const next: ResponseState = {
        ok: res.ok,
        status: res.status,
        statusText: res.statusText,
        timeMs: elapsed,
        size: new Blob([text]).size,
        headers: Array.from(res.headers.entries()),
        body: formatted,
        contentType,
        url: target.toString(),
      };

      setResponse(next);
      setResTab('body');
      setHistory((prev) =>
        [
          {
            id: uid(),
            method,
            url: target.toString(),
            status: res.status,
            timeMs: elapsed,
            ts: Date.now(),
          },
          ...prev,
        ].slice(0, 12),
      );
    } catch (e) {
      clearTimeout(timeout);
      const message = e instanceof Error ? e.message : String(e);
      setError(
        controller.signal.aborted
          ? 'La petición se canceló o superó el tiempo límite (30 s).'
          : `No se pudo completar la petición: ${message}. Revisa que el backend esté en el mismo origen y que CORS permita este origen.`,
      );
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const copyResponse = async () => {
    if (!response) return;
    await navigator.clipboard.writeText(response.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const restoreHistory = (entry: HistoryEntry) => {
    setMethod(entry.method);
    setUrl(entry.url);
    setResponse(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <header>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-secondary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-secondary">
            API
          </span>
          <span className="text-xs text-text-muted">Cliente HTTP integrado</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text">API Playground</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
          Prueba los endpoints con fetch desde el navegador: params, headers, auth y body
          en JSON, XML, texto plano, <code className="font-mono text-accent">form-urlencoded</code> o{' '}
          <code className="font-mono text-accent">multipart/form-data</code>. Las rutas relativas
          usan el mismo origen que esta documentación.
        </p>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => applyPreset(preset)}
            className="rounded-full border border-border bg-card px-2.5 py-1 text-xs text-text-muted transition-colors hover:border-accent hover:text-accent"
          >
            <span className={cn('mr-1 font-mono font-semibold', METHOD_COLOR[preset.method])}>
              {preset.method}
            </span>
            {preset.label}
          </button>
        ))}
      </div>

      {/* Request panel */}
      <section className="rounded-lg border border-border bg-card">
        <div className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as HttpMethod)}
              className={cn(
                'h-10 w-28 rounded-md border border-border bg-bg px-2 font-mono text-sm font-semibold outline-none focus:border-accent',
                METHOD_COLOR[method],
              )}
            >
              {methods.map((m) => (
                <option key={m} value={m} className="text-text">
                  {m}
                </option>
              ))}
            </select>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') send();
              }}
              placeholder="/auth/login o https://api.example.com/…"
              spellCheck={false}
              className="h-10 min-w-0 flex-1 rounded-md border border-border bg-bg px-3 font-mono text-sm text-text outline-none placeholder:text-text-muted/60 focus:border-accent"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={send}
              disabled={loading}
              className="h-10 rounded-md bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover disabled:opacity-60"
            >
              {loading ? 'Enviando…' : 'Enviar'}
            </button>
            {loading ? (
              <button
                type="button"
                onClick={abort}
                className="h-10 rounded-md border border-secondary px-3 text-sm font-medium text-secondary transition-colors hover:bg-secondary/10"
              >
                Cancelar
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex gap-1 border-b border-border px-3 pt-2">
          {([
            ['params', 'Params'],
            ['headers', 'Headers'],
            ['auth', 'Auth'],
            ['body', 'Body'],
          ] as [ReqTab, string][]).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setReqTab(value)}
              className={cn(
                'rounded-t-md border-b-2 px-3 py-2 text-xs font-semibold transition-colors',
                reqTab === value
                  ? 'border-accent text-accent'
                  : 'border-transparent text-text-muted hover:text-text',
              )}
            >
              {label}
              {value === 'body' && bodyMode !== 'none' ? (
                <span className="ml-1 text-[10px] text-tertiary">●</span>
              ) : null}
            </button>
          ))}
          <span className="ml-auto hidden items-center truncate py-2 font-mono text-[10px] text-text-muted sm:flex">
            {finalUrl}
          </span>
        </div>

        <div className="p-3">
          {reqTab === 'params' && (
            <KVEditor rows={params} setRows={setParams} updateRow={updateRow} keyPlaceholder="clave" valuePlaceholder="valor" />
          )}

          {reqTab === 'headers' && (
            <KVEditor rows={headers} setRows={setHeaders} updateRow={updateRow} keyPlaceholder="Authorization" valuePlaceholder="Bearer …" />
          )}

          {reqTab === 'auth' && (
            <div className="space-y-3">
              <div className="flex gap-2">
                {(['none', 'bearer', 'basic'] as AuthType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setAuthType(type)}
                    className={cn(
                      'rounded-md border px-3 py-1.5 text-xs font-semibold capitalize transition-colors',
                      authType === type
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-border text-text-muted hover:text-text',
                    )}
                  >
                    {type}
                  </button>
                ))}
              </div>
              {authType === 'bearer' && (
                <input
                  value={bearer}
                  onChange={(e) => setBearer(e.target.value)}
                  placeholder="Token JWT"
                  className="h-9 w-full rounded-md border border-border bg-bg px-3 font-mono text-sm text-text outline-none focus:border-accent"
                />
              )}
              {authType === 'basic' && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    value={basicUser}
                    onChange={(e) => setBasicUser(e.target.value)}
                    placeholder="usuario"
                    className="h-9 rounded-md border border-border bg-bg px-3 font-mono text-sm text-text outline-none focus:border-accent"
                  />
                  <input
                    value={basicPass}
                    onChange={(e) => setBasicPass(e.target.value)}
                    placeholder="contraseña"
                    type="password"
                    className="h-9 rounded-md border border-border bg-bg px-3 font-mono text-sm text-text outline-none focus:border-accent"
                  />
                </div>
              )}
              <p className="text-xs text-text-muted">
                Se añade automáticamente la cabecera <code className="font-mono text-accent">Authorization</code>.
              </p>
            </div>
          )}

          {reqTab === 'body' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bodyMode}
                  onChange={(e) => setBodyMode(e.target.value as BodyMode)}
                  className="h-9 rounded-md border border-border bg-bg px-2 text-xs font-semibold text-text outline-none focus:border-accent"
                >
                  <option value="none">none</option>
                  <option value="json">JSON</option>
                  <option value="xml">XML</option>
                  <option value="text">text/plain</option>
                  <option value="form-urlencoded">x-www-form-urlencoded</option>
                  <option value="form-data">multipart/form-data</option>
                </select>
                {!canSendBody && (
                  <span className="text-[11px] text-tertiary">
                    {method} no envía body; cambia el método para usar uno.
                  </span>
                )}
                {bodyMode === 'json' && (
                  <button
                    type="button"
                    onClick={formatBody}
                    className="rounded-md border border-border px-2 py-1 text-[11px] text-text-muted transition-colors hover:border-accent hover:text-accent"
                  >
                    Formatear JSON
                  </button>
                )}
              </div>

              {(bodyMode === 'json' || bodyMode === 'xml' || bodyMode === 'text') && (
                <textarea
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  spellCheck={false}
                  rows={7}
                  placeholder={
                    bodyMode === 'json'
                      ? '{\n  "email": "user@example.com",\n  "password": "secret"\n}'
                      : bodyMode === 'xml'
                        ? '<root>\n  <campo>valor</campo>\n</root>'
                        : 'Texto plano…'
                  }
                  className="w-full resize-y rounded-md border border-border bg-bg p-3 font-mono text-sm text-text outline-none placeholder:text-text-muted/50 focus:border-accent"
                />
              )}

              {bodyMode === 'form-urlencoded' && (
                <KVEditor rows={urlencoded} setRows={setUrlencoded} updateRow={updateRow} keyPlaceholder="email" valuePlaceholder="user@example.com" />
              )}

              {bodyMode === 'form-data' && (
                <FormDataEditor rows={formData} setRows={setFormData} updateRow={updateRow} />
              )}
            </div>
          )}
        </div>
      </section>

      {/* Response panel */}
      <section className="rounded-lg border border-border bg-card">
        <div className="flex flex-wrap items-center gap-2 border-b border-border p-3">
          <h2 className="text-sm font-semibold text-text">Respuesta</h2>
          {response && (
            <>
              <span className={cn('rounded-md border px-2 py-0.5 font-mono text-xs font-bold', statusTone(response.status))}>
                {response.status} {response.statusText}
              </span>
              <span className="font-mono text-xs text-text-muted">{response.timeMs} ms</span>
              <span className="font-mono text-xs text-text-muted">{readableBytes(response.size)}</span>
              <button
                type="button"
                onClick={copyResponse}
                className="ml-auto rounded-md border border-border px-2 py-1 text-[11px] text-text-muted transition-colors hover:border-accent hover:text-accent"
              >
                {copied ? 'copiado' : 'copiar'}
              </button>
            </>
          )}
        </div>

        <div className="p-3">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-text-muted">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-border border-t-accent" />
              Esperando respuesta…
            </div>
          )}

          {!loading && error && (
            <div className="rounded-md border border-secondary/40 bg-secondary/10 p-3 text-sm text-secondary">
              {error}
            </div>
          )}

          {!loading && !error && !response && (
            <p className="text-sm text-text-muted">
              Configura la petición y pulsa <span className="font-semibold text-text">Enviar</span> para ver el resultado aquí.
            </p>
          )}

          {!loading && response && (
            <div className="space-y-2">
              <div className="flex gap-1">
                {([
                  ['body', 'Body'],
                  ['headers', `Headers (${response.headers.length})`],
                  ['raw', 'Raw'],
                ] as [ResTab, string][]).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setResTab(value)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                      resTab === value ? 'bg-bg text-accent' : 'text-text-muted hover:text-text',
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {resTab === 'body' && (
                <div className="max-h-[460px] overflow-auto rounded-md">
                  {response.body ? (
                    response.body.length > 60000 ? (
                      <pre className="overflow-auto rounded-md border border-border bg-code-bg p-3 font-mono text-xs text-text">
                        {response.body.slice(0, 60000)}
                        {'\n… (respuesta truncada)'}
                      </pre>
                    ) : (
                      <CodeBlock language={languageFor(response.contentType)} code={response.body} />
                    )
                  ) : (
                    <p className="text-sm text-text-muted">(respuesta vacía)</p>
                  )}
                </div>
              )}

              {resTab === 'headers' && (
                <div className="overflow-hidden rounded-md border border-border">
                  {response.headers.length === 0 ? (
                    <p className="p-3 text-sm text-text-muted">Sin cabeceras visibles.</p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <tbody>
                        {response.headers.map(([key, value]) => (
                          <tr key={key} className="border-b border-border last:border-0">
                            <td className="w-1/3 px-3 py-2 align-top font-mono font-semibold text-accent">{key}</td>
                            <td className="break-all px-3 py-2 font-mono text-text-muted">{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {resTab === 'raw' && (
                <pre className="max-h-[460px] overflow-auto rounded-md border border-border bg-code-bg p-3 font-mono text-xs text-text">
                  {response.body}
                </pre>
              )}

              <p className="truncate font-mono text-[10px] text-text-muted">{response.url}</p>
            </div>
          )}
        </div>
      </section>

      {/* History */}
      <section className="rounded-lg border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border p-3">
          <h2 className="text-sm font-semibold text-text">Historial</h2>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="text-[11px] text-text-muted transition-colors hover:text-secondary"
            >
              limpiar
            </button>
          )}
        </div>
        <div className="p-3">
          {history.length === 0 ? (
            <p className="text-sm text-text-muted">Aún no hay peticiones en esta sesión.</p>
          ) : (
            <ul className="space-y-1">
              {history.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => restoreHistory(entry)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-bg"
                  >
                    <span className={cn('w-16 shrink-0 font-mono font-semibold', METHOD_COLOR[entry.method])}>
                      {entry.method}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-mono text-text-muted">{entry.url}</span>
                    {entry.status !== null && (
                      <span className={cn('shrink-0 rounded border px-1.5 font-mono text-[10px] font-bold', statusTone(entry.status))}>
                        {entry.status}
                      </span>
                    )}
                    {entry.timeMs !== null && (
                      <span className="shrink-0 font-mono text-[10px] text-text-muted">{entry.timeMs} ms</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

interface KVEditorProps {
  rows: KV[];
  setRows: React.Dispatch<React.SetStateAction<KV[]>>;
  updateRow: <T extends KV>(setter: React.Dispatch<React.SetStateAction<T[]>>, id: string, patch: Partial<T>) => void;
  keyPlaceholder: string;
  valuePlaceholder: string;
}

function KVEditor({ rows, setRows, updateRow, keyPlaceholder, valuePlaceholder }: KVEditorProps) {
  return (
    <div className="space-y-1.5">
      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={row.enabled}
            onChange={(e) => updateRow(setRows, row.id, { enabled: e.target.checked })}
            className="h-4 w-4 shrink-0 accent-[var(--accent)]"
            aria-label="Activar fila"
          />
          <input
            value={row.key}
            onChange={(e) => updateRow(setRows, row.id, { key: e.target.value })}
            placeholder={keyPlaceholder}
            spellCheck={false}
            className="h-8 w-2/5 rounded-md border border-border bg-bg px-2 font-mono text-xs text-text outline-none placeholder:text-text-muted/50 focus:border-accent"
          />
          <input
            value={row.value}
            onChange={(e) => updateRow(setRows, row.id, { value: e.target.value })}
            placeholder={valuePlaceholder}
            spellCheck={false}
            className="h-8 min-w-0 flex-1 rounded-md border border-border bg-bg px-2 font-mono text-xs text-text outline-none placeholder:text-text-muted/50 focus:border-accent"
          />
          <button
            type="button"
            onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
            className="shrink-0 rounded-md px-1.5 text-sm text-text-muted transition-colors hover:text-secondary"
            aria-label="Eliminar fila"
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => setRows((prev) => [...prev, blankKV()])}
        className="mt-1 rounded-md border border-dashed border-border px-2 py-1 text-[11px] text-text-muted transition-colors hover:border-accent hover:text-accent"
      >
        + añadir fila
      </button>
    </div>
  );
}

interface FormDataEditorProps {
  rows: FormField[];
  setRows: React.Dispatch<React.SetStateAction<FormField[]>>;
  updateRow: <T extends KV>(setter: React.Dispatch<React.SetStateAction<T[]>>, id: string, patch: Partial<T>) => void;
}

function FormDataEditor({ rows, setRows, updateRow }: FormDataEditorProps) {
  return (
    <div className="space-y-1.5">
      {rows.map((row) => {
        const setFieldRows = setRows as React.Dispatch<React.SetStateAction<FormField[]>>;
        return (
          <div key={row.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={row.enabled}
              onChange={(e) => updateRow(setFieldRows, row.id, { enabled: e.target.checked })}
              className="h-4 w-4 shrink-0 accent-[var(--accent)]"
              aria-label="Activar campo"
            />
            <input
              value={row.key}
              onChange={(e) => updateRow(setFieldRows, row.id, { key: e.target.value })}
              placeholder="campo"
              spellCheck={false}
              className="h-8 w-1/3 rounded-md border border-border bg-bg px-2 font-mono text-xs text-text outline-none placeholder:text-text-muted/50 focus:border-accent"
            />
            <select
              value={row.type}
              onChange={(e) =>
                updateRow(setFieldRows, row.id, {
                  type: e.target.value as 'text' | 'file',
                  value: '',
                  file: null,
                })
              }
              className="h-8 rounded-md border border-border bg-bg px-1 text-[11px] text-text outline-none focus:border-accent"
            >
              <option value="text">texto</option>
              <option value="file">archivo</option>
            </select>
            {row.type === 'file' ? (
              <input
                type="file"
                onChange={(e) => updateRow(setFieldRows, row.id, { file: e.target.files?.[0] ?? null })}
                className="min-w-0 flex-1 text-xs text-text-muted file:mr-2 file:rounded-md file:border-0 file:bg-border file:px-2 file:py-1 file:text-text"
              />
            ) : (
              <input
                value={row.value}
                onChange={(e) => updateRow(setFieldRows, row.id, { value: e.target.value })}
                placeholder="valor"
                spellCheck={false}
                className="h-8 min-w-0 flex-1 rounded-md border border-border bg-bg px-2 font-mono text-xs text-text outline-none placeholder:text-text-muted/50 focus:border-accent"
              />
            )}
            <button
              type="button"
              onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
              className="shrink-0 rounded-md px-1.5 text-sm text-text-muted transition-colors hover:text-secondary"
              aria-label="Eliminar campo"
            >
              ×
            </button>
          </div>
        );
      })}
      <button
        type="button"
        onClick={() => setRows((prev) => [...prev, blankFormField()])}
        className="mt-1 rounded-md border border-dashed border-border px-2 py-1 text-[11px] text-text-muted transition-colors hover:border-accent hover:text-accent"
      >
        + añadir campo
      </button>
    </div>
  );
}
