# Vitarivo

Vitarivo is a premium local fitness app built with Next.js 15 App Router, TypeScript, Tailwind CSS, shadcn-style components, Prisma, SQLite, NextAuth, Zod, and Recharts.

## Setup

```bash
[ -f .env ] || cp .env.example .env
npm install --legacy-peer-deps
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

This project also includes `.npmrc` with `legacy-peer-deps=true`, so plain `npm install` will use the same dependency resolution.
`npm run dev` automatically prepares SQLite first. It pushes the schema and runs the seed if exercise or food seed data is missing, so the exercise library is populated before the app starts.

Open [http://localhost:3002](http://localhost:3002).

Optional AI setup:

```bash
OPENAI_API_KEY="your_key_here"
```

Add that to `.env`, restart the server with `control + c` then `npm run dev`, and the meal scanner plus workout generator will use OpenAI server-side. Without a key, manual meal logging remains fully working and the AI routes return editable demo estimates.

## Fix Local Setup

If your local development setup gets stuck because of stale caches, broken dependencies, or a bad local SQLite database, run:

```bash
chmod +x fix-all.sh
./fix-all.sh
```

The script stops any running Next.js dev server, removes generated files only (`.next`, `node_modules`, `package-lock.json`, and `prisma/dev.db`), reinstalls dependencies, regenerates Prisma, pushes the schema, runs the seed, checks TypeScript, and starts the app.

The dependency tree is pinned to patched Next.js 15 packages and uses npm overrides for transitive PostCSS and UUID fixes. `npm audit` should report zero vulnerabilities.

Manual repair commands:

```bash
rm -rf node_modules package-lock.json .next
rm -f prisma/dev.db
[ -f .env ] || cp .env.example .env
npm install --legacy-peer-deps
npx prisma generate
npx prisma db push
npx prisma db seed
npm run dev
```

Demo login:

```text
demo@vitarivo.com
vitarivo123
```

If the login ever says invalid after deleting or replacing the local database, run `npx prisma db push` and `npx prisma db seed`. The seed resets the demo account password to `vitarivo123` every time.

You can also run:

```bash
npm run seed
npm run prisma:seed
```

Those commands push the schema first, then run the seed, so they also repair an empty SQLite file.

## Upgraded Features

- 100+ exercise instruction library with muscles, secondary muscles, equipment, difficulty, recommended sets/reps/rest, perfect form, mistakes, safety tips, media fields, and calories per minute.
- Workout logging, set completion API, templates, planned workouts, generated weekly plans, calendar completion, and personal-record-friendly workout history.
- Manual meal tracking with calories, protein, carbs, fat, fiber, sugar, sodium, amount, units, notes, and meal type.
- Meal builder using the internal food database.
- Meal photo scanner UI plus `/api/meal-scan`.
- Goal automation from logged meals, workouts, water, and weight.
- Calendar with meals, workouts, planned workouts, water, weight, and day summaries.
- Profile recommendations for calories, protein, water, and difficulty.
- Settings saved to database for account-style preferences, notifications, privacy, and app controls.

## Meal Scanner

Go to `/meals`, upload a photo, and Vitarivo returns an estimated food list for manual confirmation. If `OPENAI_API_KEY` is configured, `/api/meal-scan` uses OpenAI vision on the server and never exposes the key to the browser. In local mode without a key it returns a helpful editable estimate.

The upgraded meal tracker also includes a searchable 100-food database, 10 organized food sections, exact amount/unit conversion, cooking method handling, oil calories, live totals, and per-ingredient calculation notes.

## Connecting Real AI Vision Later

The OpenAI integration is already wired. To swap providers later, replace the server-only call in `/app/api/meal-scan/route.ts` and keep this response shape:

```ts
{
  foods: [{ name: "chicken breast", category: "Meat & Poultry", quantity: 180, unit: "g", calories: 297 }],
  totalCalories: 297,
  setupRequired: false
}
```

The UI already supports manual correction before logging.

## Workout AI

Go to `/workouts`, open the `AI Plan` tab, enter a goal, equipment, experience level, days per week, and duration. With `OPENAI_API_KEY`, `/api/generate-workout` returns an AI-generated editable weekly plan. Without a key, it returns a safe demo plan that can still be saved to the calendar.

## Known Limitations

- Legal/support pages are represented inside Settings as local placeholders.
- Photo scanning and workout planning use editable demo responses until `OPENAI_API_KEY` is configured.
- Steps and sleep targets are tracked as goal fields; automatic wearable sync is not included in local mode.
