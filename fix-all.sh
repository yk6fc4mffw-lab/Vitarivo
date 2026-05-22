#!/bin/bash
set -e

echo "Stopping old Next.js servers..."
pkill -f "next dev" 2>/dev/null || true

echo "Cleaning cache..."
rm -rf .next
rm -rf node_modules
rm -f package-lock.json
rm -f tsconfig.tsbuildinfo

echo "Removing old SQLite database..."
rm -f prisma/dev.db

echo "Checking local environment file..."
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    cp .env.example .env
    echo "Created .env from .env.example"
  else
    cat > .env <<'ENV'
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3002"
NEXTAUTH_SECRET="dev-secret-change-later"
OPENAI_API_KEY=""
APP_NAME=Vitarivo
NEXT_PUBLIC_APP_NAME=Vitarivo
VITE_APP_NAME=Vitarivo
PUBLIC_APP_NAME=Vitarivo
ENV
    echo "Created default .env"
  fi
fi

if ! grep -q '^DATABASE_URL=' .env; then
  echo 'DATABASE_URL="file:./dev.db"' >> .env
  echo "Added DATABASE_URL to .env"
fi

node scripts/ensure-env.mjs

echo "Installing dependencies with legacy peer deps..."
npm install --legacy-peer-deps

echo "Generating Prisma client..."
npx prisma generate

echo "Pushing Prisma schema to SQLite..."
npx prisma db push

echo "Seeding database..."
npx prisma db seed || echo "Seed failed, continuing. App should still run with empty data."

echo "Running TypeScript check..."
npx tsc --noEmit || echo "TypeScript errors found. Fix code if app fails."

echo "Starting app..."
npm run dev
