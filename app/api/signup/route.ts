import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { apiError, parseJson } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { signupSchema } from "@/lib/validations";
export async function POST(request: Request) {
  try {
    const input = await parseJson(request, signupSchema);
    if (await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } })) return NextResponse.json({ error: "Email already registered" }, { status: 409 });
    const user = await prisma.user.create({ data: { name: input.name, email: input.email.toLowerCase(), password: await bcrypt.hash(input.password, 12), profile: { create: {} }, goal: { create: {} }, userGoal: { create: {} }, settings: { create: {} }, notifications: { create: {} } }, select: { id: true, name: true, email: true } });
    return NextResponse.json(user, { status: 201 });
  } catch (error) { return apiError(error); }
}
