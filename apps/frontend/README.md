# Frontend - UMS Login System

## Overview

React-based frontend application for the User Management System (UMS) authentication and login functionality. Built with TypeScript, Vite, Tailwind CSS, and React Router for a modern, type-safe development experience.

## Prerequisites

- **Node.js**: v22.2.0 or higher
- **npm**: v9.1.2 or higher

## Setup Instructions

### 1. Clone Repository

```bash
git clone <repository-url>
cd ums-login
```

### 2. Install Dependencies

```bash
cd apps/frontend
npm install
```

### 3. Configure Environment Variables

Copy the example environment file and configure the API URL:

```bash
cp .env.example .env
```

Edit `.env` and set the backend API URL:

```
VITE_API_URL=http://localhost:3000
```

### 4. Start Development Server

```bash
npm run dev
```

The application will start at [http://localhost:5173](http://localhost:5173)

## Available Scripts

- **`npm run dev`** - Start Vite development server with hot module replacement
- **`npm run build`** - Build production-ready application (TypeScript compilation + Vite build)
- **`npm run lint`** - Run ESLint to check code quality
- **`npm run preview`** - Preview production build locally

## Project Structure

```
apps/frontend/
├── public/              # Static assets
│   └── favicon.ico
├── src/
│   ├── components/      # Reusable UI components
│   ├── pages/           # Route-level page components
│   │   ├── LoginPage.tsx
│   │   └── SuccessPage.tsx
│   ├── contexts/        # React Context providers (auth state)
│   ├── services/        # API client layer
│   │   └── authService.ts
│   ├── hooks/           # Custom React hooks
│   ├── utils/           # Utility functions
│   ├── App.tsx          # Root component with routing
│   ├── main.tsx         # Vite entry point
│   └── index.css        # Tailwind CSS imports
├── tests/               # Frontend tests (Vitest)
├── index.html           # HTML template
├── package.json         # Dependencies and scripts
├── tsconfig.json        # TypeScript configuration
├── vite.config.ts       # Vite configuration
├── tailwind.config.js   # Tailwind CSS configuration
├── postcss.config.js    # PostCSS configuration
├── eslint.config.js     # ESLint configuration
└── README.md            # This file
```

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| React | ^19.1.1 | UI component framework |
| TypeScript | ~5.9.3 | Type-safe development |
| Vite | ^7.1.7 | Build tool and dev server |
| Tailwind CSS | 3.4 | Utility-first styling |
| React Router | ^7.9.5 | Client-side routing |
| ESLint | ^9.36.0 | Code linting |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:3000` | Backend API base URL |

## API Integration

The frontend communicates with the backend API through the `authService` module (`src/services/authService.ts`), which provides:

- **`authService.register(email, password)`** - Create new user account
- **`authService.login(email, password)`** - Authenticate existing user
- **`authService.validateSession()`** - Validate authentication session

All requests include `credentials: 'include'` to support httpOnly cookie-based authentication.

## Development Notes

- Uses TypeScript path aliases (`@/*`) for cleaner imports
- Shared types imported from `@ums-login/shared` package
- httpOnly cookies handle authentication (frontend never accesses tokens directly)
- All API requests go through the service layer (never direct fetch from components)

## Troubleshooting

### Port Already in Use

If port 5173 is already in use, Vite will automatically try the next available port.

### Backend Connection Issues

Ensure the backend server is running on the configured `VITE_API_URL` (default: http://localhost:3000).

### TypeScript Errors

Run `npm install` to ensure all dependencies and type definitions are installed.

---

For more information, see the main project documentation in `/docs`.
