import { NextResponse } from "next/server";
import { apiError, parseJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { exerciseSchema } from "@/lib/validations";
type RouteContext = { params: Promise<{ id: string }> };
export async function GET(_: Request, { params }: RouteContext) { const { id } = await params; return NextResponse.json(await prisma.exercise.findUnique({ where: { id }, include: { media: true } })); }
export async function PUT(request: Request, { params }: RouteContext) { try { const { id } = await params; const { response } = await requireUser(); if (response) return response; return NextResponse.json(await prisma.exercise.update({ where: { id }, data: await parseJson(request, exerciseSchema) })); } catch (e) { return apiError(e); } }
export async function DELETE(_: Request, { params }: RouteContext) { const { id } = await params; const { response } = await requireUser(); if (response) return response; await prisma.exercise.delete({ where: { id } }); return NextResponse.json({ ok: true }); }
