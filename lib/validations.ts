import { z } from "zod";
import { COOKING_METHODS, FOOD_CATEGORIES, MEAL_TYPES, OIL_TYPES, OIL_UNITS, UNITS } from "@/lib/nutrition";

export const mealCategories = MEAL_TYPES;
export const exerciseCategories = ["chest", "back", "legs", "shoulders", "arms", "core", "cardio", "full body"] as const;
export const units = UNITS;

const n = z.coerce.number().nonnegative();
const optn = z.coerce.number().nonnegative().optional().nullable();

export const signupSchema = z.object({ name: z.string().min(2), email: z.string().email(), password: z.string().min(8) });
export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

export const foodSchema = z.object({
  name: z.string().min(1),
  category: z.enum(FOOD_CATEGORIES),
  defaultUnit: z.string().default("grams"),
  caloriesPer100g: n,
  proteinPer100g: n,
  carbsPer100g: n,
  fatPer100g: n,
  fiberPer100g: n.default(0),
  sugarPer100g: n.default(0),
  sodiumPer100g: n.default(0),
  caloriesPerServing: optn,
  servingSizeGram: optn,
  verified: z.coerce.boolean().default(false)
});

export const mealIngredientInputSchema = z.object({
  foodId: z.string().optional().nullable(),
  name: z.string().min(1),
  category: z.string().optional().nullable(),
  amount: n,
  unit: z.enum(UNITS),
  cookingMethod: z.enum(COOKING_METHODS).default("raw"),
  oilType: z.enum(OIL_TYPES).optional().nullable(),
  oilAmount: optn,
  oilUnit: z.enum(OIL_UNITS).optional().nullable(),
  caloriesPer100g: n.default(0),
  proteinPer100g: n.default(0),
  carbsPer100g: n.default(0),
  fatPer100g: n.default(0),
  fiberPer100g: n.default(0),
  sugarPer100g: n.default(0),
  sodiumPer100g: n.default(0),
  servingSizeGram: optn
});

export const mealSchema = z.object({
  name: z.string().min(1),
  type: z.enum(MEAL_TYPES),
  date: z.string().min(1),
  notes: z.string().optional().nullable(),
  source: z.string().default("manual"),
  ingredients: z.array(mealIngredientInputSchema).min(1)
});

export const favoriteMealSchema = z.object({
  foodName: z.string().min(1),
  category: z.string().min(1),
  calories: z.coerce.number().int().nonnegative(),
  protein: n,
  carbs: n,
  fat: n,
  fiber: n.default(0),
  sugar: n.default(0),
  sodium: n.default(0),
  servingSize: z.string().default("1 serving")
});

export const ingredientSchema = mealIngredientInputSchema.extend({ mealId: z.string() });
export const exerciseSchema = z.object({
  name: z.string(), category: z.enum(exerciseCategories), muscleGroup: z.string(), targetMuscles: z.string(),
  secondaryMuscles: z.string(), equipment: z.string(), difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  recommendedSets: z.coerce.number().int().positive(), recommendedReps: z.string(), recommendedRest: z.string(),
  instructions: z.string(), perfectForm: z.string(), commonMistakes: z.string(), safetyTips: z.string(),
  videoUrl: z.string().optional().nullable(), imageUrl: z.string().optional().nullable(), caloriesPerMinute: n
});
export const workoutSchema = z.object({
  exerciseName: z.string(), category: z.enum(exerciseCategories), sets: optn, reps: optn, weight: optn, duration: optn,
  restTime: z.string().optional().nullable(), caloriesBurned: z.coerce.number().int().nonnegative(), notes: z.string().optional().nullable(),
  date: z.string(), completed: z.coerce.boolean().default(true), plannedWorkoutId: z.string().optional().nullable()
});
export const workoutSetSchema = z.object({ workoutId: z.string(), setNumber: z.coerce.number().int().positive(), reps: z.coerce.number().int().nonnegative(), weight: optn, completed: z.coerce.boolean().default(false) });
export const templateSchema = z.object({ name: z.string(), goal: z.string().optional().nullable(), notes: z.string().optional().nullable(), exercises: z.array(z.object({ exerciseId: z.string().optional().nullable(), name: z.string(), sets: z.coerce.number().int().positive(), reps: z.string(), restTime: z.string(), notes: z.string().optional().nullable() })).default([]) });
export const plannedWorkoutSchema = z.object({ title: z.string(), goal: z.string().optional().nullable(), date: z.string(), completed: z.coerce.boolean().default(false), notes: z.string().optional().nullable(), exercises: templateSchema.shape.exercises.default([]) });
export const planRequestSchema = z.object({ goal: z.string(), daysPerWeek: z.coerce.number().int().min(1).max(7), equipment: z.string(), experienceLevel: z.string(), startDate: z.string().optional() });
export const goalSchema = z.object({ dailyCalories: z.coerce.number().int().positive(), proteinGoal: z.coerce.number().int().positive(), carbsGoal: z.coerce.number().int().positive(), fatGoal: z.coerce.number().int().positive(), fiberGoal: z.coerce.number().int().positive(), waterGoal: z.coerce.number().int().positive(), weeklyWorkoutGoal: z.coerce.number().int().positive(), stepsGoal: z.coerce.number().int().positive(), sleepGoal: z.coerce.number().positive(), targetWeight: z.coerce.number().positive(), bodyFatGoal: z.coerce.number().positive() });
export const weightSchema = z.object({ weight: z.coerce.number().positive(), bodyFat: optn, notes: z.string().optional().nullable(), date: z.string() });
export const waterSchema = z.object({ amountMl: z.coerce.number().int().positive(), date: z.string() });
export const profileSchema = z.object({ name: z.string().min(2), username: z.string().optional().nullable(), phone: z.string().optional().nullable(), bio: z.string().optional().nullable(), age: optn, gender: z.string().optional().nullable(), height: optn, currentWeight: optn, targetWeight: optn, fitnessGoal: z.string(), activity: z.string(), experienceLevel: z.string(), unit: z.enum(["metric", "imperial"]), photoUrl: z.string().optional().nullable(), location: z.string().optional().nullable(), birthday: z.string().optional().nullable() });
export const settingsSchema = z.object({ accentColor: z.string(), units: z.enum(["metric", "imperial"]), firstDayOfWeek: z.string(), language: z.string(), profilePrivate: z.coerce.boolean() });
export const notificationSchema = z.object({ mealReminder: z.coerce.boolean(), workoutReminder: z.coerce.boolean(), waterReminder: z.coerce.boolean(), weeklyReport: z.coerce.boolean(), mealTime: z.string(), workoutTime: z.string(), waterTime: z.string() });
