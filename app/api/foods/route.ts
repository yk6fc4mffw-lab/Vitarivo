import { NextResponse } from "next/server";
import { apiError, parseJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { foodSchema } from "@/lib/validations";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const search = params.get("search") ?? "";
  const category = params.get("category") ?? "";
  return NextResponse.json(await prisma.food.findMany({
    where: {
      ...(category ? { category } : {}),
      ...(search ? { name: { contains: search } } : {})
    },
    orderBy: [{ category: "asc" }, { name: "asc" }]
  }));
}

export async function POST(request: Request) {
  try {
    const { response } = await requireUser();
    if (response) return response;
    const input = await parseJson(request, foodSchema);
    return NextResponse.json(await prisma.food.create({ data: input }), { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
