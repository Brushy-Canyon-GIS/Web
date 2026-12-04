# Development Environment Setup

## Prerequisites
The following software is assumed to already be installed
 - IDE of your choosing
 - Python
 - NPM
 - Docker/Docker Desktop

## Supabase
This project uses Supabase as its Backend as a Service (BaaS)
It is deployed on a live instance on Supabase servers, but for testing and development it is strongly encouraged to utilize a local Docker setup
 1. Make sure docker is running
 2. `npm install supabase` (This will install it via docker)
 3. In the supabase folder, upload a seed.sql database dump from the live database (See supabase/Readme.md for instructions on getting creating this file)
    1. This database dump only needs the public schema
    2. This seed.sql file is also a good file to modify if you want to test parts of the DB (new users, new table, etc)
 4. `npx supabase start`
 5. `npx supabase db reset` (Run this any time the seed file changes)

 ### Setting Up .env files
 1. `cd backend`
 2. Create a .env file with 2 lines
    1. DATABASE_URL=[Postgres URL for either live Supabase or your local Supabase] (It will look something like this and may contain a password: postgresql://postgres:postgres@127.0.0.1:54322/postgres)
    2. TILE_VERSION=3
3. `cd ../frontend`
4. Create a .env.local file with 2 lines (This info can be found using `npx supabase supabase status`)
    1. VITE_SUPABASE_URL=http://127.0.0.1:54321 (May change depending on your Supabase setup)
    2. VITE_SUPABASE_ANON_KEY=sb_publishable_[Your Key]

 ## Backend - FAST API code
 ### Setting up the Virtual Environment (Only Once)
  1. `cd backend`
  2. `python3 -m venv venv`
  3. `source venv/bin/activate` (On Windows: `venv\Scripts\activate`)
  4. `pip install -r ../requirements.txt`

### Starting the backend
**On Mac/Linux:**
1. `cd backend`
2. `source venv/bin/activate` - activate the virtual environment
3. `uvicorn app.main:app --reload` - start the server

**On Windows:**
1. `cd backend`
2. `venv\Scripts\activate` - activate the virtual environment
3. `uvicorn app.main:app --reload` - start the server

The backend will be available at http://localhost:8000 

**Important!!!!!!! The database is not accessible on mines wifi so please use your personal hotspot**

### To run unit tests
```bash
cd backend
source venv/bin/activate  # On Windows: venv\Scripts\activate
python -m pytest tests/ -v
```

**API Documentation:** http://localhost:8000/docs

## Frontend - React + Vite code

To start the frontend 
1. `cd frontend`
2. `npm run dev`

## Notes (Existed in the previous Readme, should probably be deleted before merging to production)

The data is coming from the supabase database and I will give you guys access once I get your email IDs

right now I have only stored the Atlas maps json but we will store all of them eventually 

No need of developing the authentication flow manually because has it in build we just have to use it