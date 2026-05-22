import { NextResponse } from "next/server";
import { apiError, parseJson, requireUser } from "@/lib/api";
import { calculateIngredientNutrition, calculateMealTotals, type IngredientInput } from "@/lib/nutrition";
import { prisma } from "@/lib/prisma";
import { toDate } from "@/lib/utils";
import { mealSchema } from "@/lib/validations";

type RouteContext = { params: Promise<{ id: string }> };

async function prepareIngredients(ingredients: IngredientInput[]) {
  const ids = ingredients.map((item) => item.foodId).filter(Boolean) as string[];
  const foods = ids.length ? await prisma.food.findMany({ where: { id: { in: ids } } }) : [];
  const byId = new Map(foods.map((food) => [food.id, food]));
  return ingredients.map((item) => {
    const food = item.foodId ? byId.get(item.foodId) : null;
    return calculateIngredientNutrition({
      ...item,
      food: food ?? null,
      category: item.category ?? food?.category ?? null,
      caloriesPer100g: item.caloriesPer100g || food?.caloriesPer100g || 0,
      proteinPer100g: item.proteinPer100g || food?.proteinPer100g || 0,
      carbsPer100g: item.carbsPer100g || food?.carbsPer100g || 0,
      fatPer100g: item.fatPer100g || food?.fatPer100g || 0,
      fiberPer100g: item.fiberPer100g || food?.fiberPer100g || 0,
      sugarPer100g: item.sugarPer100g || food?.sugarPer100g || 0,
      sodiumPer100g: item.sodiumPer100g || food?.sodiumPer100g || 0,
      servingSizeGram: item.servingSizeGram ?? food?.servingSizeGram ?? null
    });
  });
}

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const { userId, response } = await requireUser();
    if (response) return response;
    const input = await parseJson(request, mealSchema);
    const ingredients = await prepareIngredients(input.ingredients);
    const totals = calculateMealTotals(ingredients);
    await prisma.meal.updateMany({
      where: { id, userId: userId! },
      data: { name: input.name, type: input.type, date: toDate(input.date), notes: input.notes, source: input.source, ...totals }
    });
    await prisma.mealIngredient.deleteMany({ where: { mealId: id } });
    await prisma.mealIngredient.createMany({ data: ingredients.map((item) => ({ ...item, mealId: id })) });
    return NextResponse.json(await prisma.meal.findFirst({ where: { id, userId: userId! }, include: { ingredients: true } }));
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_: Request, { params }: RouteContext) {
  const { id } = await params;
  const { userId, response } = await requireUser();
  if (response) return response;
  await prisma.meal.deleteMany({ where: { id, userId: userId! } });
  return NextResponse.json({ ok: true });
}
