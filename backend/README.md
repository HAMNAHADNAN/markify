# Markify Backend

Node/Express backend for the Markify mobile app.

## Local Run

1. Copy `.env.example` to `.env`.
2. Fill in your database and mail settings if needed.
3. Install dependencies:

```bash
npm install
```

4. Start the server:

```bash
npm start
```

The backend will create the database schema automatically on startup.

## Railway Deployment

This backend is ready to deploy on Railway.

### 1. Push the repo to GitHub

Railway will deploy from your GitHub repository.

### 2. Create a Railway project

Inside Railway:

1. Create a new project.
2. Add a `MySQL` service.
3. Add a second service from your GitHub repo for this backend.

### 3. Configure the backend service

Use these settings:

- Root directory: `backend`
- Install command: `npm install`
- Start command: `npm start`

### 4. Set environment variables

Railway's MySQL service usually provides these variables automatically:

- `MYSQLHOST`
- `MYSQLPORT`
- `MYSQLUSER`
- `MYSQLPASSWORD`
- `MYSQLDATABASE`

This backend now supports those values directly.

You should still set:

- `PORT`
- `NODE_ENV=production`
- `AUTH_SECRET`
- `AUTH_TOKEN_TTL_HOURS`
- `VERIFICATION_CODE_TTL_MINUTES`

Optional mail settings:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`
- `SMTP_SECURE`

### 5. Deploy and test

After deploy, open:

```text
https://your-backend-url/api/health
```

You should get a JSON success response.

If the backend starts successfully, it will also initialize the schema in the connected MySQL database.
