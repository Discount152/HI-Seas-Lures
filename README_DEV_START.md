# Dev startup (PowerShell)

One-command local dev: prerequisites, containers, migrations, server, browser.

## Prerequisites

- **PowerShell 5.1+** (Windows)
- **Poetry** – [install](https://python-poetry.org/docs/#installation) or: `winget install Python.Python.3.12` then `pip install poetry`
- **Docker Desktop** – if you use Postgres or any compose file: [install](https://docs.docker.com/desktop/install-windows-install/) or `winget install Docker.DockerDesktop`

Optional: **Cursor** (for `-OpenCursor`).

## Compose-first behavior

If **any** compose file exists at repo root (`compose.yml`, `docker-compose.yml`, etc.), the script **always** starts it (unless you pass `-SkipContainers`). It does not only start compose when `DATABASE_URL` is Postgres on localhost. If your `DATABASE_URL` uses a **service name** (e.g. `postgres://user:pass@postgres:5432/db`), the script requires that your compose file maps the Postgres port (e.g. `ports: ["5432:5432"]`) so Django on the host can connect to `127.0.0.1:5432`.

## First run

1. Open PowerShell at the **repo root** (where `pyproject.toml` and `start_project.ps1` are).
2. If scripts are blocked:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
   ```
3. Set **DATABASE_URL** in `.env`:
   - **SQLite (no DB server):** `DATABASE_URL=sqlite:///db.sqlite3`
   - **Postgres:** `DATABASE_URL=postgresql://user:password@127.0.0.1:5432/dbname`  
   If `DATABASE_URL` is missing or empty, the script **stops** and tells you exactly what to set (no silent default). To have it set SQLite for you, run: `.\start_project.ps1 -UseSqliteDefault`
4. Run:
   ```powershell
   .\start_project.ps1
   ```
5. The script will:
   - Ensure `.env` exists (copy from `.env.example` if needed).
   - If a compose file exists, start it first (and wait for Postgres using the **port from DATABASE_URL**).
   - If no compose exists but Postgres on localhost is in `.env`, generate `compose.generated.yml` and start it (Postgres **password required** in `DATABASE_URL`).
   - Start Docker Desktop if needed (and wait until it’s ready).
   - Run `poetry install` only when you pass `-Install`.
   - Run `poetry run python manage.py migrate` (unless `-NoMigrate`).
   - Pick a free port (or use `-Port <port>`) and start the Django server (in a **new** window by default).
   - Open the browser and optionally Cursor with `-OpenCursor`.
   - **stop_project.ps1** can stop both the Django server (by PID) and the compose stack.

## Daily run

From repo root:

```powershell
.\start_project.ps1
```

Or double‑click `start_project.cmd` (it calls the PowerShell script).

If the server is already running, the script will use the next free port (e.g. 8001). Close the extra server window if you don’t want two instances.

## Flags

| Flag               | Effect |
|--------------------|--------|
| `-UseSqliteDefault`| When `DATABASE_URL` is missing/empty, set it to `sqlite:///db.sqlite3` (otherwise script stops with options). |
| `-SkipContainers`  | Do not start any compose stack (use when DB is remote or already running). |
| `-Port <port>`     | Override server port (default 8000). Use when default is in use. |
| `-AutoInstall`     | If Docker or Poetry is missing, try to install via `winget` (when available). |
| `-OpenCursor`      | Open Cursor at repo root after starting. |
| `-NoBrowser`       | Do not open the browser. |
| `-NoMigrate`       | Skip `manage.py migrate`. |
| `-Install`         | Run `poetry install` before starting. |
| `-Force`           | Restart containers (`compose down` then `up`) before starting the server. |
| `-NoDetach`        | Run the Django server in the **current** window (default: new window). |

Examples:

```powershell
.\start_project.ps1 -UseSqliteDefault
.\start_project.ps1 -Port 8001
.\start_project.ps1 -SkipContainers
.\start_project.ps1 -NoDetach -NoBrowser
.\start_project.ps1 -Force
.\start_project.ps1 -OpenCursor -Install
```

## Stopping

Run:

```powershell
.\stop_project.ps1
```

This will:
- **Stop the Django server** if it was started in a separate window (using the stored PID).
- **Stop the compose stack** only if `start_project.ps1` actually started it (state is in `.start_project_state.json`).

Use `-Purge` to remove volumes when stopping containers:

```powershell
.\stop_project.ps1 -Purge
```

## Troubleshooting

### Script execution is disabled

Run once in PowerShell (as your user):

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Then run `.\start_project.ps1` again.

### “Run from repo root or fix repo layout”

Run the script from the folder that contains `pyproject.toml` and `start_project.ps1`. If you open PowerShell elsewhere, `cd` to the repo root first.

### Docker not running / “Docker is not reachable”

- Start **Docker Desktop** from the Start menu and wait until it’s fully up.
- If Docker isn’t installed: install it, or run with `-AutoInstall` when `winget` is available:  
  `.\start_project.ps1 -AutoInstall`

### Port 8000 (or 5432) already in use

- **8000:** The script will try 8001, 8002, … and print the URL it uses. Free a port or run with `-Port <port>` (e.g. `.\start_project.ps1 -Port 8001`).
- **5432:** Postgres readiness uses the **port from DATABASE_URL**. If your URL uses `:5433` or a different host port, the script checks that port. Ensure your compose file maps that port (e.g. `5433:5432`).

### Missing .env / DATABASE_URL

- If `.env` is missing and `.env.example` exists, the script copies it and tells you to fill in `SECRET_KEY` and `DATABASE_URL`.
- If `DATABASE_URL` is missing or empty, the script **stops** and prints exactly what to set (no silent default):
  - Set `DATABASE_URL=sqlite:///db.sqlite3` for no DB server, or
  - Set `DATABASE_URL=postgres://user:password@host:port/dbname` and ensure Docker/compose is configured.
- To have the script set SQLite for you: `.\start_project.ps1 -UseSqliteDefault`
- For generated Postgres compose, **password is required** in `DATABASE_URL`; the script will not guess.

### Migrations fail / “database is running”

- **Postgres:** Ensure Docker (and the Postgres container) is running. Use `.\stop_project.ps1` then `.\start_project.ps1` to restart containers. Check: `docker compose -f compose.generated.yml ps` (or your compose file).
- **SQLite:** Ensure the repo is writable so `db.sqlite3` can be created.
- Retry with migrations: `.\start_project.ps1` (the script retries migrate a few times).

### Root URL returns 404

The script still considers the server “up” if it gets any HTTP response (including 404). Add a route for `/` in `store/urls.py` (e.g. `path("", views.home, name="home")`) if you want a homepage.

### Logs

Startup and stop actions are appended to:

```text
.\logs\startup.log
```

State for `stop_project.ps1` is stored in:

```text
.start_project_state.json
```

(Contains: `ServerPid` if the server was started in a new window, `ComposeFile` and `ContainersStarted` so only the stack that `start_project.ps1` started is stopped.)
