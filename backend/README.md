# Backend README

# AWS EC2 Instance

### Prerequisites  
 - Account on the AWS Instance (Provided by Dr. Jobe)
 - SSH keypair (Optional)
 - Git Bash (Recommended if on Windows)

 ### Connecting to the EC2 Instance
 1. In the AWS Console Home navigate to All Services > Compute > EC2 > Dashboard
 2. Click on the Instances tab (left side in the Instances section)
 3. Open the instance you want to launch (there is currently only one)
 4. Click Connect > Connect with EC2 Instance Connect

 ### Set up connection from local device (Optional)
 1. Connect to the EC2 Instance via EC2 Instance Connect
 2. `vim ~/.ssh/authorized_keys`
 3. On a new line add your public ssh key
 4. Back in the AWS Console, Navigate to EC2 > Security Groups (left side in the Network & Security Section)
 5. Open the `sg-0d2b52732f0be120e (launch-wizard-1)` security group. 
 6. Edit inbound rules > Add rule:
    - ssh | TCP | 22 | Custom | \<your-public-ip-addr>/32
    - You can get your public ip address by using `curl ifconfig.me` in a bash terminal on your local device
 7. On your local bash terminal `ssh ssh -i "geology-api-key.pem" ubuntu@ec2-3-149-195-187.us-east-2.compute.amazonaws.com`
    - Exact IP is subject to change but can be found in EC2 > Instances > \<instance> > Connect to instance > In SSH client (if you use -i to pass a key, make sure it is the path to your private key)

# Creating seed.sql (For local Supabase setup)

Disclaimer: There may be other methods of accomplishing a backup of the live DB to get a seed.sql, this is just one verified method

### Prerequisites  
 - DBeaver (Database/SQL viewing application)
 - Live DB Password 
    - On live EC2, password lives in /home/ubuntu/geology-backend/backend/.env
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
