import os

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from rich.console import Console
from rich.panel import Panel
from rich.text import Text

from server.config import settings
from core.database import close_db, init_db, create_admin
from core.models.base.decorators.register import flush_registry
from core.spi.base.admin import AdminError
from core.utils.logger import get_logger
from server.routes import router


console = Console()
logger = get_logger(__name__)

panel = Panel(Text(f"{settings.server_domain}{settings.docs_url}"))

#TODO: hace que sea un lifespan dinamico que hacepte: init_callables y close o end _callables
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Lifespan startup: Initializing DB...")
    await init_db()
    logger.info("Lifespan startup: DB Initialized.")
    await create_admin()
    logger.info("Lifespan startup: Admin Created.")
    await flush_registry()
    console.print(panel)
    yield
    logger.info("Lifespan shutdown: Closing DB...")
    await close_db()
    logger.info("Lifespan shutdown: DB Closed.")


app = FastAPI(
    lifespan=lifespan,
    debug=settings.debug,
    title=settings.app_name,
    version=settings.app_version,
    docs_url=None,
    redoc_url=None,
    openapi_url="/openapi.json",
)

@app.exception_handler(AdminError)
async def admin_exception_handler(request: Request, exc: AdminError) -> JSONResponse:
    """Traduce los errores de negocio del admin a respuestas HTTP."""
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail},
    )


static_dir = os.path.join(os.path.dirname(__file__), "static")

docs_dir = os.path.join(static_dir, "docs")
app.mount("/docs", StaticFiles(directory=docs_dir, html=True), name="docs")

# Admin SPA: se sirve como rutas de baja prioridad (las rutas de la API mandan).
# `fallback="index.html"` resuelve el client-side routing de la SPA.
admin_ui_dir = os.path.join(static_dir, "admin-ui")
app.frontend("/admin-ui", directory=admin_ui_dir, fallback="index.html")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allowed_origins,
    allow_credentials=settings.cors_allow_credentials,
    allow_methods=settings.cors_allowed_methods,
    allow_headers=settings.cors_allowed_headers,
)

app.include_router(router)
