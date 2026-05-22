import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { authOptions } from "@/lib/auth";

export async function requireUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) return { userId: null, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  return { userId: session.user.id, response: null };
}
export async function parseJson<T>(request: Request, schema: ZodSchema<T>) { return schema.parse(await request.json()); }
export function apiError(error: unknown) {
  if (error instanceof ZodError) return NextResponse.json({ error: "Validation failed", details: error.flatten() }, { status: 400 });
  console.error(error);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}
