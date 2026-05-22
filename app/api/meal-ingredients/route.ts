import { NextResponse } from "next/server";
import { apiError, parseJson, requireUser } from "@/lib/api";
import { calculateIngredientNutrition } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { ingredientSchema } from "@/lib/validations";

export async function GET(request: Request) {
  const { userId, response } = await requireUser();
  if (response) return response;
  const mealId = new URL(request.url).searchParams.get("mealId") ?? "";
  const meal = await prisma.meal.findFirst({ where: { id: mealId, userId: userId! } });
  if (!meal) return NextResponse.json([]);
  return NextResponse.json(await prisma.mealIngredient.findMany({ where: { mealId } }));
}

export async function POST(request: Request) {
  try {
    const { userId, response } = await requireUser();
    if (response) return response;
    const input = await parseJson(request, ingredientSchema);
    const meal = await prisma.meal.findFirst({ where: { id: input.mealId, userId: userId! } });
    if (!meal) return NextResponse.json({ error: "Meal not found" }, { status: 404 });
    const food = input.foodId ? await prisma.food.findUnique({ where: { id: input.foodId } }) : null;
    const calculated = calculateIngredientNutrition({ ...input, food });
    return NextResponse.json(await prisma.mealIngredient.create({ data: { ...calculated, mealId: input.mealId } }), { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
