import { addDays, isSameDay, startOfDay, subDays } from "date-fns";
import { prisma } from "@/lib/prisma";
import { sum } from "@/lib/utils";

export async function getSummary(userId: string) {
  const today = startOfDay(new Date());
  const weekStart = subDays(today, 6);
  const fallbackGoal = {
    dailyCalories: 2200,
    proteinGoal: 160,
    carbsGoal: 240,
    fatGoal: 70,
    fiberGoal: 30,
    waterGoal: 3000,
    weeklyWorkoutGoal: 5,
    stepsGoal: 9000,
    sleepGoal: 8,
    targetWeight: 75,
    bodyFatGoal: 18
  };

  try {
    const [meals, workouts, water, weights, planned, goal] = await Promise.all([
      prisma.meal.findMany({ where: { userId, date: { gte: weekStart } } }),
      prisma.workout.findMany({ where: { userId, date: { gte: weekStart } } }),
      prisma.waterEntry.findMany({ where: { userId, date: { gte: weekStart } } }),
      prisma.weightEntry.findMany({ where: { userId }, orderBy: { date: "asc" } }),
      prisma.plannedWorkout.findMany({ where: { userId, date: { gte: weekStart } }, include: { exercises: true } }),
      prisma.goal.upsert({ where: { userId }, update: {}, create: { userId } })
    ]);
    const todayMeals = meals.filter(m => isSameDay(m.date, today));
    const todayWorkouts = workouts.filter(w => isSameDay(w.date, today));
    const todayWater = water.filter(w => isSameDay(w.date, today));
    const todayPlanned = planned.filter(p => isSameDay(p.date, today));
    const totals = { calories: sum(todayMeals, m=>m.calories), protein: sum(todayMeals, m=>m.protein), carbs: sum(todayMeals, m=>m.carbs), fat: sum(todayMeals, m=>m.fat), fiber: sum(todayMeals, m=>m.fiber), sugar: sum(todayMeals, m=>m.sugar), sodium: sum(todayMeals, m=>m.sodium), water: sum(todayWater, w=>w.amountMl), burned: sum(todayWorkouts, w=>w.caloriesBurned), workouts: todayWorkouts.length, weeklyWorkouts: workouts.filter(w=>w.completed).length };
    const week = Array.from({ length: 7 }, (_, i) => { const d = addDays(weekStart, i); const dm = meals.filter(m=>isSameDay(m.date,d)); const dw = workouts.filter(w=>isSameDay(w.date,d)); const wt = weights.find(w=>isSameDay(w.date,d)); return { day: d.toLocaleDateString("en", { weekday: "short" }), calories: sum(dm,m=>m.calories), protein: sum(dm,m=>m.protein), carbs: sum(dm,m=>m.carbs), fat: sum(dm,m=>m.fat), burned: sum(dw,w=>w.caloriesBurned), weight: wt?.weight }; });
    return { today, meals, workouts, water, weights, planned, goal, todayMeals, todayWorkouts, todayWater, todayPlanned, totals, week };
  } catch (error) {
    console.error("Dashboard summary failed. Returning safe empty summary.", error);
    const meals: any[] = [];
    const workouts: any[] = [];
    const water: any[] = [];
    const weights: any[] = [];
    const planned: any[] = [];
    const totals = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, sugar: 0, sodium: 0, water: 0, burned: 0, workouts: 0, weeklyWorkouts: 0 };
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = addDays(weekStart, i);
      return { day: d.toLocaleDateString("en", { weekday: "short" }), calories: 0, protein: 0, carbs: 0, fat: 0, burned: 0, weight: undefined };
    });
    return { today, meals, workouts, water, weights, planned, goal: fallbackGoal, todayMeals: meals, todayWorkouts: workouts, todayWater: water, todayPlanned: planned, totals, week };
  }
}
