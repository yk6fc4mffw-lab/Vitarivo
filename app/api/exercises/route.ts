import { NextResponse } from "next/server";
import { apiError, parseJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { exerciseSchema } from "@/lib/validations";
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  return NextResponse.json(await prisma.exercise.findMany({ where: { name: { contains: p.get("search") ?? "" }, ...(p.get("category") ? { category: p.get("category")! } : {}), ...(p.get("difficulty") ? { difficulty: p.get("difficulty")! } : {}) }, orderBy: { name: "asc" }, include: { media: true } }));
}
export async function POST(request: Request) { try { const { response } = await requireUser(); if (response) return response; return NextResponse.json(await prisma.exercise.create({ data: await parseJson(request, exerciseSchema) }), { status: 201 }); } catch (e) { return apiError(e); } }
