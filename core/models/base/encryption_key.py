"""Modelo técnico: clave Fernet que rota por fecha.

Cada día tiene su propia clave de cifrado. Se guarda en la DB para poder
descifrar tokens emitidos en fechas anteriores (según su `iat`).
"""
from __future__ import annotations

from datetime import date

from sqlmodel import Field

from .main import BaseSQLModel


class EncryptionKey(BaseSQLModel, table=True):
    """Clave Fernet asociada a un día concreto."""

    __tablename__ = "encryption_keys"

    key: str = Field(max_length=128)  # clave Fernet urlsafe-base64 (str)
    day: date = Field(index=True, unique=True)  # fecha a la que aplica
