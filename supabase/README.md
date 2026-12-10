# Supabase README

## Creating seed.sql (For local Supabase setup)

Disclaimer: There may be other methods of accomplishing a backup of the live DB to get a seed.sql, this is just one verified method

### Prerequisites  
 - DBeaver (Database/SQL viewing application)
 - Live DB Password 
    - On live EC2, password lives in /home/ubuntu/geology-backend/backend/.env
        - See `backend/README.md` for instruction on how to SSH into the live EC2
    - DATABASE_URL=postgresql://postgres.iwyygcmgtjrclhyykapf:`<password>`@aws-1-us-east-1.pooler.supabase.com:6543/postgres

### Seed.sql
1. In DBeaver, click the + button in the top left to create a New Database Connection
2. Select PostgreSQL > Next > standard driver > Next > 
    - Connect by: Host
    - Host: aws-1-us-east-1.pooler.supabase.com
    - Port: 5432
    - Databse: Postgres
    - Authentication: Username/password
    - Username: postgres.iwyygcmgtjrclhyykapf
    - Password: \<password>
    - Click Finish
3. When connected to the database, on the left side navigate to postgres/Databases/postgres
4. Right click on postgres > Tools > backup
5. Select `public` > Next 
    - Format: Plain
    - Compression: Leave blank
    - Encoding: UTF-8
    - [x] Use SQL INSERT instead of COPY for rows
    - [x] Do not backup privileges (GRANT/REVOKE)
    - [x] Discard objects owner
    - [ ] Add drop database statement
    - [ ] Add create database statement
    - Output: Location and of your choosing
    - File name pattern: seed.sql
    - Click Start
    - When it finishes click Close
6. In your local dev environment, copy the file to supabase/seed.sql
7. One line in this file needs changing:
```sql
CREATE SCHEMA public;
```
to
```sql
CREATE SCHEMA IF NOT EXISTS public;
```

Note: This file is already included in the .gitignore and is a great place to add lines that add things to the tables for local testing