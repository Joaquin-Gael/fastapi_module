"""FastAPI Module Manager — a rich, colorful command line tool."""

import os
import subprocess
import sys
import traceback
from anyio import open_file
from pathlib import Path
from sqlmodel import select
from sqlalchemy.orm import selectinload

import rich_click as click
from mako.template import Template
from pyfiglet import Figlet
from rich import box
from rich.console import Console
from rich.padding import Padding
from rich.panel import Panel
from rich.progress import Progress, SpinnerColumn, TextColumn, TimeElapsedColumn
from rich.prompt import Prompt
from rich.rule import Rule
from rich.syntax import Syntax
from rich.table import Table
from rich.text import Text
from rich.theme import Theme
from textual import events
from textual.app import App, ComposeResult
from textual.binding import Binding
from textual.containers import HorizontalGroup, VerticalGroup, VerticalScroll
from textual.theme import Theme as TTheme
from textual.widgets import (
    Button,
    Checkbox,
    Collapsible,
    Footer,
    Header,
    Input,
    Label,
    LoadingIndicator,
    Select,
    Static,
    TextArea,
)

from core.database.main import AsyncSession, DATABASE_URL, create_async_engine
from core.models.base.groups import Group
from core.models.base.scopes import Scope
from core.models.base.user import User
from core.utils.async_runner import run_async

MANAGER_PATH = Path(__file__).parent


def _harden_output_streams() -> None:
    """Never let an exotic character crash the CLI on legacy codepages.

    When output is piped on Windows, std streams often default to cp1252,
    which cannot encode the emoji/symbols used in this tool. Switch them to
    UTF-8 (with ``replace`` as a last resort) so rendering degrades instead
    of raising ``UnicodeEncodeError``.
    """
    for stream in (sys.stdout, sys.stderr):
        reconfigure = getattr(stream, "reconfigure", None)
        if reconfigure is None:
            continue
        try:
            reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            try:
                reconfigure(errors="replace")
            except Exception:
                pass


_harden_output_streams()

from logging import getLogger

from rich.logging import RichHandler

# --------------------------------------------------------------------------
# click / rich_click polish (styled help screens)
# --------------------------------------------------------------------------
click.rich_click.MAX_WIDTH = 110
click.rich_click.USE_RICH_HELP = True
click.rich_click.STYLE_HEADINGS = "bold cyan"
click.rich_click.STYLE_OPTIONS_TABLE_COLUMN_WIDTH_RATIO = (0.25, 0.75)
click.rich_click.STYLE_METAVAR = "bold magenta"
click.rich_click.STYLE_OPTION_DEFAULT = "dim"
click.rich_click.STYLE_SWITCH_HELP = "cyan"
click.rich_click.SHOW_ARGUMENTS_PANEL = True

# --------------------------------------------------------------------------
# Console + theme
# --------------------------------------------------------------------------
styles = {
            "success": "bold green",
            "error": "bold red",
            "warning": "bold yellow",
            "info": "bold cyan",
            "accent": "bold magenta",
            "py": "bold cyan",
            "html": "#F49E4C",
            "css": "bold magenta",
            "js": "bold cyan",
            "md": "bold blue",
            "yaml": "bold magenta",
            "toml": "bold red",
            "ini": "#BCB8B1",
            "json": "bold yellow",
            "txt": "bold white",
            "log": "#F5EE9E",
            "lock": "bold dark_goldenrod",
            "ps1": "bold blue",
            "cmd": "bold grey53",
            "sh": "bold red3",
            "mako": "bold deep_pink4",
        }


not_read_dir = ["node_modules", "docs_frontend", "module_admin_frontend"]

console = Console(
    theme=Theme(
        styles
    )
)

BANNER_TITLE = "FastAPI Module Manager"


def _as_text(message: str | Text, style: str = "") -> Text:
    """Wrap a plain string in a Text object so user data is never markup-parsed."""
    if isinstance(message, Text):
        return message
    return Text(message, style=style)


def banner() -> Panel:
    """Build the decorative ASCII-art banner shown before any other output."""
    art = Text()
    art.append(Figlet(font="slant").renderText("FastAPI"), style="bold cyan")
    art.append(Figlet(font="slant").renderText("Manager"), style="bold magenta")
    subtitle = Text()
    subtitle.append("⚡ ", style="bold yellow")
    subtitle.append("FastAPI Module Manager", style="bold white")
    subtitle.append("  •  colorful CLI toolkit", style="dim")
    body = Text()
    body.append_text(art)
    body.append("\n")
    body.append_text(subtitle)
    return Panel(
        body,
        title="[bold cyan]⚡ FastAPI Module Manager ⚡[/bold cyan]",
        subtitle="[dim]manager.py[/dim]",
        border_style="cyan",
        padding=(1, 2),
        expand=True,
    )


def tui_banner(width: int, height: int) -> str:
    """Compact ASCII-art header for the Textual TUI, mirroring :func:`banner`.

    Renders a two-tone figlet logo when the terminal is large enough and
    falls back to a single styled line on small terminals.
    """
    plain = "[bold cyan]FastAPI[/bold cyan] [bold magenta]Manager[/bold magenta]"
    tagline = (
        "[bold yellow]⚡[/bold yellow] [bold white]FastAPI Module Manager[/bold white]"
        "  [dim]• create-model TUI[/dim]"
        "  [dim]• Ctrl+N add field • Ctrl+B sidebar • Ctrl+Q quit[/dim]"
    )
    art = plain
    if width >= 76 and height >= 24:
        try:
            fast = Figlet(font="small").renderText("FastAPI").rstrip("\n").split("\n")
            mgr = Figlet(font="small").renderText("Manager").rstrip("\n").split("\n")
            if fast and mgr and not any(
                "[" in line or "]" in line for line in fast + mgr
            ):
                rows = max(len(fast), len(mgr))
                fast = fast + [""] * (rows - len(fast))
                mgr = mgr + [""] * (rows - len(mgr))
                pad = max(len(line) for line in fast)
                art = "\n".join(
                    f"[bold cyan]{line.ljust(pad)}[/bold cyan] "
                    f"[bold magenta]{other}[/bold magenta]"
                    for line, other in zip(fast, mgr)
                )
        except Exception:
            art = plain
    return f"{art}\n{tagline}"


def success(message: str | Text, title: str = "Success") -> None:
    console.print(
        Panel(
            _as_text(message, "bold green"),
            title=f"[bold green]✓ {title}[/bold green]",
            border_style="green",
            padding=(0, 1),
        )
    )


def fail(message: str | Text, title: str = "Error", detail: str | None = None) -> None:
    console.print(
        Panel(
            _as_text(message, "bold red"),
            title=f"[bold red]✗ {title}[/bold red]",
            border_style="red",
            padding=(0, 1),
        )
    )
    if detail:
        console.print(
            Panel(
                Syntax(detail, "py", theme="ansi_dark", word_wrap=True),
                title="[dim]traceback[/dim]",
                border_style="dim",
                padding=(0, 1),
            )
        )


def warn(message: str | Text, title: str = "Warning") -> None:
    console.print(
        Panel(
            _as_text(message, "bold yellow"),
            title=f"[bold yellow]⚠ {title}[/bold yellow]",
            border_style="yellow",
            padding=(0, 1),
        )
    )


def notice(message: str | Text, title: str = "Info", border: str = "cyan") -> None:
    console.print(
        Panel(
            _as_text(message, "cyan"),
            title=f"[bold {border}]{title}[/bold {border}]",
            border_style=border,
            padding=(0, 1),
        )
    )


@click.group(
    context_settings={
        "help_option_names": ["-h", "--help"],
    }
)
def cli():
    console.print(banner())
    console.print(Rule("[bold cyan]FastAPI Module Manager[/bold cyan]", style="cyan"))


logger = getLogger(__name__)
logger.addHandler(RichHandler(console=console))


def get_engine():
    return create_async_engine(
        DATABASE_URL
    )

def read_dir(path: Path, file_ext: str | None = None) -> dict:
    buffer_folders: list[tuple[Path, int]] = []
    files_list = {}
    try:
        for idx, i in enumerate(os.listdir(path)):
            if i.startswith(".") or i.startswith("__") or i == Path(__file__).name or i in not_read_dir:
                continue
            if (path / i).is_dir():
                buffer_folders.append((path / i, idx))
            else:
                if not files_list.get(path.name):
                    files_list[path.name] = []
                if not file_ext:
                    files_list[path.name].append(i)
                else:
                    ext = i.split(".")[-1]
                    if ext == file_ext:
                        files_list[path.name].append(i)
                    else:
                        continue

        for folder in buffer_folders:
            files_list[folder[0].name] = read_dir(folder[0], file_ext)

        return files_list

    except Exception as e:
        fail(f"Could not read {path}: {e}")
        return {}


def get_models(
    models_per_dir: dict = {},
    data: dict | None = None,
    father_dir: str | None = None,
) -> dict:
    try:
        if not data:
            data = read_dir(
                MANAGER_PATH.parent.joinpath("core", "models"), file_ext="py"
            )
        for dir in data.keys():
            files_o_dir = data[dir]
            if isinstance(files_o_dir, dict) and len(files_o_dir.keys()) > 0:
                if not father_dir:
                    get_models(models_per_dir, files_o_dir, dir)
                    continue
                get_models(models_per_dir, data=files_o_dir, father_dir=father_dir)
            elif isinstance(files_o_dir, list) and len(files_o_dir) > 0:
                if not models_per_dir.get(father_dir):
                    models_per_dir.setdefault(father_dir, files_o_dir)
                else:
                    models_per_dir[father_dir].extend(files_o_dir)
        return models_per_dir
    except Exception as e:
        fail(f"Could not collect models: {e}")
        return {}


@cli.command()
def info() -> None:
    with console.status("[cyan]🔎 scanning project structure ...[/cyan]", spinner="dots"):
        tree_files: dict = read_dir(MANAGER_PATH.parent)

    project_table = Table(
        title="[bold cyan]Project Structure[/bold cyan]",
        header_style="bold cyan",
        box=box.SIMPLE_HEAVY,
        border_style="magenta",
        expand=False,
    )
    project_table.add_column("Folder", style="bold green", no_wrap=True)
    project_table.add_column("Files", overflow="fold")

    def get_color(f_name: str):
        f_ext = f_name.split(".")[-1] if "." in f_name else "white"
        if f_ext not in styles.keys():
            f_ext = "white"
        return f"[{f_ext}]{f_name}[/{f_ext}]"

    def add_files_to_table(
        files_list: dict, folder: str = "[bold green]root[/bold green]"
    ):
        for key, value in files_list.items():
            if isinstance(value, dict):
                add_files_to_table(value, f"{folder}/{key}")
            else:
                project_table.add_row(folder, ", ".join(map(get_color, value)))

    add_files_to_table(tree_files)

    panel = Panel.fit(
        Padding(project_table, (1, 2)), title="Info", border_style="green"
    )
    console.print(panel)

async def get_groups_and_scopes():
    async with AsyncSession(get_engine()) as session:
        results = await session.exec(
            select(Group)
            .options(
                selectinload(Group.scopes),
                selectinload(Group.users)
            )
            .where(Group.name == "admin")
        )
        results_2 = await session.exec(
            select(Scope)
            .options(
                selectinload(Scope.groups),
                selectinload(Scope.users), #TODO: arreglar el problema con el atributo de usuarios
            )
            .where(Scope.name == "admin")
        )

    return results.first(), results_2.first()

@cli.command()
@click.argument("admin_name", type=str, required=True)
@click.option("--stealthly", type=bool, default=False)
def create_admin_user(admin_name: str, stealthly: bool) -> None:
    intro = Text()
    intro.append("admin: ", style="bold green")
    intro.append(admin_name, style="bold")
    intro.append("  nesesita un email y una password", style="green")
    console.print(
        Panel(intro, title="[cyan]create-admin-user[/cyan]", border_style="cyan")
    )

    email = Prompt.ask(
        "[cyan]ingrese el email (sera verificado)[/cyan]",
        default="admin@admin.com",
        console=console,
    )
    password = Prompt.ask(
        "[cyan]ingrese la password (sera verificada)[/cyan]",
        password=True,
        default="random",
        console=console,
    )

    if password == "random":
        import secrets
        import string

        password = "".join([secrets.choice(string.ascii_letters + string.digits + r"!#$%&'()*+,-./:;<=>?@[\]^_`{|}~]") for _ in range(secrets.choice([8, 16, 24, 36]))])
        console.print(
            Panel(
                Text(f"tu contraseña temporal: {password}", style="bold white"),
                title="[magenta]contraseña temporal[/magenta]",
                border_style="magenta",
            )
        )

    try:
        with console.status(
            "[cyan]🔎 searching groups and scopes ...[/cyan]", spinner="dots"
        ):
            admin_group, admin_scope = run_async(get_groups_and_scopes())
        notice(
            Text.from_markup(
                f"Scopes and Groups founds [bold]{admin_scope}[/bold] and [bold]{admin_group}[/bold] ..."
            ),
            title="Found",
        )

        admin_user = User(name=admin_name, email=email, password=password)
        with console.status("[cyan]👤 creating user ...[/cyan]", spinner="dots2"):
            admin_user.set_password = password
            if not admin_scope:
                admin_scope = Scope(
                    name="admin",
                )
                admin_scope.users.append(admin_user)
            else:
                admin_scope.users.append(admin_user) #TODO: el de aca

            if not admin_group:
                admin_group = Group(
                    name="admin",
                )
                admin_group.scopes.append(admin_scope)
                admin_group.users.append(admin_user)
            else:
                admin_group.users.append(admin_user)

        async def _flush():
            try:
                async with AsyncSession(get_engine()) as session:
                    session.add(admin_user)
                    session.add(admin_scope)
                    session.add(admin_group)
                    await session.commit()
                success(f"Admin: {admin_name} creado con exito ✅")
            except Exception as e:
                fail(
                    f"Admin: {admin_name} no pudo ser creado con exito ❌",
                    detail=traceback.format_exc(),
                )
                return 0

        with console.status("[cyan]🛠️ flushing user ...[/cyan]", spinner="star"):
            run_async(_flush())

    except ValueError as e:
        fail(Text(str(e), style="bold yellow"), title="Value error")
    except Exception as e:
        fail(
            f"Error: {e}",
            title="Unexpected error",
            detail=traceback.format_exc(),
        )


@cli.command()
def create_model() -> None:
    notice(
        Text.from_markup(
            "Launching the [bold magenta]model builder[/bold magenta] TUI.\n"
            "[dim]Use the sidebar to browse models, fill the form and press "
            "[bold]Generate[/bold].[/dim]"
        ),
        title="create-model",
        border="magenta",
    )

    # Palette mirrors the rich CLI: cyan borders/titles, magenta accents,
    # green/yellow/red for success, warning and error feedback.
    theme_module = TTheme(
        name="module",
        primary="#06B6D4",
        secondary="#E879F9",
        accent="#22D3EE",
        background="#1E1E2E",
        surface="#2D2D3F",
        panel="#383850",
        success="#22C55E",
        error="#EF4444",
        warning="#F59E0B",
        variables={
            "block-cursor-background": "#06B6D4",
            "block-cursor-foreground": "#1E1E2E",
            "footer-key-foreground": "#22D3EE",
            "input-selection-background": "#06B6D4 40%",
            "button-focus-text-style": "bold",
        },
    )

    class SideBar(VerticalGroup):
        def compose(self) -> ComposeResult:
            yield Static("📁 Model tree", classes="sidebar_title")
            yield Static(
                "Browse the existing models grouped by folder.",
                classes="sidebar_hint",
            )
            yield VerticalScroll(
                *self._build_collapsibles(),
                id="sidebar_scroll",
            )

        def _build_collapsibles(self):
            structure_module: dict = get_models()
            items = [
                Collapsible(
                    VerticalGroup(
                        *[
                            Static(f"{subkey}", classes="model_item")
                            for subkey in sorted(set(value))
                        ]
                    ),
                    title=f"{key}",
                )
                for key, value in sorted(structure_module.items())
            ]
            if not items:
                return [
                    Static(
                        "No models yet.\nFill the form to generate one.",
                        classes="empty_state",
                    )
                ]
            return items

        async def refresh_sidebar(self) -> None:
            scroll = self.query_one("#sidebar_scroll", VerticalScroll)
            await scroll.remove_children()
            for widget in self._build_collapsibles():
                await scroll.mount(widget)

    class FieldRow(VerticalGroup):
        def __init__(self, field_id: int, **kwargs):
            super().__init__(**kwargs)
            self.field_id = field_id

        def compose(self) -> ComposeResult:
            yield Label(f"Field #{self.field_id}", classes="field_label")
            yield HorizontalGroup(
                Input(
                    placeholder="field name",
                    id=f"field_{self.field_id}_name",
                    classes="name_input",
                ),
                Input(
                    placeholder="default value",
                    id=f"field_{self.field_id}_default",
                    classes="default_input",
                ),
                classes="name_row",
            )
            yield HorizontalGroup(
                Checkbox("nullable", True, id=f"field_{self.field_id}_nullable"),
                Checkbox("primary_key", False, id=f"field_{self.field_id}_primary_key"),
                Checkbox("unique", False, id=f"field_{self.field_id}_unique"),
                Checkbox("index", False, id=f"field_{self.field_id}_index"),
                classes="flag_row",
            )
            yield HorizontalGroup(
                Select(
                    [
                        ("str", "str"),
                        ("int", "int"),
                        ("float", "float"),
                        ("bool", "bool"),
                        ("datetime", "datetime"),
                        ("date", "date"),
                        ("UUID", "UUID"),
                        ("ForeignKey", "ForeignKey"),
                        ("relationship", "relationship"),
                    ],
                    value="str",
                    id=f"field_{self.field_id}_type",
                    allow_blank=False,
                    prompt="Select type",
                ),
                Input(
                    placeholder="max_length",
                    id=f"field_{self.field_id}_max_length",
                    classes="max_length_input",
                ),
                Button(
                    "X",
                    id=f"field_{self.field_id}_remove",
                    variant="error",
                    classes="remove_btn",
                ),
                classes="type_row",
            )

    class Body(HorizontalGroup):
        def on_mount(self):
            self._field_counter = 0

        def compose(self) -> ComposeResult:
            yield SideBar(id="sidebar")
            model_dirs = get_models()
            folder_options = (
                [(d, d) for d in model_dirs.keys()]
                if model_dirs
                else [("base", "base")]
            )
            yield VerticalScroll(
                VerticalGroup(
                    Static("⚡ Model details", classes="panel_title"),
                    Label("Model name", classes="column_label"),
                    Input(
                        placeholder="Model name (e.g. User, Product), tip: snake_case",
                        id="model_name_input",
                    ),
                    Static(
                        id="status_message_fields", content="", classes="hidden"
                    ),
                    HorizontalGroup(
                        VerticalGroup(
                            Label("Target folder", classes="column_label"),
                            Select(
                                folder_options,
                                prompt="Select folder",
                                id="folder_selector",
                                allow_blank=False,
                            ),
                            HorizontalGroup(
                                Button(
                                    "Add Field", id="add_field_btn", variant="primary"
                                ),
                                Button(
                                    "Generate", id="generate_btn", variant="success"
                                ),
                                LoadingIndicator(
                                    id="generate_spinner", classes="busy hidden"
                                ),
                                classes="action_buttons",
                            ),
                        ),
                        VerticalGroup(
                            Label("New folder", classes="column_label"),
                            Input(
                                placeholder="New folder name (e.g. Auth, Products), tip: snake_case",
                                id="new_folder_input",
                            ),
                            Button(
                                "Create Folder",
                                id="create_folder_btn",
                                variant="primary",
                            ),
                            LoadingIndicator(
                                id="folder_spinner", classes="busy hidden"
                            ),
                            Static(id="status_message", content="", classes="hidden"),
                        ),
                        classes="options_row",
                    ),
                    classes="panel",
                    id="model_info_panel",
                ),
                VerticalGroup(
                    Static("⚙ Fields", classes="panel_title"),
                    Static(
                        "Rows with an empty name are ignored.",
                        classes="hint",
                    ),
                    Static(
                        "No fields yet — press [bold]Add Field[/bold] to start.",
                        classes="empty_state",
                        id="fields_empty",
                    ),
                    VerticalGroup(id="fields_container"),
                    classes="panel",
                    id="fields_panel",
                ),
                id="main_content",
            )

        def _get_next_field_id(self) -> int:
            self._field_counter += 1
            return self._field_counter

        async def on_button_pressed(self, event: Button.Pressed) -> None:
            button_id = event.button.id or ""
            if button_id == "add_field_btn":
                self._add_field()
            elif button_id == "generate_btn":
                await self._generate()
            elif button_id == "create_folder_btn":
                await self._create_folder()
            elif button_id.endswith("_remove"):
                parts = button_id.split("_")
                if len(parts) >= 2:
                    try:
                        fid = int(parts[1])
                        self._remove_field(fid)
                    except ValueError:
                        pass

        def _set_status(
            self, widget_id: str, message: str, level: str = "info"
        ) -> None:
            """Show a message next to the field *and* pop a toast notification."""
            try:
                status = self.query_one(widget_id, Static)
            except Exception:
                status = None
            if status is not None:
                status.remove_class(
                    "hidden", "status-error", "status-warning", "status-success"
                )
                status.set_class(True, f"status-{level}")
                status.content = message
            severity = {"error": "error", "warning": "warning"}.get(
                level, "information"
            )
            title = {
                "error": "Error",
                "warning": "Warning",
                "success": "Success",
                "info": "Info",
            }.get(level, "Info")
            try:
                self.app.notify(message, severity=severity, title=title)
            except Exception:
                pass

        def _sync_fields_empty(self) -> None:
            try:
                container = self.query_one("#fields_container", VerticalGroup)
                has_fields = bool(list(container.query(FieldRow)))
                self.query_one("#fields_empty", Static).set_class(
                    has_fields, "hidden"
                )
            except Exception:
                pass

        def _add_field(self) -> None:
            container = self.query_one("#fields_container", VerticalGroup)
            fid = self._get_next_field_id()
            field_row = FieldRow(fid, classes="field_row", id=f"field_row_{fid}")
            container.mount(field_row)
            try:
                self.query_one("#fields_empty", Static).add_class("hidden")
            except Exception:
                pass

        def _remove_field(self, field_id: int) -> None:
            try:
                row = self.query_one(f"#field_row_{field_id}")
                focused = self.app.focused
                if focused is not None and row in focused.ancestors_with_self:
                    # Keep keyboard shortcuts working when the row holding
                    # focus is the one being removed.
                    self.query_one("#add_field_btn", Button).focus()
                row.remove()
            except Exception:
                pass
            self.call_after_refresh(self._sync_fields_empty)

        async def _create_folder(self) -> None:
            folder_input = self.query_one("#new_folder_input", Input)
            folder_name = folder_input.value.strip()

            if not folder_name:
                self._set_status(
                    "#status_message",
                    "[bold yellow]Enter a folder name first[/bold yellow]",
                    "warning",
                )
                return
            if not folder_name.replace("_", "").replace("-", "").isalnum():
                self._set_status(
                    "#status_message",
                    "[bold red]Error: Folder name must be alphanumeric (underscores and hyphens allowed)[/bold red]",
                    "error",
                )
                return

            create_btn = self.query_one("#create_folder_btn", Button)
            spinner = self.query_one("#folder_spinner", LoadingIndicator)
            create_btn.disabled = True
            spinner.remove_class("hidden")
            try:
                new_dir = (
                    MANAGER_PATH.parent / "core" / "models" / folder_name
                )
                if new_dir.exists():
                    self._set_status(
                        "#status_message",
                        f"[bold yellow]Folder '{folder_name}' already exists[/bold yellow]",
                        "warning",
                    )
                    return
                else:
                    new_dir.mkdir(parents=True, exist_ok=True)
                    async with await open_file(new_dir / "__init__.py", "w") as f:
                        await f.write("#Blank File")
                    async with await open_file(new_dir / "blank.py", "w") as f:
                        await f.write(
                            "#Blank File\n delete this file and replace with your model code generated by the manager"
                        )
                    self._set_status(
                        "#status_message",
                        f"[bold green]Folder '{folder_name}' created![/bold green]",
                        "success",
                    )

                folder_selector = self.query_one("#folder_selector", Select)

                model_dirs = get_models()
                all_folders = set(model_dirs.keys())
                all_folders.add(folder_name)

                new_options = [(f, f) for f in sorted(all_folders)]
                folder_selector.set_options(new_options)
                folder_selector.value = folder_name

                try:
                    sidebar = self.app.query_one(SideBar)
                    await sidebar.refresh_sidebar()
                except Exception:
                    pass

                folder_input.value = ""
            finally:
                create_btn.disabled = False
                spinner.add_class("hidden")

        def _collect_fields(self) -> dict:
            container = self.query_one("#fields_container", VerticalGroup)
            fields = {}
            for row in container.query(FieldRow):
                fid = row.field_id
                try:
                    name_widget = self.query_one(f"#field_{fid}_name", Input)
                    type_widget = self.query_one(f"#field_{fid}_type", Select)
                    max_len_widget = self.query_one(f"#field_{fid}_max_length", Input)
                    nullable_widget = self.query_one(f"#field_{fid}_nullable", Checkbox)
                    pk_widget = self.query_one(f"#field_{fid}_primary_key", Checkbox)
                    unique_widget = self.query_one(f"#field_{fid}_unique", Checkbox)
                    index_widget = self.query_one(f"#field_{fid}_index", Checkbox)
                    default_widget = self.query_one(f"#field_{fid}_default", Input)
                except Exception:
                    continue

                field_name = name_widget.value.strip()
                if not field_name:
                    continue

                field_data = {}
                field_type = type_widget.value
                if field_type:
                    field_data["type"] = str(field_type)

                if pk_widget.value:
                    field_data["primary_key"] = True
                if nullable_widget.value:
                    field_data["nullable"] = True
                if unique_widget.value:
                    field_data["unique"] = True
                if index_widget.value:
                    field_data["index"] = True

                max_len_val = max_len_widget.value.strip()
                if max_len_val:
                    try:
                        field_data["max_length"] = int(max_len_val)
                    except ValueError:
                        pass

                default_val = default_widget.value.strip()
                if default_val:
                    field_data["default"] = default_val

                fields[field_name] = field_data
            return fields

        async def _generate(self) -> None:
            generate_btn = self.query_one("#generate_btn", Button)
            spinner = self.query_one("#generate_spinner", LoadingIndicator)
            generate_btn.disabled = True
            spinner.remove_class("hidden")
            try:
                model_name_widget = self.query_one("#model_name_input", Input)
                model_name = model_name_widget.value.strip()
                if not model_name:
                    self._set_status(
                        "#status_message_fields",
                        "[bold red]Error: Model name is required[/bold red]",
                        "error",
                    )
                    return
                table_name = model_name.lower()
                model_name = model_name.lower().capitalize()
                while True:
                    chars = model_name.find("_")
                    if chars == -1:
                        break
                    model_name = (
                        model_name[:chars] + model_name[chars + 1 :].capitalize()
                    )
                model_name = model_name.replace("_", " ")

                folder_widget = self.query_one("#folder_selector", Select)
                selected_folder = folder_widget.value
                if not selected_folder:
                    self._set_status(
                        "#status_message_fields",
                        "[bold red]Error: Please select a target folder[/bold red]",
                        "error",
                    )
                    return

                fields = self._collect_fields()
                if not fields:
                    self._set_status(
                        "#status_message_fields",
                        "[bold red]Error: At least one field is required[/bold red]",
                        "error",
                    )
                    return

                # Load and render Mako template
                template_path = MANAGER_PATH / "templates" / "model_template.mako"
                if not template_path.exists():
                    self._set_status(
                        "#status_message_fields",
                        f"[bold red]Error: Template not found at {template_path}[/bold red]",
                        "error",
                    )
                    return

                template = Template(filename=str(template_path))
                rendered_code = template.render(
                    model_name=model_name,
                    table_name=table_name,
                    fields=fields,
                )

                output_dir: Path = MANAGER_PATH.parent.joinpath(
                    "core", "models", selected_folder
                )

                output_dir.mkdir(parents=True, exist_ok=True)
                output_file = output_dir / f"{table_name}.py"
                with open(output_file, "w") as f:
                    f.write(rendered_code)

                self._set_status(
                    "#status_message_fields",
                    f"[bold green]Model {model_name} generated successfully[/bold green]",
                    "success",
                )

                try:
                    sidebar = self.app.query_one(SideBar)
                    await sidebar.refresh_sidebar()
                except Exception:
                    pass
            finally:
                generate_btn.disabled = False
                spinner.add_class("hidden")

    class CreateModelForm(App):
        CSS = """
        /* ===== Shell / banner ===== */
        #banner {
            height: auto;
            width: 100%;
            padding: 1 2;
            background: $surface;
            color: $text;
        }
        #main_content_container {
            height: 1fr;
        }
        .hidden {
            display: none;
        }

        /* ===== Sidebar ===== */
        #sidebar {
            width: 26%;
            min-width: 18;
            max-width: 32;
            height: 1fr;
            background: $surface;
            border-right: tall $secondary;
            padding: 0 1;
        }
        #sidebar_scroll {
            height: 1fr;
            background: $surface;
        }
        .sidebar_title {
            width: 1fr;
            padding: 1 0 0 0;
            text-align: left;
            text-style: bold;
            color: $secondary;
            border-bottom: solid $accent;
        }
        .sidebar_hint {
            width: 1fr;
            padding: 1 0;
            text-align: left;
            color: $text-muted;
        }
        .model_item {
            width: 1fr;
            padding: 0 1;
            text-align: left;
            color: $text-muted;
        }
        .model_item:hover {
            background: $panel;
            color: $text;
        }
        .empty_state {
            width: 1fr;
            padding: 1 0;
            text-align: left;
            text-style: italic;
            color: $text-muted;
        }
        Collapsible {
            background: $surface;
            border-top: hkey $panel;
        }
        Collapsible CollapsibleTitle {
            text-style: bold;
            color: $text;
        }
        Collapsible CollapsibleTitle:hover {
            background: $panel;
            color: $primary;
        }
        Collapsible CollapsibleTitle:focus {
            background: $primary;
            color: $background;
            text-style: bold;
        }

        /* ===== Main content / panels ===== */
        #main_content {
            width: 1fr;
            padding: 0 1;
            background: $background;
        }
        .panel {
            width: 1fr;
            height: auto;
            margin: 1 0;
            padding: 1;
            border: tall $secondary;
            background: $background;
        }
        .panel_title {
            width: 1fr;
            padding: 0 1;
            margin-bottom: 1;
            text-align: left;
            text-style: bold;
            color: $secondary;
            background: $panel;
        }
        .hint {
            width: 1fr;
            padding: 0 1;
            text-align: left;
            color: $text-muted;
        }
        #model_name_input {
            width: 1fr;
            margin: 0 0 1 0;
        }
        .options_row {
            width: 1fr;
            height: auto;
            margin: 1 0;
        }
        .option_column {
            width: 1fr;
            min-width: 18;
            padding-right: 1;
        }
        .column_label {
            width: 1fr;
            padding: 0 1;
            text-align: left;
            text-style: bold;
            color: $secondary;
        }
        .option_column Input,
        .option_column Select {
            width: 1fr;
        }
        #folder_selector {
            width: 1fr;
        }
        #new_folder_input {
            width: 1fr;
        }
        #create_folder_btn {
            width: 1fr;
        }
        .action_buttons {
            width: 1fr;
            height: 3;
            margin: 1 0;
        }
        #add_field_btn {
            margin-right: 1;
        }
        .busy {
            width: auto;
            height: 3;
            margin-left: 1;
        }
        #folder_spinner {
            margin-left: 0;
        }

        /* ===== Status messages ===== */
        #status_message,
        #status_message_fields {
            width: 1fr;
            height: auto;
            margin: 1 0;
            padding: 0 1;
            text-align: left;
            border-left: tall $panel;
        }
        .status-error {
            border-left: tall $error;
        }
        .status-warning {
            border-left: tall $warning;
        }
        .status-success {
            border-left: tall $success;
        }

        /* ===== Fields ===== */
        #fields_container {
            width: 1fr;
            height: auto;
        }
        .field_row {
            width: 1fr;
            height: auto;
            margin: 1 0;
            padding: 1;
            border: tall $accent;
            background: $surface;
        }
        .field_label {
            width: 1fr;
            padding: 0 0 1 0;
            text-align: left;
            text-style: bold;
            color: $secondary;
        }
        .name_row {
            width: 1fr;
            height: 3;
        }
        .name_row Input {
            width: 1fr;
            min-width: 10;
        }
        .name_row .default_input {
            width: 16;
            min-width: 10;
        }
        .flag_row {
            width: 1fr;
            height: 3;
            margin-top: 1;
        }
        .flag_row Checkbox {
            width: 1fr;
        }
        .type_row {
            width: 1fr;
            height: 3;
        }
        .type_row Select {
            width: 1fr;
            min-width: 16;
        }
        .type_row .max_length_input {
            width: 14;
            min-width: 12;
        }
        /* Button needs border (2) + line-pad (2) + 1 cell for "X";
           anything smaller makes Textual compute a 0-cell text area
           and crash in rich's chop_cells. */
        .type_row .remove_btn {
            width: 6;
            min-width: 6;
        }

        /* ===== Inputs / selects / buttons ===== */
        Input {
            background: $surface;
            border: tall $panel;
            padding: 0 1;
        }
        Input:focus {
            border: tall $accent;
            background: $background;
        }
        Select > SelectCurrent {
            border: tall $panel;
            background: $surface;
        }
        Select:focus > SelectCurrent {
            border: tall $accent;
        }
        Button:focus {
            border: tall $accent;
            text-style: bold;
        }
        """

        BINDINGS = [
            Binding(
                "ctrl+q",
                "quit",
                "Quit",
                show=True,
                priority=True,
                tooltip="Quit the TUI",
            ),
            Binding("ctrl+c", "help_quit", show=False, system=True),
            Binding(
                "ctrl+n",
                "add_field",
                "Add field",
                tooltip="Append a new field row",
            ),
            Binding(
                "ctrl+b",
                "toggle_sidebar",
                "Sidebar",
                tooltip="Show or hide the model sidebar",
            ),
        ]

        def on_mount(self):
            self.register_theme(theme_module)
            self.theme = "module"
            self.title = "⚡ FastAPI Module Manager"
            self.sub_title = "create-model • model builder"
            self._refresh_banner()

        def compose(self):
            yield Header(show_clock=True)
            yield Static(id="banner")
            yield Body(id="main_content_container")
            yield Footer()

        def _refresh_banner(self, width: int | None = None, height: int | None = None) -> None:
            try:
                if width is None or height is None:
                    width, height = self.size.width, self.size.height
                self.query_one("#banner", Static).update(
                    tui_banner(width, height)
                )
            except Exception:
                pass

        def on_resize(self, event: events.Resize) -> None:
            # event.size is authoritative here; self.size can still hold
            # the previous dimensions while the resize is being handled.
            self._refresh_banner(event.size.width, event.size.height)

        def on_key(self, event: events.Key):
            pass

        def action_add_field(self) -> None:
            self.query_one(Body)._add_field()

        def action_toggle_sidebar(self) -> None:
            sidebar = self.query_one(SideBar)
            sidebar.visible = not sidebar.visible

    form_app = CreateModelForm()
    form_app.run()

#TODO: crear comando para crear routers completos de CRUD


@cli.command()
@click.option("--host", type=str, default="0.0.0.0")
@click.option("--port", type=int, default=8000)
@click.option("--doc", type=str, default="./docker-compose.yml")
@click.option("--loop", type=click.Choice(["uvloop", "asyncio"]), default="asyncio")
@click.option(
    "--celery-log-level", type=str, default="info", help="Log level for celery"
)
@click.option(
    "--celery-concurrency", type=int, default=1, help="Concurrency for celery"
)
def run_server(
    host: str,
    port: int,
    doc: str,
    loop: str,
    celery_log_level: str,
    celery_concurrency: int,
) -> None:
    console.print(Rule("[bold cyan]run-server[/bold cyan]", style="cyan"))
    try:
        if doc:
            with Progress(
                SpinnerColumn(),
                TextColumn("[bold blue]{task.description}[/bold blue]"),
                TimeElapsedColumn(),
                console=console,
                transient=True,
            ) as progress:
                task_id = progress.add_task("Starting docker ...", total=None)

                start_with_docker_result = subprocess.run(
                    [
                        "docker",
                        "compose",
                        "up",
                        "--build",
                    ],
                    cwd=MANAGER_PATH.parent,
                    stdout=subprocess.PIPE,
                )
                if start_with_docker_result.returncode != 0:
                    progress.update(
                        task_id, description="[bold red]Failed to start docker[/bold red]"
                    )
                    raise subprocess.CalledProcessError(
                        start_with_docker_result.returncode,
                        start_with_docker_result.args,
                        start_with_docker_result.stdout,
                        start_with_docker_result.stderr,
                    )

                progress.update(
                    task_id,
                    description="[bold green]Docker started successfully[/bold green]",
                )

            url = Text()
            url.append("http://", style="bold cyan")
            url.append(f"{os.environ.get('SERVER_HOST')}", style="bold yellow")
            url.append(":", style="bold cyan")
            url.append(f"{os.environ.get('SERVER_PORT')}", style="bold yellow")
            console.print(
                Panel(
                    Text.from_markup(
                        "[bold green]Docker started successfully[/bold green]\n"
                    )
                    + url,
                    title="[bold green]✓ Success[/bold green]",
                    border_style="green",
                )
            )

        else:
            with Progress(
                SpinnerColumn(),
                TextColumn("[bold blue]{task.description}[/bold blue]"),
                TimeElapsedColumn(),
                console=console,
                transient=True,
            ) as progress:
                task_id = progress.add_task("Starting celery ...", total=None)

                start_celery_result = subprocess.Popen(
                    [
                        "celery",
                        "-A",
                        "core.tasks.base.main:make",
                        "worker",
                        f"--loglevel={celery_log_level}",
                        f"--concurrency={celery_concurrency}",
                    ],
                    # capture_output=True,
                    stdout=subprocess.PIPE,
                )
                celery_output = start_celery_result.stdout.read().decode("utf-8")
                console.print(
                    Panel(
                        _as_text(celery_output or "(no output)", "dim"),
                        title="[dim]celery result[/dim]",
                        border_style="dim",
                    )
                )

                if start_celery_result.wait() == 0:
                    progress.update(task_id, description="Starting uvicorn ...")
                    start_server_result = subprocess.run(
                        [
                            "uvicorn",
                            "server.main:app",
                            "--host",
                            f"{host}",
                            "--port",
                            f"{port}",
                            f"--loop",
                            f"{loop}",
                        ],
                        cwd=MANAGER_PATH.parent,
                        # stdin=start_celery_result.stdout,
                        # capture_output=True,
                        check=True,
                        stdout=subprocess.PIPE,
                        shell=True,
                    )
                    if start_server_result.returncode != 0:
                        warn(
                            "Failed to start\nsecure your self to have the dependencies",
                            title="Server",
                        )
                else:
                    progress.update(
                        task_id, description="[bold red]Celery Error[/bold red]"
                    )
                    start_celery_result.kill()
                    fail(
                        "Celery Error and Server",
                        title="Celery",
                        detail=None,
                    )

    except KeyboardInterrupt:
        warn("Stop Server", title="Stopped")

    except Exception as e:
        fail(
            f"Error while starting the server: {e}",
            title="run-server",
            detail=traceback.format_exc(),
        )
#TODO: reconsiderar esta funcion

def _run():
    cli()

if __name__ == "__main__":
    _run()
