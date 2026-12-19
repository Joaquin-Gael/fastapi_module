# fastapi-module · Docs frontend — Stitch design r3 (crítico, enfocado en 4 routers)

Proyecto Stitch: **fastapi-module · API Docs**
- ID: `projects/11352091142281094919`
- URL: https://stitch.withgoogle.com/projects/11352091142281094919

Estética: modo **Read** (impeccable craft floor). Sin glow, sin neon, sin gradientes, sin radios grandes, sin sombras suaves. Base: FastAPI docs oficial (`fastapi.tiangolo.com`).

## Pantallas r3 (DARK — 4 routers como protagonistas)

| # | Pantalla | Tema | Screen |
|---|----------|------|--------|
| 1 | Docs Home | Dark | `screens/18039036e5574f97ab69570893ef264d` |
| 2 | API Reference `/auth` | Dark | `screens/1edea90cfea64fc8ad55ada2f0317130` |
| 3 | API Reference `/user` | Dark | `screens/ceda23eb91b547dc9d85c295c3edcfaf` |
| 4 | API Reference `/admin` | Dark | `screens/eaf49987aa204873972f0ae3ff3c35ec` |
| 5 | Docs Home | Light | `screens/bc35d2e595e94c25891aade40a0ff2ca` |

## Tokens clave (r3)

- Canvas: `#0b0f19` · Sidebar: `#111827` · Cards/código: `#1e293b` · Bordes: `1px #334155`
- Texto: `#e2e8f0` principal · `#94a3b8` secundario · `#64748b` muted
- Acento FastAPI teal: `#009688` (solo activos/enlaces/badges) · hover `#00796b`
- HTTP badges: GET `#10b981` · POST `#3b82f6` · PUT `#f59e0b` · DELETE `#ef4444` (bg 10%)
- Radios: **4px máximo**
- Tipografía: **Inter** + **JetBrains Mono**
- Light: fondo `#f8fafc`, cards `#ffffff`, texto `#0f172a`; code blocks oscuros (`#1e293b`)

## Enfoque en los 4 routers base

La UI refleja exactamente los routers reales del módulo:

1. **`/auth`** — POST /register, POST /login, GET /me
2. **`/user`** — CRUD + GET/PUT/DELETE /me, POST /change-password
3. **`/admin`** — POST /logs, GET/PATCH/DELETE /users, GET /users/{id}
4. **`/docs`** — esta misma SPA (reemplaza a Scalar)

Cada pantalla de referencia muestra: strip del endpoint (badge método + ruta + copiar), tablas de parámetros/request/responses, code blocks con snippets reales del módulo (`setup_module(app)`, httpx, etc.).

## Layout (3 columnas, grid 8px)

Top bar 56px · Sidebar 260px fija con grupos y los 4 routers · Centro ~760px · Rail derecho ~240px sticky (pip install, TOC, volver arriba)

## Pendiente de tu revisión crítica

- [ ] ¿El diseño r3 pasa el "test de decencia" o sigue pareciendo generado por IA?
- [ ] ¿Los 4 routers están bien reflejados en la sidebar y contenido?
- [ ] ¿Mantener code blocks oscuros en light mode?
- [ ] ¿Qué falta: API Reference light, mobile (drawer + búsqueda), search dialog, estados 401/404, página 404?

## Archivos en el repo

- `docs_frontend/DESIGN_STITCH.md` (este brief, actualizado)
- `docs_frontend/` (solo este md; no hay código frontend todavía)
