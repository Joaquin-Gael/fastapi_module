from typing import Type
from sqlmodel import SQLModel


def get_model_by_name(name: str) -> Type[SQLModel]:
    # Recorre todas las clases que heredan de SQLModel en memoria
    def get_all_subclasses(cls):
        subclasses = set(cls.__subclasses__())
        for sub in list(subclasses):
            subclasses.update(get_all_subclasses(sub))
        return subclasses

    for model in get_all_subclasses(SQLModel):
        if getattr(model, "__tablename__", None) == name:
            return model

    raise KeyError(f"No existe un modelo SQLModel registrado para la tabla '{name}'")

if __name__ == "__main__":
    pass