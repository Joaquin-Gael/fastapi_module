---
title: Primeros pasos
description: Guía rápida para integrar fastapi-module en tu aplicación FastAPI
---
# Primeros pasos

Esta guía te muestra cómo configurar fastapi-module en una aplicación FastAPI existente en menos de 5 minutos.

## Paso 1: Instalar el módulo

```bash
pip install fastapi-module
```

## Paso 2: Configurar el módulo en tu app

En tu archivo `app/main.py`:

```python
from fastapi import FastAPI
from fastapi_module import setup_module

app = FastAPI()

setup_module(app)
```

La función `setup_module(app)` registra automáticamente los 4 routers base:
- `/auth` — autenticación (registro, login, usuario actual)
- `/user` — gestión de usuarios (perfil, contraseña)
- `/admin` — administración (logs, usuarios)
- `/docs` — documentación del proyecto

## Paso 3: Verificar la instalación

Inicia el servidor:

```bash
uvicorn app.main:app --reload
```

Visita `http://localhost:8000/docs/` para ver esta documentación, o `http://localhost:8000/openapi.json` para el esquema OpenAPI de la API.
