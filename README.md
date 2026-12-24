# FastAPI Module

**Template / framework modular para construir APIs FastAPI con arquitectura limpia, panel de administración y sitio de documentación propio.**

Este proyecto es una base de código completa para aplicaciones reales: separa la capa HTTP de la lógica de negocio mediante un patrón **SPI (Service Provider Interface)**, incluye autenticación JWT con payload cifrado y hashing Argon2, CRUD automático, registro dinámico de modelos en el admin, logging estructurado con redacción de datos sensibles, caché Redis, tareas Celery, CLI/TUI de gestión de modelos y dos frontends SPA listos para compilar y servir desde FastAPI.

---

## Características principales

- **Backend FastAPI async** con SQLModel/SQLAlchemy async, PostgreSQL o SQLite y migraciones Alembic.
- **Capa SPI** (`core/spi/`) para desacoplar la persistencia y la lógica de negocio de las rutas HTTP.
- **Autenticación y autorización**:
  - JWT firmado (HS256) cuyo payload viaja cifrado con Fernet.
  - Passwords con **Argon2** (`PasswordHasher`).
  - Usuarios ↔ grupos ↔ scopes (relaciones many-to-many) con helpers `has_perm`, `is_in_group`, `require_auth_atts`.
  - Dependencias `get_current_user` y `get_optional_user`.
- **CRUD automático** con la librería interna `libs/fastapi_crudrouter` (`SQLModelAsyncCRUDRouter` y soporte para otros ORMs).
- **Admin dinámico**: decorador `@register` que registra modelos SQLModel; el panel y las rutas CRUD de administración se generan a partir del registry (Redis o `core/data/register.json`).
- **Panel de administración SPA** (`module_admin_frontend/`): React 19 + TypeScript + Vite + Tailwind v4, servido en `/admin-ui`.
- **Sitio de documentación SPA** (`docs_frontend/`): React 19 + TypeScript + Vite + Tailwind v4 + anime.js, servido en `/docs`, con búsqueda, guías markdown y un API Playground propio.
- **Logging** con `RichHandler`, `TZFormatter`, `SensitiveDataFilter` (redacción de secretos), handler de Redis/Celery y archivo opcional.
- **Caché Redis** asíncrona y **Celery** con tareas de persistencia de logs (`save_log`, `rsave_log`).
- **CLI + TUI** (`manager/`): info del proyecto, creación de admin, generador interactivo de modelos con Textual/Mako y arranque del servidor.
- **Docker / docker-compose** con PostgreSQL, Redis, Celery worker y el servidor.
- **Tests** con pytest (modo asyncio automático).

---

## Stack tecnológico

| Capa | Tecnología |
|------|------------|
| Framework HTTP | FastAPI (`>=0.165.0,<0.166.0` en `pyproject.toml`) + Uvicorn |
| ORM / validación | SQLModel (`>=0.0.30`) + SQLAlchemy async + Pydantic v2 / pydantic-settings |
| Base de datos | PostgreSQL (producción) / SQLite (desarrollo) + `asyncpg` / `aiosqlite` |
| Migraciones | Alembic (`core/alembic.ini`) |
| Autenticación | `jwt` (JWT firmado) + `cryptography` (Fernet) + `argon2-cffi` |
| Caché / broker | Redis (`redis[hiredis]`, asíncrono) |
| Cola de tareas | Celery (`core/tasks/base/main.py`) |
| Rate limiting | `slowapi` (dependencia declarada; la configuración existe en `server/config.py`) |
| CLI / TUI | Click + `rich-click`, Rich, Textual, Pyfiglet, Mako |
| Testing | pytest + httpx / `TestClient` (pytest-asyncio en `requirements-dev.txt`) |
| Admin SPA | React 19, React Router 7, TypeScript 5.6, Vite 6, Tailwind CSS v4, `@tabler/icons-react` |
| Docs SPA | React 19, React Router 7, TypeScript 5.6, Vite 6, Tailwind CSS v4, `animejs`, `motion`, `flexsearch`, `shiki`, `react-markdown`, `react-syntax-highlighter` |
| Contenedores | Docker + docker-compose |

> **Versiones:** `pyproject.toml` declara `requires-python = ">=3.11,<=3.16"`. El `Dockerfile` usa `python:3.14-alpine3.23`. `requirements.txt` tiene pins propios y no coincide exactamente con los rangos de `pyproject.toml` (por ejemplo `fastapi==0.127.1`); revisa cuál instalar según tu flujo.

---

## Estructura del proyecto

```
fastapi_module/
├── core/                          # Capa core: configuración, lógica de negocio, modelos y SPI
│   ├── alembic.ini                # Configuración de Alembic (script_location = migrations)
│   ├── config.py                  # CoreSettings (pydantic-settings) — lee .env
│   ├── main.py                    # Re-export: from server.main import app
│   ├── auth/
│   │   ├── keep_secret.py         # JWT + cifrado Fernet del payload (encode/decode/get_token/read_token)
│   │   ├── dependencies.py        # get_current_user / get_optional_user (HTTPBearer)
│   │   └── decorators.py          # require_auth_atts(scopes=..., groups=...)
│   ├── cache/main.py              # Cliente Redis async (None si redis_available=False)
│   ├── data/                      # Datos runtime: register.json (registry) y server.log
│   ├── database/main.py           # Engine async, get_session, init_db, close_db, create_admin, SessionDep
│   ├── migrations/                # Alembic env.py + versions/ (init y resolve_model_changes)
│   ├── models/
│   │   ├── base/                  # BaseSQLModel, User, Group, Scope, Log, EncryptionKey
│   │   │   └── decorators/register.py  # @register y flush_registry()
│   │   ├── enums/base/logs.py     # LogType, LogLevel, LogStatus, LogAction
│   │   └── links/base/            # Tablas pivot: users_groups, users_scopes, groups_scopes
│   ├── spi/
│   │   ├── base/__init__.py       # Contratos ModelSPI y ServiceSPI
│   │   └── base/                  # Implementaciones: users, logs, admin, encryption_key
│   ├── tasks/base/                # Celery app (main.py) y tareas de logs (task_save_logs.py)
│   └── utils/                     # logger, tz, tables (get_model_by_name), async_runner, base
│
├── server/                        # Capa HTTP / presentación
│   ├── config.py                  # Settings(CoreSettings): app, CORS, paginación, rate limit, docs
│   ├── main.py                    # FastAPI app: lifespan, CORS, static docs, admin-ui, router
│   ├── routes/
│   │   ├── main.py                # Router raíz que incluye auth, user, docs y admin
│   │   ├── auth.py                # /auth: register, login, me
│   │   ├── user.py                # /user: perfil propio, change-password y CRUD de usuarios
│   │   ├── admin.py               # /admin: registry, logs, usuarios y CRUD dinámico por modelo
│   │   └── docs.py                # /swagger, /redoc, redirecciones /scalar*, /health
│   ├── forms/                     # Formularios/filtros Pydantic (alias camelCase)
│   │   ├── base/main.py           # FormBase, SimpleForm, FilterForm, FilterFormModel
│   │   └── logs/logs_forms.py     # LogsFilterForm
│   ├── schemas/base/              # Schemas Pydantic: auth, user, admin, logs, main
│   ├── middlewares/               # UserInRequestSessionMiddleware (disponible, no montado en main.py)
│   ├── templates/                 # Templates Jinja2 heredados (admin/docs legacy, preview.html)
│   ├── static/
│   │   ├── admin-ui/              # Build de module_admin_frontend (servido en /admin-ui)
│   │   └── docs/                  # Build de docs_frontend (servido en /docs)
│   └── __init__.py
│
├── module_admin_frontend/         # SPA del panel de administración (React + TS + Vite + Tailwind)
│   ├── src/
│   │   ├── pages/                 # Login, Dashboard, Users, Logs, Settings, 404
│   │   ├── components/ui/         # Button, Input, Card, Dialog, Badge, Toggle, etc.
│   │   ├── components/layout/     # AdminLayout, Sidebar, Topbar, ThemeSwitcher, Logo
│   │   ├── auth/                  # AuthProvider (token en localStorage) y RequireAuth
│   │   ├── theme/                 # ThemeProvider y metadatos de temas
│   │   ├── lib/                   # api.ts (cliente HTTP), useAsync, format, utils
│   │   ├── types/api.ts           # Contratos de la API
│   │   └── styles/theme.css       # Tokens CSS por tema ([data-theme="..."])
│   ├── vite.config.ts             # base '/admin-ui/', build -> ../server/static/admin-ui
│   └── package.json
│
├── docs_frontend/                 # SPA de documentación del proyecto
│   ├── src/
│   │   ├── App.tsx                # Rutas (HashRouter): home, guías, playground, 404
│   │   ├── Layout.tsx             # Navbar, Sidebar, RightRail y tema claro/oscuro
│   │   ├── components/            # HomePage, ContentPage, ApiPlayground, DocsSearch, CodeBlock, etc.
│   │   ├── components/ui/         # Efectos/animaciones (cloud-shader, flip-words, gooey-input, etc.)
│   │   ├── content/*.md           # Guías: installation, getting-started, architecture, contributing, changelog, faq
│   │   ├── lib/                   # flexsearch-index, theme-context, utils
│   │   └── styles/theme.css
│   ├── vite.config.ts             # base '/docs/', plugin markdown raw, build -> ../server/static/docs
│   ├── scripts/generate-snapshot.mjs  # Placeholder no-op
│   └── package.json
│
├── manager/                       # CLI + TUI de gestión
│   ├── manager.py                 # Comandos Click: info, create-admin-user, create-model, run-server
│   ├── templates/                 # Templates Mako (model_template.mako, router_template.mako)
│   └── styles/manager.tcss        # Estilos Textual
│
├── libs/                          # Librerías internas
│   └── fastapi_crudrouter/        # CRUD Router automático (fork interno): sqlmodel_async, sqlalchemy, mem, etc.
│
├── tests/                         # Tests pytest
│   ├── core/                      # test_logic.py (rendimiento DB/Redis), test_boundaries.py (límites)
│   └── server/test_main.py        # Tests de endpoints con TestClient
│
├── todos/                         # Notas internas / planes (ADMIN_PANEL_PLAN.md, TESTS_IMPLEMENTATION_SUMMARY.md)
├── .env.example                   # Plantilla de variables de entorno (sin valores)
├── docker-compose.yaml            # server, celery_worker, redis, postgres
├── Dockerfile                     # python:3.14-alpine3.23
├── pyproject.toml                 # Metadatos y dependencias (Poetry)
├── requirements.txt               # Pins para instalación con pip
├── requirements-dev.txt           # Dependencias de desarrollo/test
├── pytest.ini                     # Configuración de pytest
├── setup.sh / setup.ps1 / setup.cmd  # Lanzan Uvicorn con variables de entorno
└── README.md
```

---

## Arquitectura

El proyecto sigue una variante de **arquitectura limpia / hexagonal** adaptada a FastAPI:

```
┌────────────────────────────────────────────────────────────────┐
│                       SERVER LAYER                             │
│  routes · schemas · forms · middlewares · templates · static   │
│  Traduce HTTP ↔ SPI. No contiene reglas de negocio complejas.  │
└───────────────────────────┬────────────────────────────────────┘
                            │ depende de
┌───────────────────────────▼────────────────────────────────────┐
│                        CORE LAYER                              │
│  spi · models · database · auth · cache · tasks · utils        │
│  settings (CoreSettings) · migrations · registry de modelos    │
└───────────────────────────┬────────────────────────────────────┘
                            │ usa
┌───────────────────────────▼────────────────────────────────────┐
│                       MANAGER LAYER                            │
│  CLI Click + TUI Textual + generación de código (Mako)         │
└────────────────────────────────────────────────────────────────┘
```

**Regla de diseño:** la lógica de negocio y el acceso a datos viven en `core/` y no deben depender de `server/`. La dependencia es unidireccional Server → Core. (Única excepción de conveniencia: `core/main.py` re-exporta `app` desde `server.main` como punto de entrada alternativo.)

### Patrón SPI (Service Provider Interface)

Las operaciones de base de datos viven en `core/spi/base/`, no en las rutas:

- `ModelSPI[T]` (ABC genérica en `core/spi/base/__init__.py`): contrato `get_by_id`, `get_all`, `save`, `delete`, `exists`.
- `ServiceSPI`: marcador base para servicios de negocio.
- Implementaciones actuales:
  - `SPIBaseUsers` (`users.py`): CRUD de usuarios, `get_user_by_email`, `get_user_by_username`, `change_password`, `count_users`, `update_user`.
  - `SPILogs` (`logs.py`): CRUD de logs, `create_log`, filtros por tipo/nivel/estado/acción y búsqueda por `word_key` en `final_message`.
  - `SPIAdmin` (`admin.py`): registry de modelos (Redis `admin:registry` o `core/data/register.json`), autorización de admin, gestión de usuarios (listar, obtener, actualizar, desactivar) y lectura de logs. Lanza errores de negocio (`AdminError` y subclases `AdminBadRequest`, `AdminForbidden`, `AdminNotFound`, `AdminConflict`) que `server/main.py` traduce a HTTP/JSON con un exception handler global.
  - `SPIEncryptionKey` (`encryption_key.py`): gestión de claves Fernet diarias (`EncryptionKey`), con generador de claves inyectable.

Ejemplo de uso en una ruta:

```python
spi_users = SPIBaseUsers()

@router.post("/login", response_model=TokenResponse)
async def login(..., session: SessionDep):
    user = await spi_users.get_user_by_email(login_request.email, session)
    ...
```

### Registro dinámico de modelos y admin

- Los modelos SQLModel se decoran con `@register(fields=[...], tag="...")` (`core/models/base/decorators/register.py`).
- El decorador **no toca Redis al importar**: acumula metadatos en un buffer en memoria (`name`, `table_name`, `model_module`, `admin_url`, `tag`, `actions`, `fields`, excluyendo campos sensibles como `password`, `token`, `secret`...).
- En el **lifespan** de FastAPI se llama a `flush_registry()`:
  - Si `REDIS_AVAILABLE` (campo `redis_available`) está activo, reemplaza atómicamente el set `admin:registry` en Redis.
  - Si no, escribe `core/data/register.json`.
- `SPIAdmin.get_members()` lee el registry (con caché en memoria) y `server/routes/admin.py` genera un `SQLModelAsyncCRUDRouter` por modelo registrado en `/admin/{table_name}`, protegido con `require_auth_atts(groups=["admin"])`.
- Modelos registrados actualmente: `User`, `Group`, `Scope`, `Log`.

### Autenticación y autorización

- **Passwords**: Argon2 (`time_cost=16, memory_cost=65536, parallelism=2, salt_len=16, hash_len=32`). Por defecto se exige mínimo 8 caracteres con mayúscula, minúscula, dígito y carácter especial (`PASSWORD_REGEX` permite personalizar la validación).
- **JWT** (`core/auth/keep_secret.py`):
  - El payload real (`uid`, `email`, `name`) se cifra con Fernet (`MultiFernet`) usando una clave derivada por PBKDF2-SHA256 (100 000 iteraciones) de `initial_secret_key`.
  - Se firma un JWT con el claim `pld` (payload cifrado), `iss`, `sub`, `iat`, `exp` usando el algoritmo `JWT_ALGORITHM` (HS256 por defecto).
  - Expiración configurable con `ACCESS_TOKEN_EXPIRE_MINUTES` (30 por defecto).
- **Dependencias** (`core/auth/dependencies.py`):
  - `get_current_user`: valida `Authorization: Bearer <token>`, decodifica/descifra el token, carga el usuario por UUID y comprueba que esté activo. Usa `HTTPBearer`.
  - `get_optional_user`: devuelve `None` si no hay token válido.
- **Autorización**:
  - `User` tiene relaciones `groups` y `scopes` (many-to-many vía tablas pivot) y métodos `has_perm`, `has_perms`, `is_in_group`, `is_in_groups`, `get_scopes`, `get_groups`.
  - `require_auth_atts(scopes=..., groups=...)` (`core/auth/decorators.py`) es un decorador para handlers que exige los kwargs `user` y `session`.
  - En `SPIAdmin`, un usuario es admin si su email coincide con `ADMIN_INITIAL_EMAIL` o si tiene el scope `admin`.
- Al arrancar, `create_admin()` crea el grupo `admin` y el usuario inicial definido por `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_EMAIL` y `ADMIN_INITIAL_PASSWORD`.

### Persistencia y ciclo de vida

- Engine async en `core/database/main.py` creado a partir de `DATABASE_URL` (`create_async_engine`), con `SessionDep = Annotated[AsyncSession, Depends(get_session)]`.
- `BaseSQLModel` (`core/models/base/main.py`): `id` UUID v7 (`uuid6`), `created_at`/`updated_at` con zona horaria y event listeners `before_insert`/`before_update`, más helpers `get_by_id`, `get`, `create`, `delete`, `delete_by`.
- **Lifespan** (`server/main.py`):
  1. `init_db()` → `SQLModel.metadata.create_all` (crea tablas automáticamente al arrancar).
  2. `create_admin()` → asegura grupo y usuario admin iniciales.
  3. `flush_registry()` → publica el registry de modelos del admin.
  4. Al apagar: `close_db()` (`engine.dispose()`).
- **Alembic**: configuración en `core/alembic.ini` con `env.py` async que usa `DATABASE_URL`/`METADATA` de `core.database`; revisiones existentes en `core/migrations/versions/` (`init`, `resolve_model_changes`).

### Logging, caché y tareas asíncronas

- **Logging** (`core/utils/logger.py`):
  - `TZFormatter` con timezone (`YYYY-MM-DD/HH:MM:SS | LEVEL | archivo.py:línea | mensaje`).
  - `SensitiveDataFilter`: redacta passwords, tokens, cookies, API keys, etc. cuando `DEBUG` está desactivado.
  - `RedisHandler`: formatea el log y, si Redis está disponible, encola las tareas Celery `rsave_log` y `save_log`; si no, ejecuta `save_log` directamente.
  - `configure_logging()` agrega `RichHandler`; `get_logger(name)` agrega además el handler de Redis y, si `USE_LOG_FILE` está activo, un `FileHandler` con la ruta de `LOG_FILE`.
- **Caché** (`core/cache/main.py`): `rc` (alias de `redis_client`) es un cliente `redis.asyncio.Redis` en el DB `redis_db[4]` si `redis_available=True`; si no, `None`.
- **Celery** (`core/tasks/base/main.py`): la app `make` solo se define si `redis_available=True`; usa Redis como broker (`get_redis_broker_url`) y backend (DB 3). Tareas en `core/tasks/base/task_save_logs.py`: `rsave_log` (guarda log temporal en Redis con TTL 24 h) y `save_log` (persiste en DB vía `SPILogs.create_log`). Sin Redis, ambas son funciones síncronas que guardan directo en DB (o no-op para `rsave_log`).
- **Middleware**: `server/main.py` registra `CORSMiddleware` (origen/métodos/headers desde `Settings`). `UserInRequestSessionMiddleware` existe en `server/middlewares/` pero no está montado en la app.
- **Templates**: `server/templates/` conserva plantillas Jinja2 (admin/docs legacy y `preview.html`) y `server/templates/utils.py`; las rutas actuales sirven builds estáticos SPA, no esas plantillas.

---

## Requisitos e instalación

### Requisitos

- **Python** `>=3.11,<=3.16` (según `pyproject.toml`).
- Opcional para funcionalidades completas: **Redis** y **PostgreSQL** (o SQLite para desarrollo local).
- **Node.js / npm** para compilar los frontends (Vite 6 / React 19).
- **Docker + docker-compose** para el despliegue contenerizado.

### Instalación del backend

```bash
git clone <repo-url> fastapi-module
cd fastapi-module

# Opción A: Poetry
poetry install

# Opción B: pip + venv
python -m venv .venv
.venv/Scripts/activate        # Windows
# source .venv/bin/activate   # Linux / macOS
pip install -r requirements.txt
pip install -r requirements-dev.txt   # para tests (pytest-asyncio, etc.)
```

### Variables de entorno

```bash
cp .env.example .env
# editar .env con tus valores
```

`.env.example` está vacío (solo nombres de variables). La configuración se lee con `pydantic-settings` desde `.env` (modelo `CoreSettings` en `core/config.py` y `Settings` en `server/config.py`). Variables documentadas en la plantilla:

| Grupo | Variables | Notas / valores por defecto en código |
|-------|-----------|----------------------------------------|
| Entorno / app | `ENV`, `DEBUG`, `LOG_LEVEL`, `APP_NAME`, `APP_DESCRIPTION`, `APP_VERSION` | `env=development`, `debug=False`, `log_level=info`, `app_name="FastAPI Module"`, `app_version="0.1.0"` |
| API / docs | `API_PREFIX`, `API_VERSION`, `DOCS_URL`, `REDOC_URL`, `OPENAPI_URL` | `/api`, `v1`, `/docs`, `/redoc`, `/openapi.json` (las rutas de `server/main.py` usan `/docs`, `/swagger`, `/redoc`, `/openapi.json`) |
| Servidor | `SERVER_HOST`, `SERVER_PORT` | `0.0.0.0`, `8000` (también `SERVER_DOMAIN` en `Settings`, usado por el banner) |
| CORS | `CORS_ALLOWED_ORIGINS`, `CORS_ALLOWED_HEADERS`, `CORS_ALLOWED_METHODS` | Listas separadas por comas; por defecto `["*"]`; también `CORS_ALLOW_CREDENTIALS=True` |
| Base de datos | `DATABASE_URL`, `DB_POOL_SIZE`, `DB_POOL_MAX_OVERFLOW` | `sqlite+aiosqlite:///./data/app.db`, `5`, `10` (el engine usa pool `10/20` fijos) |
| Auth / JWT | `SECRET_KEY`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `JWT_ALGORITHM` | En `CoreSettings` los campos son `initial_secret_key` (`CHANGE_ME`), `access_token_expire_minutes=30`, `jwt_algorithm=HS256` |
| Admin inicial | `ADMIN_INITIAL_EMAIL`, `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD` | `admin@example.com`, `admin`, `CHANGE_ME` — se crea en el lifespan |
| Observabilidad | `SENTRY_DSN`, `TIMEZONE`, `LOG_FILE` | `sentry_dsn=None`, `timezone_="UTC"`, `use_log_file=False`, `log_file_=data/server.log` (alias `LOG_FILE`) |
| Rate limit | `RATE_LIMIT_ENABLED`, `RATE_LIMIT_REQUESTS`, `RATE_LIMIT_WINDOW_SECONDS` | `False`, `100`, `60` |
| Paginación | `PAGINATION_DEFAULT_LIMIT`, `PAGINATION_MAX_LIMIT` | `50`, `200` |
| Redis | `REDIS_URL`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_DECODE_RESPONSES`, `REDIS_USERNAME`, `REDIS_PASSWORD`, `REDIS_DB` | `localhost`, `6379`, `decode_responses=True`, `username="default"`, `password="*********"`, `redis_db=[0..9]`; existe además el campo `redis_available` (`False` por defecto) que activa Redis/Celery |
| Otros campos de `CoreSettings` | — | `AUTH_HEADER`, `VALUE_PREFIX`, `PASSWORD_REGEX`, `USER_CLASS` (`core.models.base.user.User`), `DATA_SOURCE_DIR` (`data`), `SYSTEM_NAME` (`fastapi_module`) |

> **Importante:** `CoreSettings` mapea variables por nombre de campo (case-insensitive). En el código actual los campos son `initial_secret_key` y `timezone_`, así que si usas `SECRET_KEY` o `TIMEZONE` del `.env.example` debes verificar que tomen efecto (las variables equivalentes serían `INITIAL_SECRET_KEY` y `TIMEZONE_`). No uses los valores de ejemplo `CHANGE_ME` en producción.

### Scripts de arranque (`setup.*`)

Los tres scripts ejecutan Uvicorn leyendo variables de entorno:

```bash
# setup.sh
uvicorn server.main:app --host $SERVER_HOST --port $SERVER_PORT --loop $LOOP_MASTER --workers $WORKERS

# setup.ps1
uvicorn server.main:app --host $env:SERVER_HOST --port $env:SERVER_PORT --loop $env:LOOP_MASTER --workers $env:WORKERS

# setup.cmd
uvicorn server.main:app --host %SERVER_HOST% --port %SERVER_PORT% --loop %LOOP_MASTER% --workers %WORKERS%
```

Definí `SERVER_HOST`, `SERVER_PORT`, `LOOP_MASTER` (`asyncio`/`uvloop`) y `WORKERS` antes de invocarlos.

---

## Cómo ejecutar en desarrollo

### Backend

```bash
# Opción 1: Uvicorn con recarga
uvicorn server.main:app --reload

# Opción 2: punto de entrada alternativo (re-exporta app)
uvicorn core.main:app --reload

# Opción 3: manager (con --doc "" arranca Celery + Uvicorn locales)
python -m manager.manager run-server

# Opción 4: Docker
docker compose up --build
```

El servidor arranca por defecto en `http://localhost:8000`.

La base de datos se inicializa en el arranque (lifespan): crea tablas con `SQLModel.metadata.create_all`, crea el admin inicial y publica el registry de modelos. Si usás SQLite con la URL por defecto (`./data/app.db`), asegurate de que exista el directorio `data/` en la raíz desde donde ejecutás el servidor.

### Panel de administración (`module_admin_frontend/`)

```bash
cd module_admin_frontend
npm install
npm run dev       # http://localhost:5175/admin-ui/
npm run build     # genera ../server/static/admin-ui (base '/admin-ui/')
npm run preview   # http://localhost:4175
```

- En desarrollo, Vite hace proxy de `/admin/`, `/auth`, `/user`, `/health` y `/openapi.json` hacia `http://localhost:8000`.
- `VITE_API_BASE` permite apuntar a un backend externo; por defecto usa el mismo origen.
- El token se guarda en `localStorage` bajo la clave `admin_token` y se envía como `Authorization: Bearer <token>`.
- El router es `HashRouter`: rutas como `/admin-ui/#/login`, `/admin-ui/#/`, `/admin-ui/#/users`, `/admin-ui/#/logs`, `/admin-ui/#/settings`.
- Después de `npm run build`, el servidor FastAPI ya sirve el build en `/admin-ui` (montado con `app.frontend(...)` y `fallback="index.html"`).

### Sitio de documentación (`docs_frontend/`)

```bash
cd docs_frontend
npm install
npm run dev       # http://localhost:5174/docs/
npm run build     # genera ../server/static/docs (base '/docs/')
npm run preview   # http://localhost:4173
npm run generate:snapshot   # placeholder no-op (no consume OpenAPI)
```

- En desarrollo solo se proxyfica `/openapi.json` hacia `http://localhost:8000`.
- El router es `HashRouter`: rutas como `/docs/#/`, `/docs/#/installation`, `/docs/#/getting-started`, `/docs/#/architecture`, `/docs/#/contributing`, `/docs/#/changelog`, `/docs/#/faq`, `/docs/#/playground`.
- El markdown de `src/content/*.md` se importa en crudo mediante un plugin de Vite y se renderiza con `react-markdown`/`remark-gfm`.
- Después de `npm run build`, FastAPI sirve el build en `/docs` con `StaticFiles(..., html=True)`.

---

## UIs y rutas HTTP

Basado en `server/main.py` y `server/routes/docs.py`:

| Ruta | Qué sirve / hace |
|------|------------------|
| `/docs` | SPA de documentación del proyecto (`server/static/docs`, `StaticFiles` con `html=True`). |
| `/admin-ui` | SPA del panel de administración (`server/static/admin-ui`, `app.frontend` con fallback a `index.html`). |
| `/swagger` | Swagger UI (renderizada por `get_swagger_ui_html` apuntando a `/openapi.json`). |
| `/redoc` | ReDoc (renderizada por `get_redoc_html` apuntando a `/openapi.json`). |
| `/scalar`, `/scalar/` | Redirección HTTP 308 a `/docs/`. |
| `/scalar/health`, `/scalar/openapi.json` | Redirecciones HTTP 308 a `/health` y `/openapi.json`. |
| `/openapi.json` | Esquema OpenAPI de FastAPI (docs integradas deshabilitadas con `docs_url=None`, `redoc_url=None`). |
| `/health` | `GET` → `{"status": "healthy"}`. |
| `/` | No hay ruta raíz definida en `server/main.py` ni en `server/routes/`. |

---

## Endpoints principales de la API

Las rutas se agrupan en `server/routes/` y se incluyen desde `server/routes/main.py`.

### Auth (`server/routes/auth.py`, prefijo `/auth`)

| Método | Ruta | Auth | Body / params | Descripción |
|--------|------|------|---------------|-------------|
| `POST` | `/auth/register` | No | Form: `name`, `email`, `password` | Registra usuario, valida email único y devuelve `TokenResponse` (`access_token`, `token_type`). |
| `POST` | `/auth/login` | No | Form: `email`, `password` | Verifica credenciales (Argon2) y estado activo; devuelve JWT. |
| `GET` | `/auth/me` | Bearer | — | `CurrentUser`: `id`, `name`, `email`, `active`, `scopes`, `groups`. |

### Usuarios (`server/routes/user.py`, prefijo `/user`, todas requieren `get_current_user`)

| Método | Ruta | Body / params | Descripción |
|--------|------|---------------|-------------|
| `GET` | `/user/me` | — | Perfil propio (`CurrentUser`). |
| `PUT` | `/user/me` | Query: `name`, `email` (opcionales) | Actualización parcial del perfil; valida email único. |
| `DELETE` | `/user/me` | — | Soft delete: marca `active=False`. |
| `POST` | `/user/change-password` | Query: `current_password`, `new_password` | Verifica la contraseña actual y actualiza el hash. |
| `POST` | `/user/users` | `CreateUserSchema` | CRUD automático (`SQLModelAsyncCRUDRouter` sobre `User`); `get_all` y `delete_all` están deshabilitados. |
| `GET`, `PUT`, `DELETE` | `/user/users/{item_id}` | — | Obtiene, actualiza o elimina un usuario vía CRUD router. |

### Administración (`server/routes/admin.py`, prefijo `/admin`)

| Método | Ruta | Auth | Body / params | Descripción |
|--------|------|------|---------------|-------------|
| `GET` | `/admin/` | `require_auth_atts(groups=["admin"])` | Query: `refresh` | Devuelve la lista de modelos registrados (Redis o `core/data/register.json`). |
| `POST` | `/admin/logs` | Admin (`require_admin`) | Form: `offset`, `limit`, `word_key` | Consulta logs con paginación y filtro por texto. |
| `GET` | `/admin/users` | Admin | Query: `limit`, `offset`, `active` | Lista usuarios. |
| `GET` | `/admin/users/{user_id}` | Admin | — | Obtiene un usuario. |
| `PATCH` | `/admin/users/{user_id}` | Admin | JSON: `UserUpdateRequest` (`name`, `email`, `active`) | Actualiza usuario; no permite desactivarse a sí mismo. |
| `DELETE` | `/admin/users/{user_id}` | Admin | — | Soft delete (`active=False`). |
| CRUD dinámico | `/admin/{table_name}` y `/admin/{table_name}/{item_id}` | `require_auth_atts(groups=["admin"])` | Según modelo registrado | Un `SQLModelAsyncCRUDRouter` por modelo del registry (paginado a 50). |

> El admin generado dinámicamente puede incluir tablas ya cubiertas por endpoints explícitos (p. ej. `/admin/users`); FastAPI resuelve el orden de registro de rutas. Revisá el OpenAPI en `/openapi.json` para ver las rutas efectivas en tu instancia.

### Otros

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/health` | Health check (`{"status": "healthy"}`). |
| `GET` | `/swagger`, `/redoc`, `/openapi.json` | Utilidades de documentación de la API. |

### Errores de administración

`SPIAdmin` lanza `AdminError` (y subclases) con `status_code` y `detail`; el handler global de `server/main.py` responde `{"detail": ...}` con el código correspondiente (400/403/404/409).

---

## CLI Manager

```bash
python -m manager.manager [comando]
```

| Comando | Opciones | Descripción |
|---------|----------|-------------|
| `info` | — | Escanea el proyecto y muestra una tabla con la estructura de carpetas/archivos. |
| `create-admin-user <admin_name>` | `--stealthly` (bool, default `False`) | Pide email y password (o genera una aleatoria con `random`), busca/crea group y scope `admin`, y crea el usuario. |
| `create-model` | — | Abre la TUI Textual para generar un modelo SQLModel. |
| `run-server` | `--host` (`0.0.0.0`), `--port` (`8000`), `--doc` (`./docker-compose.yml`), `--loop` (`uvloop`/`asyncio`), `--celery-log-level` (`info`), `--celery-concurrency` (`1`) | Si `--doc` tiene valor ejecuta `docker compose up --build`; si se pasa vacío (`--doc ""`), levanta el worker de Celery y luego Uvicorn localmente. |

### TUI `create-model`

- Sidebar con modelos existentes agrupados por carpeta (lee `core/models/`).
- Formulario dinámico: agregar/quitar campos con nombre, tipo (`str`, `int`, `float`, `bool`, `datetime`, `date`, `UUID`, `ForeignKey`, `relationship`), `nullable`, `primary_key`, `unique`, `index`, default y `max_length`.
- Selector de carpeta destino y creación de carpetas nuevas (nombre alfanumérico, `_` y `-`).
- Generación con `manager/templates/model_template.mako`: crea el archivo en `core/models/<carpeta>/<tabla>.py`.
- Atajos: `Ctrl+Q` salir, `Ctrl+N` agregar campo, `Ctrl+B` mostrar/ocultar sidebar.

---

## Tests y calidad

```bash
# Todos los tests (configuración en pytest.ini)
pytest

# Tests específicos
pytest tests/server/test_main.py -v
pytest tests/core/test_logic.py -v
pytest tests/core/test_boundaries.py -v
```

`pytest.ini`:

- `addopts = -v --tb=short`
- `asyncio_mode = auto`
- `testpaths = tests`, patrones `test_*.py`, `Test*`, `test_*`
- Ignora `DeprecationWarning`, `PendingDeprecationWarning` y `ResourceWarning`.

Tipos de tests:

- `tests/server/test_main.py`: endpoints con `fastapi.testclient.TestClient` (`/docs`, `/admin/`, `/auth/`, `/user/`, `/admin/logs`, `/health`, `/swagger`, `/openapi.json`, 404). Nota: algunos tests asumen rutas legacy como `/auth/` y `/user/`; pueden no reflejar las rutas actuales.
- `tests/core/test_logic.py`: rendimiento y operaciones contra PostgreSQL y Redis (requiere servicios configurados/activos; `redis_client` es `None` si `redis_available=False`).
- `tests/core/test_boundaries.py`: timeouts, agotamiento de pool, datos grandes, consultas inválidas y carga concurrente.

Calidad:

- `pyproject.toml` declara en `[dependency-groups].dev` a `pyrefly` y `pytest`.
- `requirements-dev.txt` incluye `pytest`, `fastapi`, `httpx`, `sqlalchemy`, `sqlmodel`, `pytest-asyncio`, `redis`.
- No hay configuración de `ruff` ni `mypy` en el repositorio (solo se ven cachés `.ruff_cache`/`.mypy_cache`), por lo que no hay comandos de lint/type-check definidos oficialmente.

---

## Docker y docker-compose

### Servicios (`docker-compose.yaml`)

| Servicio | Imagen / build | Detalle |
|----------|----------------|---------|
| `server` | `build: .` | Puertos `8000:8080`, `env_file: .env`, depende de `redis`, `postgres`, `celery_worker`. |
| `celery_worker` | `build: .` | Comando: `celery -A core.tasks.base.main:make worker --loglevel=info --concurrency=2`; `env_file: .env`. |
| `redis` | `redis:alpine` | `redis-server --appendonly yes --requirepass ${REDIS_PASSWORD}`, puerto `6379`, volumen `redis-space`. |
| `postgres` | `postgres:18.3-alpine3.23` | Puerto `5432`, volumen `postgres-space`, `env_file: .env`. |

Volúmenes: `redis-space` y `postgres-space`.

```bash
docker compose up --build
```

### Dockerfile

- Base: `python:3.14-alpine3.23`, `WORKDIR /server`.
- Instala `bash curl unzip` y `pip install --no-cache-dir -r requirements.txt`.
- `ENV SERVER_HOST=127.0.0.1`, `SERVER_PORT=8000`, `LOOP_MASTER=asyncio`.
- Expone `8000`.
- CMD: `sh -c "uvicorn server.main:app --host $SERVER_HOST --port $SERVER_PORT --loop $LOOP_MASTER"`.

> **Revisar antes de usar en producción:**
> - El mapeo `8000:8080` del compose apunta al puerto 8080 del contenedor, mientras que el `Dockerfile` escucha en `SERVER_PORT=8000` salvo que `.env` indique otra cosa.
> - `SERVER_HOST=127.0.0.1` en el `Dockerfile` no es alcanzable desde fuera del contenedor; conviene sobrescribirlo a `0.0.0.0` vía `.env`.
> - `postgres` usa `env_file: .env`, por lo que necesita variables tipo `POSTGRES_USER`/`POSTGRES_PASSWORD`/`POSTGRES_DB` en `.env` (no figuran en `.env.example`).
> - El archivo del repo es `docker-compose.yaml` (el CLI asume `.yml`/`.yaml`; Docker Compose detecta ambos).

---

## Migraciones (Alembic)

La configuración está en `core/alembic.ini` (no en la raíz), con `script_location = %(here)s/migrations` y `prepend_sys_path = .`. `env.py` toma `DATABASE_URL` del entorno si existe y usa el modelo `METADATA`.

```bash
# Crear migración
alembic -c core/alembic.ini revision --autogenerate -m "descripcion"

# Aplicar migraciones
alembic -c core/alembic.ini upgrade head

# Rollback
alembic -c core/alembic.ini downgrade -1
```

Revisiones actuales en `core/migrations/versions/`: `893db2b91a6d_init.py` y `178f077c88fb_resolve_model_changes.py`.

---

## Configuración

Dos clases de `pydantic-settings`:

1. **`CoreSettings`** (`core/config.py`): entorno/debug, logging, base de datos, Redis, JWT/auth, admin inicial, Sentry, timezone, `user_class`, `data_source_dir`, `system_name`. `model_config` lee `.env` (`extra="ignore"`).
2. **`Settings(CoreSettings)`** (`server/config.py`): nombre/descripción/versión de la app, directorios (`templates`, `static`, `media`), `api_prefix`/`api_version`, URLs de docs (`docs_url`, `redoc_url`, `swagger_url`, `openapi_url`), `server_host`/`server_port`/`server_domain`, CORS, rate limit y paginación.

Propiedades/métodos útiles de `CoreSettings`: `get_redis_url(db)`, `get_redis_broker_url`, `timezone`, `log_file`, `class_user` (importa dinámicamente `USER_CLASS`). `Settings` expone `template_dir_full`, `static_dir_full`, `media_dir_full` y convierte las listas CORS (CSV) en `list[str]`.

---

## Convenciones para contribuir

- **Arquitectura**: la lógica de negocio vive en `core/`; `server/routes/` debe ser una capa fina de validación HTTP y delegación a SPI. No importar `server` desde `core`.
- **Agregar un modelo**:
  1. Crear el archivo en `core/models/<carpeta>/` heredando de `BaseSQLModel` con `table=True`, `__tablename__` y `__table_args__ = {"extend_existing": True}`.
  2. Decorarlo con `@register(fields=[...], tag="...")` para que aparezca en el admin.
  3. Exportarlo en el `__init__.py` correspondiente (y en `core/models/base/__init__.py` si es base) para que Alembic/los imports lo carguen.
  4. Generar/ajustar la migración Alembic (`alembic -c core/alembic.ini revision --autogenerate`).
  - Alternativa: usar la TUI `python -m manager.manager create-model`.
- **Agregar un SPI**: crear una clase en `core/spi/base/` que herede de `ModelSPI[T]` (o `ServiceSPI` para servicios) e implementar los métodos abstractos; las rutas instancian y usan el SPI con `SessionDep`.
- **Agregar una ruta/módulo HTTP**:
  1. Crear `server/routes/<modulo>.py` con `APIRouter(prefix="/modulo", tags=["Modulo"])`.
  2. Definir schemas en `server/schemas/base/<modulo>.py` y forms en `server/forms/<modulo>/` si aplica.
  3. Incluir el router en `server/routes/main.py` (`router_main.include_router(...)`).
  4. Proteger con `Depends(get_current_user)` o `@require_auth_atts(...)` según corresponda.
- **Errores de negocio**: usar excepciones propias (como `AdminError`) y mapearlas a HTTP en un exception handler, no lanzar `HTTPException` desde `core/`.
- **Frontends**:
  - Admin: un tema nuevo se agrega con un bloque `[data-theme="..."]` en `src/styles/theme.css` y su metadato en `src/theme/themes.ts`.
  - Docs: agregar la guía en `src/content/<slug>.md`, la ruta en `src/App.tsx` y el ítem en `src/components/Sidebar.tsx`.
  - Recompilar (`npm run build`) para actualizar `server/static/` tras cambios en frontends.

---

## Notas y troubleshooting

- **Redis opcional**: si `redis_available=False` (default), `core.cache.rc` es `None`, la app Celery no se crea y los logs se persisten vía `save_log` directo; el registry del admin se guarda en `core/data/register.json`. Para activar Redis/Celery definí `REDIS_AVAILABLE=true` y las credenciales correspondientes.
- **`.env` vs `.env.example`**: la plantilla no lista `REDIS_AVAILABLE`, `POSTGRES_*`, `USE_LOG_FILE` ni `CORS_ALLOW_CREDENTIALS`; además los nombres `SECRET_KEY`/`TIMEZONE` no coinciden literalmente con los campos `initial_secret_key`/`timezone_` de `CoreSettings`. Revisá qué variable lee realmente tu versión.
- **SQLite**: con `sqlite+aiosqlite:///./data/app.db`, el proceso necesita permiso de escritura y que el directorio `data/` exista en el cwd.
- **Dependencias**: `pyproject.toml` y `requirements.txt` no están sincronizados (FastAPI `>=0.165` vs `==0.127.1`, y `requirements.txt` incluye paquetes como `mako`, `sentry-sdk`, `python-dotenv` que no están en `pyproject.toml`). Usá un solo flujo (Poetry o pip) y verificá compatibilidad, especialmente si usás `app.frontend(...)` (requiere FastAPI reciente).
- **Tests core**: requieren PostgreSQL/Redis accesibles; sin ellos o con `redis_available=False` fallarán por `redis_client` nulo o conexión rechazada.
- **Admin sin acceso**: verificá que el usuario tenga email igual a `ADMIN_INITIAL_EMAIL` o el scope `admin`; el panel valida permisos llamando a `/admin/users`.
- **CORS**: las listas se parsean como CSV (coma). `CORS_ALLOWED_*` no admiten `None` en el validador; usá `*` o listas explícitas.

---

## Licencia

MIT
