import { PrismaAdapter } from "@next-auth/prisma-adapter";
import bcrypt from "bcryptjs";
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";

const DEMO_EMAIL = "demo@vitarivo.com";
const DEMO_PASSWORD = "vitarivo123";

const demoProfile = {
  username: "demoathlete",
  phone: "555-0100",
  age: 31,
  gender: "Not specified",
  height: 178,
  currentWeight: 78.5,
  targetWeight: 76,
  fitnessGoal: "strength",
  activity: "Very active",
  experienceLevel: "intermediate",
  unit: "metric",
  bio: "Training for strength, endurance, and recovery.",
  location: "Berlin"
};

const demoGoals = {
  dailyCalories: 2400,
  proteinGoal: 170,
  carbsGoal: 260,
  fatGoal: 75,
  fiberGoal: 32,
  waterGoal: 3200,
  weeklyWorkoutGoal: 5,
  stepsGoal: 10000,
  sleepGoal: 8,
  targetWeight: 76,
  bodyFatGoal: 15
};

async function ensureDemoUser() {
  const password = await bcrypt.hash(DEMO_PASSWORD, 12);
  return prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: {
      name: "Demo Athlete",
      password,
      profile: { upsert: { update: demoProfile, create: demoProfile } },
      goal: { upsert: { update: demoGoals, create: demoGoals } },
      userGoal: { upsert: { update: demoGoals, create: demoGoals } },
      settings: { upsert: { update: {}, create: {} } },
      notifications: { upsert: { update: {}, create: {} } }
    },
    create: {
      name: "Demo Athlete",
      email: DEMO_EMAIL,
      password,
      profile: { create: demoProfile },
      goal: { create: demoGoals },
      userGoal: { create: demoGoals },
      settings: { create: {} },
      notifications: { create: {} }
    }
  });
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Email",
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const email = parsed.data.email.trim().toLowerCase();
        try {
          if (email === DEMO_EMAIL && parsed.data.password === DEMO_PASSWORD) {
            const user = await ensureDemoUser();
            return { id: user.id, name: user.name, email: user.email, image: user.image };
          }
          const user = await prisma.user.findUnique({ where: { email } });
          if (!user || !(await bcrypt.compare(parsed.data.password, user.password))) return null;
          return { id: user.id, name: user.name, email: user.email, image: user.image };
        } catch {
          return null;
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) { if (user?.id) token.id = user.id; return token; },
    async session({ session, token }) { if (session.user && token.id) session.user.id = token.id as string; return session; }
  }
};
