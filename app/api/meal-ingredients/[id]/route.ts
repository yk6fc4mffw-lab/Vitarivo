import { NextResponse } from "next/server"; import { requireUser } from "@/lib/api"; import { prisma } from "@/lib/prisma";
type RouteContext = { params: Promise<{ id: string }> };
export async function DELETE(_: Request, { params }: RouteContext) { const { id } = await params; const { response } = await requireUser(); if (response) return response; await prisma.mealIngredient.delete({ where: { id } }); return NextResponse.json({ ok: true }); }
