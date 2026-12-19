from typing import Callable, Optional
from datetime import datetime, timedelta
import base64
import hashlib
import random
import secrets
import string
from sqlmodel import select

from . import ServiceSPI
from ...database.main import get_session
from ...models.base.encryption_key import EncryptionKey
from ...config import settings
from ...utils.tz import get_now



class SPIEncryptionKey(ServiceSPI):
    def __init__(self, key_generator: Callable[[str, Optional[str]], bytes]):
        self.key_generator = key_generator
        self.session_factory = get_session

    async def get_today_key(self, today:datetime = get_now()):
        statement = select(
            EncryptionKey
        ).where(
            EncryptionKey.day == today.date()
        ).limit(1)
        async with self.session_factory() as session:
            key = await session.exec(statement)

        if key is None:
            return self.create_key(today)
        return key

    async def get_from_date_key(self, date:datetime) -> EncryptionKey|None:
        statement = select(
            EncryptionKey
        ).where(
            EncryptionKey.day == date.date(),
            (
                    EncryptionKey.created_at + timedelta(seconds=EncryptionKey.ttl)
            ) - get_now() >= 0
        ).limit(1)

        async with self.session_factory() as session:
            key = await session.exec(statement)

        return key

    async def create_key(self, today:datetime) -> EncryptionKey:
        phrase = "".join([secrets.choice(string.printable) for _ in range(random.randint(264, 316))])
        new_key = EncryptionKey(
            key=self.key_generator(phrase),
            date=today.date()
        )
        async with self.session_factory() as session:
            session.add(
                new_key
            )
            await session.commit()

        return new_key



if __name__ == "__main__":
    pass