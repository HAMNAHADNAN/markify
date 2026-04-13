# Markify Deployment Guide

This project can be deployed with:

- `backend` on Railway
- `mobile` as a Flutter APK that points to the Railway backend URL

## Step 1. Push to GitHub

Push the latest repo to GitHub so Railway can access it.

## Step 2. Deploy the backend on Railway

1. Log in to Railway.
2. Create a new project.
3. Add a `MySQL` service.
4. Add a service from your GitHub repo.
5. For that service, set:
   - Root directory: `backend`
   - Install command: `npm install`
   - Start command: `npm start`

## Step 3. Configure backend environment variables

In the backend service, set:

- `NODE_ENV=production`
- `PORT=5000` or Railway's preferred port setting
- `AUTH_SECRET=<your-secret>`
- `AUTH_TOKEN_TTL_HOURS=24`
- `VERIFICATION_CODE_TTL_MINUTES=15`

For MySQL, Railway normally provides the `MYSQL*` variables automatically if your backend and database are in the same project.

This code now supports:

- `MYSQLHOST`
- `MYSQLPORT`
- `MYSQLUSER`
- `MYSQLPASSWORD`
- `MYSQLDATABASE`

Optional mail variables:

- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`
- `SMTP_SECURE`

## Step 4. Verify backend is live

Open:

```text
https://your-backend-url/api/health
```

If it responds successfully, the backend is reachable.

## Step 5. Build the mobile app with the online API URL

From `mobile`:

```bash
flutter pub get
flutter build apk --release --dart-define=API_BASE_URL=https://your-backend-url/api
```

Install the generated APK on your phone.

## Step 6. Test the real app flow

After installing the APK:

1. Open the app.
2. Sign up or log in.
3. Create an exam as a teacher or fetch exams as a student.
4. Confirm the data appears correctly in the Railway MySQL database.

## Notes

- The APK will not need your PC once the backend is deployed online.
- If you deploy to a new backend URL later, rebuild the APK with the new `API_BASE_URL`.
