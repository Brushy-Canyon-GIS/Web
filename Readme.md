# GAIA Platform / Outcrop Analog Project

This is a web app for exploring geologic data starting from an interactive map. The repository has three parts:

1. **backend/** - FastAPI (Python) API that serves geologic data.
2. **frontend/** - React + Vite (TypeScript) web app using Mapbox for the map.
3. **supabase/** - local Supabase (Postgres + PostGIS) configuration and migrations, run through the Supabase CLI and Docker.

The data lives in a Supabase Postgres database (with PostGIS). The backend reads from it to serve the map layers, and the frontend talks to Supabase directly for authentication and the admin panel. A live instance runs on Supabase's servers, but for development you run your own copy locally in Docker.

---

## Running the Project Day to Day

Once you have finished the [first-time setup](#first-time-setup) below, starting the project takes three terminals, one per service. Docker must be running first.

**1. Database** (from the repo root):

```
npx supabase start
```

**2. Backend** (from `backend/`):

| Windows (PowerShell) | Mac / Linux |
|---|---|
| `venv\Scripts\activate` | `source venv/bin/activate` |

then:

```
uvicorn app.main:app --reload
```

**3. Frontend** (from `frontend/`):

```
npm run dev
```

### Where to Find the Addresses of Different Local Pieces

The addresses can differ between machines and operating systems, so read them from the tool that starts each piece instead of copying them from this file.

| Piece | Where to Look |
|---|---|
| Supabase API URL, database URL, Studio URL, and the keys | Run `npx supabase status` (from the repo root) at any time. It reprints everything that `start` showed. |
| Backend API | The `Uvicorn running on ...` line in the backend terminal. The interactive docs are the same address plus `/docs`. |
| Frontend | The `Local:` line in the frontend terminal. |

### Additional Everyday Commands

Run these from the repo root:

```
npx supabase stop               # stop the containers, keep your local data
npx supabase db reset           # rebuild the database from the migrations and seed.sql (wipes local data)
npx supabase stop --no-backup   # stop and delete the local data
```

- Run `db reset` after pulling new migrations or when `seed.sql` changes.
- Backend tests (from `backend/`, with the virtual environment active): `python -m pytest tests/ -v`
- Restart `uvicorn` after changing `backend/.env`, and restart `npm run dev` after changing any frontend env file. Both are only read at startup.

### If Something Goes Wrong

- **`npx supabase` fails or cannot reach Docker:** Docker is not running. Start it, wait until it reports that it is running, and try again.
- **`npx supabase start` fails with a "port is already allocated" or "address already in use" error:** run `npx supabase stop`, then `npx supabase start` again. This usually clears stale port forwards. If it keeps failing, restart Docker.
- **The backend cannot connect to the database:** check that `npx supabase status` shows the database running and that `DATABASE_URL` in `backend/.env` matches the database URL it prints. If you point `DATABASE_URL` at the hosted Supabase database instead, it is not reachable on the Mines wifi, so use a personal hotspot.

---

## First Time Setup

These steps are the same on Windows, Mac and Linux unless a specific step says otherwise. On Windows everything runs natively in PowerShell, so you do not need WSL or a Linux shell.

### Prerequisites

- **Git**
- **Docker**, installed and **running**. On Windows and Mac, Docker Desktop. On Linux, Docker Engine or Docker Desktop. Check with `docker info`.
- **Node.js 20 or later** (`node -v`), which includes `npm` and `npx`
- **Python 3** (Windows: `py --version`, Mac/Linux: `python3 --version`). 3.12 or 3.13 works best. 3.14 works if using the pygame workaround in step 4.
- A copy of **`seed.sql`**, the database dump (see step 1). It is not in git (large, and it will eventually hold private data). Do not commit it.
- An IDE or editor of your choice.

### 1. Get the Code and the Seed File

Clone the repo and check out your branch. Put `seed.sql` in the `supabase/` folder (`supabase/seed.sql`). It is already gitignored.

> **TODO (Aidan):** Add instructions here for generating `seed.sql` or point to `supabase/Readme.md` if you prefer. Until then, get a copy of `seed.sql` from the shared team folder.

`seed.sql` is also a good file to edit if you want to test parts of the database (new users, new tables, and so on).

> **TODO (Aidan):** Remove or relocate the following step if your documentation will cover it.

Open `supabase/seed.sql`, find the line `CREATE SCHEMA public;` (it is around line 27), and change it to:

```sql
CREATE SCHEMA IF NOT EXISTS public;
```

The local database already has a `public` schema, so without this change `db reset` stops with `schema "public" already exists`.

### 2. Supabase Configuration

`supabase/config.toml` and `supabase/migrations/` are in the repo. The migrations enable PostGIS (`..._setup_postgis.sql`) and create the tables needed for new functionality (e.g. `..._rbac_roles.sql`).

`config.toml` already has `enabled = false` under `[analytics]`. Leaving it that way is recommended. **On Windows**, the Supabase Analytics container needs Docker's TCP socket exposed, which is why it is off by default. Mac and Linux do not have this restriction, but there is generally no need to turn it on for local development.

### 3. Start the Local Database

Run these from the repo root. Docker must be running.

```
npx supabase start
npx supabase db reset
npx supabase status
```

- The first time you run `npx supabase`, npm may ask whether to install the `supabase` package. Answer yes. This way you do not have to run an install command separately.
- `start` downloads images the first time (several minutes) and then prints the local URLs and keys.
- `db reset` runs the migrations and then loads `seed.sql`.
- `status` prints the URLs and the **Publishable Key** (called the anon key in older versions of the CLI) again whenever you need them.

To check it worked: open the Studio URL that `status` prints, go to **Table Editor**, and look at the `public` tables. You should see data tables such as `fan_geology` or `profiles`.

### 4. Backend

Create `backend/.env` (gitignored) with this content:

```
DATABASE_URL=<the database URL printed by `npx supabase status`>
ENABLE_CORS=1
```

`ENABLE_CORS=1` is needed for local development. In production nginx adds the CORS headers, and the app's own CORS middleware is off so the browser does not get the header twice. Locally there is no nginx, so this flag turns the middleware on.

> **TODO (Aidan):** this was my understanding of TILE_VERSION (I'm not using it), but if it is needed for Linux, make that clearer.

`TILE_VERSION` is an optional extra line. It is the version number in the raster tile URLs and defaults to `1`. Set it (for example `TILE_VERSION=3`) only if you need to bypass cached tiles.

Then, from `backend/`, create the virtual environment, install the dependencies, and start the server:

**Windows (PowerShell):**

```powershell
py -m venv venv
venv\Scripts\activate
pip install -r ..\requirements.txt
uvicorn app.main:app --reload
```

**Mac / Linux:**

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r ../requirements.txt
uvicorn app.main:app --reload
```

The API address is on the `Uvicorn running on ...` line, and the interactive docs are at that address plus `/docs`. You only create the virtual environment once. After that, just activate it each time.

**If pip fails on pygame.** `requirements.txt` lists `pygame==2.6.1`, but the code does not actually import it. On Python 3.14 there is no prebuilt wheel, so pip tries to compile it and fails. Install everything else instead:

Windows (PowerShell):

```powershell
(Get-Content ..\requirements.txt) -notmatch '^pygame' | Set-Content $env:TEMP\req-nopygame.txt
pip install -r $env:TEMP\req-nopygame.txt
```

Mac / Linux:

```bash
grep -v '^pygame' ../requirements.txt > /tmp/req-nopygame.txt
pip install -r /tmp/req-nopygame.txt
```

### 5. Frontend

Create `frontend/.env.local` (gitignored) with this content:

```
VITE_SUPABASE_URL=<the API URL printed by `npx supabase status`>
VITE_SUPABASE_ANON_KEY=<the Publishable key printed by `npx supabase status`>
VITE_MAPBOX_TOKEN=<a Mapbox public token, starts with pk.>
VITE_MAPBOX_STYLE=mapbox://styles/mapbox/streets-v11
```

`frontend/.env.development` already sets `VITE_API_URL` for the local backend, so leave it alone. Then, from `frontend/`:

```
npm install
npm run dev
```

Open the address on the `Local:` line that Vite prints. Restart `npm run dev` after any change to an env file.

**Mapbox token and map style:** The map needs a public (`pk.`) token in `VITE_MAPBOX_TOKEN`. You can acquire this by creating a free account on Mapbox.com and grabbing the "Default public token" from your account page. By default `Map.tsx` uses the production style, `mapbox://styles/mapbox/standard-satellite`, which is made of satellite image (raster) tiles. A free Mapbox account's default public token is usage-limited so a satellite style won't work when using it. Vector styles still work with the same token.

To develop without the production token, keep the optional `VITE_MAPBOX_STYLE` line in `frontend/.env.local` (shown above):

```
VITE_MAPBOX_STYLE=mapbox://styles/mapbox/streets-v11
```

`Map.tsx` reads it as `import.meta.env.VITE_MAPBOX_STYLE ?? "mapbox://styles/mapbox/standard-satellite"`. When the variable is not set, which is the case for the production build and for anyone with the production token, the satellite style is used. Do not set it to an empty value, because an empty string does not trigger the fallback; delete the line instead. `streets-v12` also works.

If you have the production Mapbox token, put it in `VITE_MAPBOX_TOKEN` and leave `VITE_MAPBOX_STYLE` out. Ask whoever builds the production frontend for it, and if it is restricted to the production URL, `localhost` must be added to its allowed URLs. The production build environment must never set `VITE_MAPBOX_STYLE`.

### 6. Check that everything works

1. The backend's `/docs` page loads.
2. The site appears at the frontend address and functions as normal.

> **TODO (Jesse):** Once access control is enabled, add instructions here to get your account added as an admin so you can access the admin panel. This will involve creating an admins Organization and using that access code to sign up.

From here on, use [Running the project day to day](#running-the-project-day-to-day).

## Legacy Instructions

> **TODO (Chris/Jesse):** Figure out what parts of these are still relevant and remove or adjust this section as necessary.

**Important!!!!!!! The database is not accessible on mines wifi so please use your personal hotspot**

The data is coming from the supabase database and I will give you guys access once I get your email IDs

Right now I have only stored the Atlas maps json but we will store all of them eventually

No need of developing the authentication flow manually because has it in build we just have to use it