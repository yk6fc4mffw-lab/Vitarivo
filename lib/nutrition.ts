export const FOOD_CATEGORIES = [
  "Meat & Poultry",
  "Fish & Seafood",
  "Eggs & Dairy",
  "Rice, Bread & Grains",
  "Fruits",
  "Vegetables",
  "Nuts & Dry Fruits",
  "Oils, Butter & Sauces",
  "Snacks & Sweets",
  "Drinks & Soda"
] as const;

export const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack", "Pre-workout", "Post-workout"] as const;
export const UNITS = ["grams", "kilograms", "ounces", "pounds", "ml", "liters", "tsp", "tbsp", "cup", "piece", "serving", "slice"] as const;
export const COOKING_METHODS = ["raw", "boiled", "grilled", "baked", "air fried", "pan fried", "deep fried", "roasted", "steamed"] as const;
export const OIL_TYPES = ["olive oil", "vegetable oil", "sunflower oil", "coconut oil", "butter", "ghee"] as const;
export const OIL_UNITS = ["grams", "ml", "tsp", "tbsp"] as const;

export type NutritionFood = {
  id?: string;
  name: string;
  category?: string | null;
  caloriesPer100g?: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
  fiberPer100g?: number;
  sugarPer100g?: number;
  sodiumPer100g?: number;
  servingSizeGram?: number | null;
};

export type IngredientInput = {
  id?: string;
  foodId?: string | null;
  name: string;
  category?: string | null;
  amount: number;
  unit: string;
  cookingMethod?: string;
  oilType?: string | null;
  oilAmount?: number | null;
  oilUnit?: string | null;
  food?: NutritionFood | null;
  caloriesPer100g?: number;
  proteinPer100g?: number;
  carbsPer100g?: number;
  fatPer100g?: number;
  fiberPer100g?: number;
  sugarPer100g?: number;
  sodiumPer100g?: number;
  servingSizeGram?: number | null;
};

const oilCaloriesPer100g: Record<string, number> = {
  "olive oil": 884,
  "vegetable oil": 884,
  "sunflower oil": 884,
  "coconut oil": 862,
  butter: 717,
  ghee: 900
};

export function convertToGrams(amount: number, unit: string, food?: NutritionFood | null) {
  const serving = food?.servingSizeGram || 100;
  switch (unit) {
    case "grams": return amount;
    case "kilograms": return amount * 1000;
    case "ounces": return amount * 28.3495;
    case "pounds": return amount * 453.592;
    case "ml": return amount;
    case "liters": return amount * 1000;
    case "tsp": return amount * 4.5;
    case "tbsp": return amount * 13.5;
    case "cup": return amount * (food?.servingSizeGram || 240);
    case "piece": return amount * serving;
    case "serving": return amount * serving;
    case "slice": return amount * (food?.servingSizeGram || 30);
    default: return amount;
  }
}

function convertOilToGrams(amount = 0, unit = "grams") {
  switch (unit) {
    case "ml": return amount * 0.92;
    case "tsp": return amount * 4.5;
    case "tbsp": return amount * 13.5;
    default: return amount;
  }
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

export function calculateIngredientNutrition(input: IngredientInput) {
  const food = input.food ?? input;
  const amountInGrams = convertToGrams(Number(input.amount || 0), input.unit, food);
  const factor = amountInGrams / 100;
  const baseCalories = (food.caloriesPer100g || 0) * factor;
  const oilGrams = input.oilAmount ? convertOilToGrams(Number(input.oilAmount), input.oilUnit || "grams") : 0;
  const oilCalories = input.oilType && oilGrams ? (oilCaloriesPer100g[input.oilType] || 0) * oilGrams / 100 : 0;
  const calories = baseCalories + oilCalories;
  return {
    foodId: input.foodId ?? ("id" in food ? food.id : null) ?? null,
    name: input.name || food.name,
    category: input.category ?? food.category ?? null,
    amount: Number(input.amount || 0),
    unit: input.unit,
    amountInGrams: round(amountInGrams),
    cookingMethod: input.cookingMethod || "raw",
    oilType: input.oilType || null,
    oilAmount: input.oilAmount ? Number(input.oilAmount) : null,
    oilUnit: input.oilUnit || null,
    oilCalories: round(oilCalories),
    calories: round(calories),
    protein: round((food.proteinPer100g || 0) * factor),
    carbs: round((food.carbsPer100g || 0) * factor),
    fat: round((food.fatPer100g || 0) * factor),
    fiber: round((food.fiberPer100g || 0) * factor),
    sugar: round((food.sugarPer100g || 0) * factor),
    sodium: round((food.sodiumPer100g || 0) * factor),
    calculationNote: `${input.name || food.name} ${input.amount}${input.unit} = ${round(baseCalories)} kcal${oilCalories ? ` + ${round(oilCalories)} kcal oil` : ""}`
  };
}

export function calculateMealTotals(ingredients: ReturnType<typeof calculateIngredientNutrition>[]) {
  const total = (key: keyof ReturnType<typeof calculateIngredientNutrition>) => round(ingredients.reduce((sum, item) => sum + Number(item[key] || 0), 0));
  return {
    calories: total("calories"),
    protein: total("protein"),
    carbs: total("carbs"),
    fat: total("fat"),
    fiber: total("fiber"),
    sugar: total("sugar"),
    sodium: total("sodium")
  };
}
