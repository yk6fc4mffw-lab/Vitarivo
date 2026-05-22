import { NextResponse } from "next/server";
import { apiError, parseJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { foodSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { response } = await requireUser();
    if (response) return response;
    return NextResponse.json(await prisma.food.update({ where: { id }, data: await parseJson(request, foodSchema) }));
  } catch (e) {
    return apiError(e);
  }
}

export async function DELETE(_: Request, { params }: RouteContext) {
  const { id } = await params;
  const { response } = await requireUser();
  if (response) return response;
  await prisma.food.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
