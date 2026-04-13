# Markify Mobile

Flutter mobile app for the shared Classmate Connect backend.

## Backend Source of Truth

Use the root project backend in `../backend`.

- Active API server: `../backend`
- Default API port: `5000`

## API Base URL

The Flutter app reads the API URL from a Dart define.

Use one of these depending on where you run the app:

- Android emulator:

```bash
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api
```

- iOS simulator:

```bash
flutter run --dart-define=API_BASE_URL=http://localhost:5000/api
```

- Physical phone on same Wi-Fi:

```bash
flutter run --dart-define=API_BASE_URL=http://<your-pc-lan-ip>:5000/api
```

- Production / deployed backend:

```bash
flutter run --dart-define=API_BASE_URL=https://your-backend-url/api
```

## Quick Start

### 1. Start the shared backend

```bash
cd ../backend
npm install
npm start
```

The backend auto-creates the database schema on startup.

### 2. Run the Flutter app

```bash
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api
```

## Important Endpoints

- `POST /api/auth/signup`
- `POST /api/auth/verify`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/meta/academics`
- `GET /api/exams/student/dashboard`
- `GET /api/exams/:examId`
- `POST /api/exams/:examId/submit`
- `GET /api/exams/teacher`
- `GET /api/exams/teacher/:examId`
- `POST /api/exams/teacher`

## Verified Locally

These flows were tested successfully against the shared backend:

- health check
- student signup, verify, login
- teacher signup, verify, login
- teacher exam creation
- student dashboard visibility
- student exam fetch
- student exam submission
- student results appearing in dashboard

## Repo Cleanup

The old standalone mobile backend has been removed.
Use only the shared root backend in `../backend`.

## APK Build For Production

Once your backend is deployed online, build the APK with the production API URL:

```bash
flutter build apk --release --dart-define=API_BASE_URL=https://your-backend-url/api
```
