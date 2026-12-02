from redis.asyncio import Redis

from core.config import settings

if settings.redis_available:

    redis_client = Redis(
        host=settings.redis_host,
        port=settings.redis_port,
        decode_responses=settings.redis_decode_responses,
        username=settings.redis_username,
        password=settings.redis_password,
        db=settings.redis_db[4],
    )
else:
    redis_client = None
