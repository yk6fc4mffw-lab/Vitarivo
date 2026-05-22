import { existsSync, copyFileSync, writeFileSync, readFileSync, appendFileSync } from "node:fs";

const defaults = `DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3002"
NEXTAUTH_SECRET="dev-secret-change-later"
OPENAI_API_KEY=""
APP_NAME=Vitarivo
NEXT_PUBLIC_APP_NAME=Vitarivo
VITE_APP_NAME=Vitarivo
PUBLIC_APP_NAME=Vitarivo
`;

if (!existsSync(".env")) {
  if (existsSync(".env.example")) {
    copyFileSync(".env.example", ".env");
    console.log("Created .env from .env.example");
  } else {
    writeFileSync(".env", defaults);
    console.log("Created default .env");
  }
}

let env = readFileSync(".env", "utf8");
const localNextAuthUrl = /^NEXTAUTH_URL=(["']?)http:\/\/localhost:3000\1$/m;

if (localNextAuthUrl.test(env)) {
  env = env.replace(localNextAuthUrl, 'NEXTAUTH_URL="http://localhost:3002"');
  writeFileSync(".env", env);
  console.log("Updated NEXTAUTH_URL to http://localhost:3002");
}

const required = {
  DATABASE_URL: '"file:./dev.db"',
  NEXTAUTH_URL: '"http://localhost:3002"',
  NEXTAUTH_SECRET: '"dev-secret-change-later"',
  OPENAI_API_KEY: '""',
  APP_NAME: "Vitarivo",
  NEXT_PUBLIC_APP_NAME: "Vitarivo",
  VITE_APP_NAME: "Vitarivo",
  PUBLIC_APP_NAME: "Vitarivo"
};

const additions = Object.entries(required)
  .filter(([key]) => !new RegExp(`^${key}=`, "m").test(env))
  .map(([key, value]) => `${key}=${value}`);

if (additions.length) {
  appendFileSync(".env", `${env.endsWith("\n") ? "" : "\n"}${additions.join("\n")}\n`);
  console.log(`Added missing environment values: ${additions.map((line) => line.split("=")[0]).join(", ")}`);
}
