---
title: Preguntas frecuentes
description: Respuestas a las dudas más comunes sobre fastapi-module
---
# Preguntas frecuentes

## ¿Qué es fastapi-module?

Es un módulo de backend para FastAPI que aporta autenticación JWT, gestión de usuarios, administración y documentación estática, todo listo para conectar con `setup_module(app)`.

## ¿Necesito base de datos?

Sí. fastapi-module usa SQLModel/SQLAlchemy a través de la capa SPI. Configura tu `DATABASE_URL` en el entorno.

## ¿Cómo se relaciona con la documentación de API?

Esta documentación (en `/docs`) explica el proyecto en sí. La documentación de la API (Swagger/Redoc/OpenAPI) se sirve en `/swagger`, `/redoc` y `/openapi.json` y se documentará por separado en el futuro.

## ¿Puedo usar solo algunos routers?

Sí. `setup_module(app)` registra todos los routers por defecto, pero puedes incluir solo los que necesites importando los `APIRouter` individuales desde `server.routes`.
