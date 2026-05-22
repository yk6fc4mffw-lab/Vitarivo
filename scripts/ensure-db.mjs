import { spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run("node", ["scripts/ensure-env.mjs"]);
run("npx", ["prisma", "db", "push"]);

const { PrismaClient } = await import("@prisma/client");
const prisma = new PrismaClient();

let shouldSeed = false;

try {
  const [exerciseCount, foodCount] = await Promise.all([
    prisma.exercise.count(),
    prisma.food.count()
  ]);
  shouldSeed = exerciseCount < 100 || foodCount < 100;
  if (shouldSeed) {
    console.log(`Seed data incomplete: ${exerciseCount} exercises and ${foodCount} foods found.`);
  }
} catch {
  shouldSeed = true;
} finally {
  await prisma.$disconnect();
}

if (shouldSeed) run("npx", ["prisma", "db", "seed"]);
