from fastapi import APIRouter
from fastapi.openapi.docs import get_redoc_html, get_swagger_ui_html
from starlette.responses import RedirectResponse

from server.config import settings

router = APIRouter(tags=["Docs"])


@router.get("/swagger", include_in_schema=False)
async def swagger_ui():
    return get_swagger_ui_html(
        openapi_url="/openapi.json",
        title=f"{settings.app_name} - Swagger UI",
    )


@router.get("/redoc", include_in_schema=False)
async def redoc_ui():
    return get_redoc_html(
        openapi_url="/openapi.json",
        title=f"{settings.app_name} - Redoc",
    )


@router.get("/scalar", include_in_schema=False)
async def scalar_redirect():
    return RedirectResponse("/docs/", status_code=308)


@router.get("/scalar/", include_in_schema=False)
async def scalar_redirect_slash():
    return RedirectResponse("/docs/", status_code=308)


@router.get("/scalar/health", include_in_schema=False)
async def scalar_health_redirect():
    return RedirectResponse("/health", status_code=308)


@router.get("/scalar/openapi.json", include_in_schema=False)
async def scalar_openapi_redirect():
    return RedirectResponse("/openapi.json", status_code=308)


@router.get("/health", include_in_schema=False)
async def health():
    return {"status": "healthy"}
