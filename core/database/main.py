import traceback

from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession
from fastapi import Depends
from typing import Annotated
from sqlalchemy.ext.asyncio import create_async_engine, AsyncEngine
from core.config import settings
from core.utils.logger import get_logger, _get_stealth_logger


logger = get_logger(__name__)
stealth_logger = _get_stealth_logger(__name__)

engine: AsyncEngine = create_async_engine(
    settings.database_url,
    echo=False, #Settings().debug,
    pool_size=10,
    max_overflow=20,
    connect_args={
        #"ssl":None,
        #"server_settings":{
        #    "channel_binding":"require"
        #}
    }
)


async def init_db():
    try:
        async with engine.begin() as conn:
            await conn.run_sync(SQLModel.metadata.create_all)
    except Exception as e:
        stealth_logger.error(e)
        stealth_logger.error(traceback.format_exc())


async def get_session() -> AsyncSession:
    async with AsyncSession(engine) as session:
        try:
            yield session
        finally:
            await session.close()


async def close_db():
    await engine.dispose()


async def create_admin():
    from sqlmodel import select
    from core.models.base.user import User
    from core.models.base.groups import Group
    from core.models.links.base.users_groups import UserGroupLink
    statement = select(
        Group, User
    ).select_from(
        User
    ).join(
        UserGroupLink
    ).where(
        Group.name == "admin"
    ).limit(1)
    async with AsyncSession(engine) as session:
        result = (await session.exec(
            statement
        )).all()
        if len(result) == 0:
            group, user = None, None
        else:
            for g, u in result:
                if u.name == settings.admin_initial_username and u.email == settings.admin_initial_email:
                    group, user = g, u
                    break
        if group is None:
            admin_group = Group(
                name="admin"
            )
            session.add(admin_group)
        else:
            admin_group = group
        if user is None:
            admin_user = User(
                name=settings.admin_initial_username,
                email=settings.admin_initial_email,
                hash_password="",
                active=True,
            )
            admin_user.password = settings.admin_initial_password
            session.add(admin_user)
            await session.commit()
            await admin_user.append_group(admin_group, session)
        else:
            pass


SessionDep = Annotated[AsyncSession, Depends(get_session)]
METADATA = SQLModel.metadata
DATABASE_URL = settings.database_url
