---
title: Arquitectura
description: Estructura interna de fastapi-module y sus routers base
---
# Arquitectura

fastapi-module está organizado en torno a 4 routers base que separan responsabilidades:

## Routers base

| Router | Prefijo | Responsabilidad |
|--------|---------|-----------------|
| `/auth` | `/auth` | Registro, login, token JWT, usuario actual |
| `/user` | `/user` | CRUD de usuarios, perfil, cambio de contraseña |
| `/admin` | `/admin` | Logs del sistema, administración de usuarios |
| `/docs` | `/docs` | Esta documentación (estática, React) |

## Capas internas

- `server/routes/` — definición de endpoints (FastAPI `APIRouter`)
- `core/spi/base/` — capa de persistencia (SPI: `SPIBaseUsers`, `SPILogs`, `SPIAdmin`)
- `core/auth/` — autenticación y autorización (JWT, dependencias)
- `server/schemas/` — esquemas Pydantic de entrada/salida

## Flujo de una petición

1. El cliente envía una petición HTTP a un endpoint (ej. `POST /auth/login`)
2. `server/routes/auth.py` recibe la petición y valida el body con Pydantic
3. Se autentica contra `SPIBaseUsers` (capa de persistencia)
4. Se genera un token JWT con `core/auth/keep_secret.py`
5. Se devuelve el token en la respuesta
