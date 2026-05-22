import bcrypt from "bcryptjs";
import { addDays, subDays } from "date-fns";
import { PrismaClient } from "@prisma/client";
import { calculateIngredientNutrition, calculateMealTotals } from "../lib/nutrition";

const prisma = new PrismaClient();

const categories = ["chest", "back", "legs", "shoulders", "arms", "core", "cardio", "full body"] as const;
const exerciseVideos: Record<(typeof categories)[number], string> = {
  chest: "https://www.youtube.com/embed/IODxDxX7oi4",
  back: "https://www.youtube.com/embed/eGo4IYlbE5g",
  legs: "https://www.youtube.com/embed/aclHkVaku9U",
  shoulders: "https://www.youtube.com/embed/qEwKCR5JCog",
  arms: "https://www.youtube.com/embed/ykJmrZ5v0Oo",
  core: "https://www.youtube.com/embed/pSHjTRCQxIw",
  cardio: "https://www.youtube.com/embed/ml6cT4AZdqI",
  "full body": "https://www.youtube.com/embed/UBMk30rjy0o"
};
const baseNames = [
  "Bench Press","Incline Press","Push-Up","Cable Fly","Chest Dip","Pull-Up","Lat Pulldown","Barbell Row","Cable Row","Deadlift",
  "Back Squat","Front Squat","Leg Press","Romanian Deadlift","Walking Lunge","Leg Curl","Leg Extension","Calf Raise","Hip Thrust","Goblet Squat",
  "Overhead Press","Dumbbell Press","Lateral Raise","Rear Delt Fly","Arnold Press","Face Pull","Upright Row","Landmine Press","Shrug","Y Raise",
  "Barbell Curl","Hammer Curl","Cable Curl","Preacher Curl","Triceps Pushdown","Skull Crusher","Close-Grip Press","Overhead Extension","Bench Dip","Farmer Carry",
  "Plank","Side Plank","Hanging Leg Raise","Cable Crunch","Russian Twist","Dead Bug","Ab Wheel","Mountain Climber","Pallof Press","Bicycle Crunch",
  "Treadmill Run","Bike Sprint","Rowing Machine","Jump Rope","Elliptical","Stair Climber","Battle Ropes","Sled Push","Assault Bike","Burpee",
  "Kettlebell Swing","Clean and Press","Thruster","Turkish Get-Up","Medicine Ball Slam","Renegade Row","Box Jump","Sandbag Carry","Man Maker","Step-Up",
  "Split Squat","Hack Squat","Good Morning","Glute Bridge","Seated Calf Raise","Reverse Fly","Machine Press","Machine Row","Inverted Row","Chin-Up",
  "Push Press","Single-Arm Row","Meadows Row","Chest-Supported Row","Sissy Squat","Nordic Curl","Cable Woodchop","Flutter Kick","Bear Crawl","Slam Ball Toss",
  "Ski Erg","Tempo Run","Incline Walk","Kettlebell Clean","Kettlebell Snatch","Dumbbell Snatch","Wall Ball","Rope Climb","Suitcase Carry","Z Press",
  "Copenhagen Plank","Dragon Flag","Step Mill","Trap Bar Deadlift","Pendlay Row","Seal Row","Decline Press","Svend Press","Pec Deck","Reverse Lunge"
];

function categoryForExercise(name: string, index: number): (typeof categories)[number] {
  const value = name.toLowerCase();
  if (/(rowing machine|treadmill|bike|jump rope|elliptical|stair|battle ropes|sled push|assault bike|burpee|ski erg|tempo run|incline walk|step mill)/.test(value)) return "cardio";
  if (/(plank|leg raise|crunch|russian twist|dead bug|ab wheel|mountain climber|pallof|bicycle|woodchop|flutter|copenhagen|dragon flag)/.test(value)) return "core";
  if (/(kettlebell|clean|thruster|turkish|get-up|medicine|renegade|box jump|sandbag|man maker|wall ball|bear crawl|slam ball|suitcase|farmer carry|dumbbell snatch)/.test(value)) return "full body";
  if (/(squat|leg press|romanian|lunge|leg curl|leg extension|calf|hip thrust|goblet|split squat|hack squat|good morning|glute|sissy|nordic|trap bar|step-up|reverse lunge)/.test(value)) return "legs";
  if (/(overhead press|dumbbell press|lateral|rear delt|arnold|face pull|upright|landmine|shrug|y raise|reverse fly|push press|z press)/.test(value)) return "shoulders";
  if (/(curl|triceps|skull crusher|close-grip|overhead extension|bench dip)/.test(value)) return "arms";
  if (/(pull-up|pulldown|barbell row|cable row|deadlift|machine row|inverted row|chin-up|single-arm row|meadows|chest-supported|pendlay|seal row|rope climb)/.test(value)) return "back";
  if (/(bench press|incline press|push-up|cable fly|chest dip|machine press|decline|svend|pec deck)/.test(value)) return "chest";
  return categories[index % categories.length];
}

type FoodSeed = [string, string, number, number, number, number, number, number, number, number?];
const foods: FoodSeed[] = [
  ["chicken breast","Meat & Poultry",165,31,0,3.6,0,0,74,100],["chicken thigh","Meat & Poultry",209,26,0,10.9,0,0,95,100],["turkey breast","Meat & Poultry",135,30,0,1,0,0,55,100],["lean beef","Meat & Poultry",176,27,0,7,0,0,65,100],["ground beef","Meat & Poultry",254,26,0,17,0,0,72,100],["lamb","Meat & Poultry",294,25,0,21,0,0,72,100],["duck","Meat & Poultry",337,19,0,28,0,0,59,100],["chicken wings","Meat & Poultry",203,30,0,8,0,0,87,100],["chicken drumstick","Meat & Poultry",172,28,0,5.7,0,0,95,100],["beef steak","Meat & Poultry",271,25,0,19,0,0,58,100],
  ["salmon","Fish & Seafood",208,20,0,13,0,0,59,100],["tuna","Fish & Seafood",132,28,0,1,0,0,47,100],["cod","Fish & Seafood",82,18,0,0.7,0,0,54,100],["shrimp","Fish & Seafood",99,24,0.2,0.3,0,0,111,100],["sardines","Fish & Seafood",208,25,0,11,0,0,505,100],["tilapia","Fish & Seafood",96,20,0,1.7,0,0,52,100],["mackerel","Fish & Seafood",205,19,0,14,0,0,90,100],["prawns","Fish & Seafood",99,24,0.2,0.3,0,0,111,100],["crab","Fish & Seafood",97,19,0,1.5,0,0,1072,100],["fish fillet","Fish & Seafood",120,22,0,3,0,0,70,100],
  ["egg","Eggs & Dairy",155,13,1.1,11,0,1.1,124,50],["egg white","Eggs & Dairy",52,11,0.7,0.2,0,0.7,166,33],["whole milk","Eggs & Dairy",61,3.2,4.8,3.3,0,5,43,240],["skim milk","Eggs & Dairy",34,3.4,5,0.1,0,5,42,240],["greek yogurt","Eggs & Dairy",59,10,3.6,0.4,0,3.2,36,170],["cheddar cheese","Eggs & Dairy",403,25,1.3,33,0,0.5,621,28],["cottage cheese","Eggs & Dairy",98,11,3.4,4.3,0,2.7,364,100],["butter","Eggs & Dairy",717,0.9,0.1,81,0,0.1,11,14],["cream","Eggs & Dairy",340,2.1,2.8,36,0,2.9,38,30],["mozzarella","Eggs & Dairy",280,28,3.1,17,0,1,627,28],
  ["white rice cooked","Rice, Bread & Grains",130,2.7,28,0.3,0.4,0.1,1,150],["brown rice cooked","Rice, Bread & Grains",123,2.7,25.6,1,1.8,0.2,4,150],["basmati rice cooked","Rice, Bread & Grains",121,3.5,25,0.4,0.4,0,1,150],["oats","Rice, Bread & Grains",389,17,66,7,10,1,2,40],["pasta cooked","Rice, Bread & Grains",131,5,25,1.1,1.8,0.6,6,140],["whole wheat bread","Rice, Bread & Grains",247,13,41,4.2,7,6,400,30],["white bread","Rice, Bread & Grains",265,9,49,3.2,2.7,5,491,30],["tortilla","Rice, Bread & Grains",304,8,50,8,3,2,600,45],["quinoa cooked","Rice, Bread & Grains",120,4.4,21,1.9,2.8,0.9,7,150],["potato","Rice, Bread & Grains",77,2,17,0.1,2.2,0.8,6,170],
  ["banana","Fruits",89,1.1,23,0.3,2.6,12,1,118],["apple","Fruits",52,0.3,14,0.2,2.4,10,1,180],["orange","Fruits",47,0.9,12,0.1,2.4,9,0,130],["mango","Fruits",60,0.8,15,0.4,1.6,14,1,165],["grapes","Fruits",69,0.7,18,0.2,0.9,15,2,100],["strawberries","Fruits",32,0.7,7.7,0.3,2,4.9,1,150],["blueberries","Fruits",57,0.7,14,0.3,2.4,10,1,150],["dates","Fruits",282,2.5,75,0.4,8,63,2,24],["watermelon","Fruits",30,0.6,7.6,0.2,0.4,6.2,1,280],["avocado","Fruits",160,2,9,15,7,0.7,7,150],
  ["broccoli","Vegetables",34,2.8,7,0.4,2.6,1.7,33,90],["spinach","Vegetables",23,2.9,3.6,0.4,2.2,0.4,79,30],["carrot","Vegetables",41,0.9,10,0.2,2.8,4.7,69,60],["cucumber","Vegetables",15,0.7,3.6,0.1,0.5,1.7,2,100],["tomato","Vegetables",18,0.9,3.9,0.2,1.2,2.6,5,120],["onion","Vegetables",40,1.1,9.3,0.1,1.7,4.2,4,110],["lettuce","Vegetables",15,1.4,2.9,0.2,1.3,0.8,28,50],["bell pepper","Vegetables",31,1,6,0.3,2.1,4.2,4,120],["peas","Vegetables",81,5.4,14,0.4,5.7,5.7,5,80],["sweet corn","Vegetables",86,3.2,19,1.2,2.7,6.3,15,100],
  ["almonds","Nuts & Dry Fruits",579,21,22,50,12,4,1,28],["walnuts","Nuts & Dry Fruits",654,15,14,65,6.7,2.6,2,28],["cashews","Nuts & Dry Fruits",553,18,30,44,3.3,5.9,12,28],["pistachios","Nuts & Dry Fruits",560,20,28,45,10,7.7,1,28],["peanuts","Nuts & Dry Fruits",567,26,16,49,8.5,4,18,28],["raisins","Nuts & Dry Fruits",299,3.1,79,0.5,3.7,59,11,40],["dried apricots","Nuts & Dry Fruits",241,3.4,63,0.5,7.3,53,10,40],["dates dried","Nuts & Dry Fruits",282,2.5,75,0.4,8,63,2,24],["mixed nuts","Nuts & Dry Fruits",607,19,21,54,8,4,5,28],["peanut butter","Nuts & Dry Fruits",588,25,20,50,6,9,17,32],
  ["olive oil","Oils, Butter & Sauces",884,0,0,100,0,0,2,13.5],["vegetable oil","Oils, Butter & Sauces",884,0,0,100,0,0,0,13.5],["sunflower oil","Oils, Butter & Sauces",884,0,0,100,0,0,0,13.5],["coconut oil","Oils, Butter & Sauces",862,0,0,100,0,0,0,13.5],["ghee","Oils, Butter & Sauces",900,0,0,100,0,0,0,13.5],["butter","Oils, Butter & Sauces",717,0.9,0.1,81,0,0.1,11,14],["mayonnaise","Oils, Butter & Sauces",680,1,0.6,75,0,0.6,635,15],["ketchup","Oils, Butter & Sauces",112,1.3,26,0.2,0.3,22,907,15],["bbq sauce","Oils, Butter & Sauces",172,0.8,40,0.6,0.6,33,900,18],["soy sauce","Oils, Butter & Sauces",53,8,4.9,0.6,0.8,0.4,5493,15],
  ["chocolate bar","Snacks & Sweets",535,7.7,59,30,3.4,52,79,45],["chips","Snacks & Sweets",536,7,53,35,4.8,0.5,525,28],["cookies","Snacks & Sweets",488,6,68,22,2,28,400,30],["ice cream","Snacks & Sweets",207,3.5,24,11,0.7,21,80,100],["cake","Snacks & Sweets",350,5,55,14,1,35,300,80],["donut","Snacks & Sweets",452,5,51,25,1.9,24,326,60],["protein bar","Snacks & Sweets",350,30,32,11,6,12,220,60],["granola bar","Snacks & Sweets",471,10,64,20,5,24,294,40],["candy","Snacks & Sweets",394,0,98,0.2,0,70,38,30],["popcorn","Snacks & Sweets",387,13,78,4.5,15,0.9,8,30],
  ["coca cola","Drinks & Soda",42,0,10.6,0,0,10.6,4,330],["pepsi","Drinks & Soda",43,0,11,0,0,11,4,330],["orange juice","Drinks & Soda",45,0.7,10.4,0.2,0.2,8.4,1,240],["apple juice","Drinks & Soda",46,0.1,11.3,0.1,0.2,9.6,4,240],["milkshake","Drinks & Soda",112,3.9,18,3,0.5,16,95,300],["energy drink","Drinks & Soda",45,0,11,0,0,11,40,250],["sports drink","Drinks & Soda",26,0,6.4,0,0,5.9,45,500],["black coffee","Drinks & Soda",2,0.1,0,0,0,0,2,240],["tea with sugar","Drinks & Soda",20,0,5,0,0,5,1,240],["water","Drinks & Soda",0,0,0,0,0,0,0,250]
];

async function main() {
  const password = await bcrypt.hash("vitarivo123", 12);
  const user = await prisma.user.upsert({
    where: { email: "demo@vitarivo.com" },
    update: {
      name: "Demo Athlete",
      password
    },
    create: {
      name: "Demo Athlete", email: "demo@vitarivo.com", password,
      profile: { create: { username: "demoathlete", phone: "555-0100", age: 31, gender: "Not specified", height: 178, currentWeight: 78.5, targetWeight: 76, fitnessGoal: "strength", activity: "Very active", experienceLevel: "intermediate", unit: "metric", bio: "Training for strength, endurance, and recovery.", location: "Berlin" } },
      goal: { create: { dailyCalories: 2400, proteinGoal: 170, carbsGoal: 260, fatGoal: 75, fiberGoal: 32, waterGoal: 3200, weeklyWorkoutGoal: 5, stepsGoal: 10000, sleepGoal: 8, targetWeight: 76, bodyFatGoal: 15 } },
      userGoal: { create: { dailyCalories: 2400, proteinGoal: 170, carbsGoal: 260, fatGoal: 75, fiberGoal: 32, waterGoal: 3200, weeklyWorkoutGoal: 5, stepsGoal: 10000, sleepGoal: 8, targetWeight: 76, bodyFatGoal: 15 } },
      settings: { create: {} }, notifications: { create: {} }
    }
  });

  await prisma.profile.upsert({
    where: { userId: user.id },
    update: { username: "demoathlete", phone: "555-0100", age: 31, gender: "Not specified", height: 178, currentWeight: 78.5, targetWeight: 76, fitnessGoal: "strength", activity: "Very active", experienceLevel: "intermediate", unit: "metric", bio: "Training for strength, endurance, and recovery.", location: "Berlin" },
    create: { userId: user.id, username: "demoathlete", phone: "555-0100", age: 31, gender: "Not specified", height: 178, currentWeight: 78.5, targetWeight: 76, fitnessGoal: "strength", activity: "Very active", experienceLevel: "intermediate", unit: "metric", bio: "Training for strength, endurance, and recovery.", location: "Berlin" }
  });
  const goalData = { dailyCalories: 2400, proteinGoal: 170, carbsGoal: 260, fatGoal: 75, fiberGoal: 32, waterGoal: 3200, weeklyWorkoutGoal: 5, stepsGoal: 10000, sleepGoal: 8, targetWeight: 76, bodyFatGoal: 15 };
  await prisma.goal.upsert({ where: { userId: user.id }, update: goalData, create: { userId: user.id, ...goalData } });
  await prisma.userGoal.upsert({ where: { userId: user.id }, update: goalData, create: { userId: user.id, ...goalData } });
  await prisma.userSettings.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
  await prisma.notificationSettings.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });

  for (let i = 0; i < 104; i++) {
    const name = `${baseNames[i % baseNames.length]}${i >= baseNames.length ? ` ${Math.floor(i / baseNames.length) + 1}` : ""}`;
    const category = categoryForExercise(name, i);
    const exerciseData = {
      name, category, muscleGroup: category, targetMuscles: `${category} primary muscles`, secondaryMuscles: "core, stabilizers, grip",
      equipment: i % 4 === 0 ? "Bodyweight" : i % 4 === 1 ? "Dumbbells" : i % 4 === 2 ? "Barbell" : "Cable or machine",
      difficulty: i % 3 === 0 ? "beginner" : i % 3 === 1 ? "intermediate" : "advanced",
      recommendedSets: 3 + (i % 3), recommendedReps: i % 5 === 0 ? "30-45 sec" : "8-12", recommendedRest: i % 2 ? "60 sec" : "90 sec",
      instructions: "Set up with control, brace, move through a full pain-free range, and finish each rep with stable posture.",
      perfectForm: "Brace your core and set your shoulders|Move slowly through the lowering phase|Pause briefly in the strongest position|Drive with control and keep joints stacked|Stop if form breaks",
      commonMistakes: "Rushing reps, losing core tension, shortening range of motion, and using load that forces compensation.",
      safetyTips: "Warm up first, keep breathing, use a spotter for heavy lifts, and choose pain-free ranges.",
      videoUrl: exerciseVideos[category],
      imageUrl: null,
      caloriesPerMinute: 5 + (i % 7)
    };
    await prisma.exercise.upsert({
      where: { name },
      update: exerciseData,
      create: exerciseData
    });
  }

  for (const [name, category, calories, protein, carbs, fat, fiber, sugar, sodium, servingSizeGram] of foods) {
    await prisma.food.upsert({
      where: { name_category: { name, category } },
      update: { defaultUnit: "grams", caloriesPer100g: calories, proteinPer100g: protein, carbsPer100g: carbs, fatPer100g: fat, fiberPer100g: fiber, sugarPer100g: sugar, sodiumPer100g: sodium, servingSizeGram: servingSizeGram ?? 100, verified: true },
      create: { name, category, defaultUnit: "grams", caloriesPer100g: calories, proteinPer100g: protein, carbsPer100g: carbs, fatPer100g: fat, fiberPer100g: fiber, sugarPer100g: sugar, sodiumPer100g: sodium, servingSizeGram: servingSizeGram ?? 100, verified: true }
    });
  }

  await prisma.meal.deleteMany({ where: { userId: user.id } });
  await prisma.workout.deleteMany({ where: { userId: user.id } });
  await prisma.plannedWorkout.deleteMany({ where: { userId: user.id } });
  await prisma.workoutTemplate.deleteMany({ where: { userId: user.id } });
  await prisma.weightEntry.deleteMany({ where: { userId: user.id } });
  await prisma.waterEntry.deleteMany({ where: { userId: user.id } });
  await prisma.favoriteMeal.deleteMany({ where: { userId: user.id } });

  const today = new Date();
  async function seedMeal(name: string, type: string, date: Date, items: { food: string; category: string; amount: number; cookingMethod?: string; oilType?: string; oilAmount?: number; oilUnit?: string }[], notes?: string) {
    const rows = [];
    for (const item of items) {
      const food = await prisma.food.findUnique({ where: { name_category: { name: item.food, category: item.category } } });
      if (!food) continue;
      rows.push(calculateIngredientNutrition({ foodId: food.id, name: food.name, category: food.category, amount: item.amount, unit: "grams", cookingMethod: item.cookingMethod ?? "raw", oilType: item.oilType, oilAmount: item.oilAmount, oilUnit: item.oilUnit, food }));
    }
    const totals = calculateMealTotals(rows);
    await prisma.meal.create({ data: { userId: user.id, name, type, date, notes, source: "seed", ...totals, ingredients: { create: rows } } });
  }

  await seedMeal("Chicken rice power bowl", "Lunch", today, [
    { food: "chicken breast", category: "Meat & Poultry", amount: 200, cookingMethod: "grilled" },
    { food: "white rice cooked", category: "Rice, Bread & Grains", amount: 150 },
    { food: "broccoli", category: "Vegetables", amount: 100 },
    { food: "olive oil", category: "Oils, Butter & Sauces", amount: 13.5 }
  ], "Balanced lunch with grilled chicken, rice, broccoli, and oil.");
  await seedMeal("Greek yogurt oats", "Breakfast", today, [
    { food: "greek yogurt", category: "Eggs & Dairy", amount: 220 },
    { food: "oats", category: "Rice, Bread & Grains", amount: 50 },
    { food: "blueberries", category: "Fruits", amount: 80 }
  ], "High-protein breakfast.");
  await seedMeal("Salmon potatoes", "Dinner", subDays(today, 1), [
    { food: "salmon", category: "Fish & Seafood", amount: 180, cookingMethod: "baked", oilType: "olive oil", oilAmount: 1, oilUnit: "tbsp" },
    { food: "potato", category: "Rice, Bread & Grains", amount: 250 },
    { food: "spinach", category: "Vegetables", amount: 80 }
  ], "Baked salmon dinner.");
  await prisma.favoriteMeal.create({ data: { userId: user.id, foodName: "Chicken rice power bowl", category: "Lunch", calories: 720, protein: 58, carbs: 78, fat: 18, fiber: 7, sugar: 5, sodium: 620, servingSize: "1 bowl" } });
  await prisma.workout.createMany({ data: [
    { userId: user.id, exerciseName: "Bench Press", category: "chest", sets: 4, reps: 6, weight: 90, duration: 35, restTime: "120 sec", caloriesBurned: 280, notes: "Top set felt crisp", date: today, completed: true },
    { userId: user.id, exerciseName: "Rowing Machine", category: "cardio", duration: 25, caloriesBurned: 310, notes: "Intervals", date: subDays(today, 1), completed: true }
  ]});
  const bench = await prisma.exercise.findFirst({ where: { name: "Bench Press" } });
  await prisma.workoutTemplate.create({ data: { userId: user.id, name: "Upper Strength", goal: "strength", notes: "Reuse weekly", exercises: { create: [{ exerciseId: bench?.id, name: "Bench Press", sets: 4, reps: "5", restTime: "120 sec", notes: "Heavy but clean" }] } } });
  await prisma.plannedWorkout.create({ data: { userId: user.id, title: "Tomorrow Push Plan", goal: "muscle gain", date: addDays(today, 1), exercises: { create: [{ exerciseId: bench?.id, name: "Bench Press", sets: 4, reps: "8", restTime: "90 sec", notes: "Controlled reps" }] } } });
  await prisma.weightEntry.createMany({ data: [20, 10, 0].map((d, i) => ({ userId: user.id, weight: 80 - i * 0.8, bodyFat: 18 - i * 0.5, date: subDays(today, d), notes: i === 2 ? "Current" : "Check-in" })) });
  await prisma.waterEntry.createMany({ data: [{ userId: user.id, amountMl: 500, date: today }, { userId: user.id, amountMl: 1000, date: today }, { userId: user.id, amountMl: 2500, date: subDays(today, 1) }] });
  console.log("Seeded Vitarivo v2 with 104 exercises, foods, templates, planned workouts, and demo data.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => prisma.$disconnect());
