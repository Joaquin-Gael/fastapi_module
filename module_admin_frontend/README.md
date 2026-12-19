# fastapi-module · Admin

Panel de administración SPA (React 19 + TypeScript + Vite 6 + Tailwind v4).

Es un cliente de la API existente del backend:

| Vista | Endpoint(s) |
| --- | --- |
| Login | `POST /auth/login` (form), `GET /auth/me` |
| Dashboard | `GET /admin/`, `GET /admin/users`, `GET /health` |
| Usuarios | `GET /admin/users`, `PATCH/DELETE /admin/users/{id}` |
| Logs | `POST /admin/logs` (form: `offset`, `limit`, `word_key`) |
| Ajustes | — (preferencias locales del navegador) |

No modifica el backend. Es un frontend independiente que consume la API.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5175/admin-ui/
```

En desarrollo las peticiones van a `http://localhost:8000` (configurable con
`VITE_API_BASE`). CORS del backend ya permite el origen.

## Producción

```bash
npm run build    # -> ../server/static/admin-ui
```

El build queda en `server/static/admin-ui` con `base: '/admin-ui/'`. Para
servirlo desde FastAPI basta con montarlo (una línea, cuando quieras):

```python
app.mount('/admin-ui', StaticFiles(directory='server/static/admin-ui', html=True), name='admin-ui')
```

> El prefijo `/admin` ya lo usa la API, por eso el panel vive en `/admin-ui/`.

## Estructura

```
src/
  lib/            api.ts (cliente HTTP + tipos), format, utils (cn), useAsync
  types/          contratos de la API
  theme/          temas (metadatos + helpers de color) y ThemeProvider
  auth/           AuthProvider (token + usuario) y RequireAuth
  components/
    ui/           primitivos reutilizables (Button, Input, Card, Dialog…)
    layout/       AdminLayout, Sidebar, Topbar, ThemeSwitcher, Logo
  pages/          Login, Dashboard, Usuarios, Logs, Ajustes, 404
  styles/         theme.css (tokens CSS de todos los temas)
```

## Temas

Los colores viven en `src/styles/theme.css` como bloques `[data-theme="…"]`.
El `ThemeProvider` cambia el atributo del `<html>`, persiste la elección y
permite un color de acento personalizado.

**Añadir un tema:**

1. Copia un bloque `[data-theme="…"]` en `theme.css` y cambia los valores.
2. Añade su metadato a `THEMES` en `src/theme/themes.ts`.

Nada más: el selector y la página de Ajustes se actualizan solos.
