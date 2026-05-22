"use client";
/* eslint-disable @next/next/no-img-element */

import * as React from "react";
import { Camera, ChevronDown, ChevronUp, Plus, Save, Search, Trash2, Utensils } from "lucide-react";
import { Button, Card, Field, Input, PageTitle, Select, Textarea, useToast } from "@/components/ui";
import { calculateIngredientNutrition, calculateMealTotals, COOKING_METHODS, FOOD_CATEGORIES, MEAL_TYPES, OIL_TYPES, OIL_UNITS, UNITS, type IngredientInput } from "@/lib/nutrition";
import { isoDate } from "@/lib/utils";

type Food = IngredientInput & {
  id: string;
  name: string;
  category: string;
  defaultUnit: string;
  verified: boolean;
};

type Meal = {
  id: string;
  name: string;
  type: string;
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
  notes?: string | null;
  ingredients: (ReturnType<typeof calculateIngredientNutrition> & { id: string })[];
};

const tabs = ["Log Meal", "Food Library", "Scan Meal", "Meal History"] as const;
const oilMethods = new Set(["pan fried", "deep fried", "roasted", "baked"]);
const cleanUnit = (unit: string) => unit === "g" ? "grams" : unit === "kg" ? "kilograms" : unit;
const metric = (value: number, suffix = "g") => `${Math.round(value * 10) / 10}${suffix}`;

function ingredientFromFood(food: Food): IngredientInput {
  return {
    foodId: food.id,
    name: food.name,
    category: food.category,
    amount: 100,
    unit: "grams",
    cookingMethod: "raw",
    caloriesPer100g: food.caloriesPer100g,
    proteinPer100g: food.proteinPer100g,
    carbsPer100g: food.carbsPer100g,
    fatPer100g: food.fatPer100g,
    fiberPer100g: food.fiberPer100g,
    sugarPer100g: food.sugarPer100g,
    sodiumPer100g: food.sodiumPer100g,
    servingSizeGram: food.servingSizeGram
  };
}

export default function MealsPage() {
  const { toast } = useToast();
  const [active, setActive] = React.useState<(typeof tabs)[number]>("Log Meal");
  const [foods, setFoods] = React.useState<Food[]>([]);
  const [meals, setMeals] = React.useState<Meal[]>([]);
  const [category, setCategory] = React.useState<string>(FOOD_CATEGORIES[0]);
  const [search, setSearch] = React.useState("");
  const [mealName, setMealName] = React.useState("Chicken rice lunch");
  const [mealType, setMealType] = React.useState<(typeof MEAL_TYPES)[number]>("Lunch");
  const [date, setDate] = React.useState(isoDate());
  const [notes, setNotes] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [ingredients, setIngredients] = React.useState<IngredientInput[]>([]);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [scanRows, setScanRows] = React.useState<IngredientInput[]>([]);
  const [scanName, setScanName] = React.useState("Scanned meal");
  const [scanNote, setScanNote] = React.useState("");
  const [loadingScan, setLoadingScan] = React.useState(false);

  async function load() {
    const [foodRes, mealRes] = await Promise.all([fetch("/api/foods"), fetch("/api/meals")]);
    setFoods(await foodRes.json());
    setMeals(await mealRes.json());
  }

  React.useEffect(() => { load(); }, []);

  const visibleFoods = foods.filter((food) => (!category || food.category === category) && food.name.toLowerCase().includes(search.toLowerCase()));
  const calculated = ingredients.map(calculateIngredientNutrition);
  const totals = calculateMealTotals(calculated);
  const scanCalculated = scanRows.map(calculateIngredientNutrition);
  const scanTotals = calculateMealTotals(scanCalculated);

  function updateRow(index: number, patch: Partial<IngredientInput>, scanned = false) {
    const setter = scanned ? setScanRows : setIngredients;
    setter((rows) => rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  }

  function addFood(food: Food, scanned = false) {
    const row = ingredientFromFood(food);
    (scanned ? setScanRows : setIngredients)((rows) => [...rows, row]);
    setActive(scanned ? "Scan Meal" : "Log Meal");
  }

  function addBlank(scanned = false) {
    const row: IngredientInput = { name: "Custom food", category, amount: 100, unit: "grams", cookingMethod: "raw", caloriesPer100g: 0, proteinPer100g: 0, carbsPer100g: 0, fatPer100g: 0, fiberPer100g: 0, sugarPer100g: 0, sodiumPer100g: 0 };
    (scanned ? setScanRows : setIngredients)((rows) => [...rows, row]);
  }

  async function saveMeal(scanned = false) {
    const rows = scanned ? scanRows : ingredients;
    const name = scanned ? scanName : mealName;
    if (!rows.length) return toast("Add at least one ingredient first", "error");
    const response = await fetch(editingId && !scanned ? `/api/meals/${editingId}` : "/api/meals", {
      method: editingId && !scanned ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, type: mealType, date, notes: scanned ? scanNote : notes, source: scanned ? "ai-scan" : "manual", ingredients: rows })
    });
    if (!response.ok) return toast("Meal could not be saved", "error");
    toast(scanned ? "Scanned meal saved" : editingId ? "Meal updated" : "Meal logged");
    setIngredients([]);
    setScanRows([]);
    setEditingId(null);
    setActive("Meal History");
    await load();
  }

  async function deleteMeal(id: string) {
    if (!window.confirm("Delete this meal?")) return;
    const response = await fetch(`/api/meals/${id}`, { method: "DELETE" });
    toast(response.ok ? "Meal deleted" : "Delete failed", response.ok ? "ok" : "error");
    await load();
  }

  function editMeal(meal: Meal) {
    setMealName(meal.name);
    setMealType(meal.type as (typeof MEAL_TYPES)[number]);
    setDate(String(meal.date).slice(0, 10));
    setNotes(meal.notes ?? "");
    setIngredients(meal.ingredients.map((item) => ({
      foodId: item.foodId,
      name: item.name,
      category: item.category,
      amount: item.amount,
      unit: item.unit,
      cookingMethod: item.cookingMethod,
      oilType: item.oilType,
      oilAmount: item.oilAmount,
      oilUnit: item.oilUnit,
      caloriesPer100g: item.amountInGrams ? (item.calories - item.oilCalories) / item.amountInGrams * 100 : 0,
      proteinPer100g: item.amountInGrams ? item.protein / item.amountInGrams * 100 : 0,
      carbsPer100g: item.amountInGrams ? item.carbs / item.amountInGrams * 100 : 0,
      fatPer100g: item.amountInGrams ? item.fat / item.amountInGrams * 100 : 0,
      fiberPer100g: item.amountInGrams ? item.fiber / item.amountInGrams * 100 : 0,
      sugarPer100g: item.amountInGrams ? item.sugar / item.amountInGrams * 100 : 0,
      sodiumPer100g: item.amountInGrams ? item.sodium / item.amountInGrams * 100 : 0
    })));
    setEditingId(meal.id);
    setActive("Log Meal");
  }

  async function scanPhoto(formData: FormData) {
    setLoadingScan(true);
    const file = formData.get("image") as File | null;
    if (file) setPreview(URL.createObjectURL(file));
    const response = await fetch("/api/meal-scan", { method: "POST", body: formData });
    const result = await response.json();
    setLoadingScan(false);
    if (!response.ok) return toast(result.error || "Scan failed", "error");
    setScanNote(result.notes ?? "");
    setScanRows((result.foods ?? []).map((food: any) => ({
      name: food.name,
      category: food.category || FOOD_CATEGORIES[0],
      amount: Number(food.quantity || food.amount || 100),
      unit: cleanUnit(food.unit || "grams"),
      cookingMethod: "raw",
      caloriesPer100g: Number(food.calories || 0) / Number(food.quantity || food.amount || 100) * 100,
      proteinPer100g: Number(food.protein || 0) / Number(food.quantity || food.amount || 100) * 100,
      carbsPer100g: Number(food.carbs || 0) / Number(food.quantity || food.amount || 100) * 100,
      fatPer100g: Number(food.fat || 0) / Number(food.quantity || food.amount || 100) * 100,
      fiberPer100g: Number(food.fiber || 0) / Number(food.quantity || food.amount || 100) * 100,
      sugarPer100g: Number(food.sugar || 0) / Number(food.quantity || food.amount || 100) * 100,
      sodiumPer100g: Number(food.sodium || 0) / Number(food.quantity || food.amount || 100) * 100
    })));
    toast(result.setupRequired ? "Demo scan ready. Add OPENAI_API_KEY for live AI." : "AI estimate ready");
  }

  const Builder = ({ rows, scanned = false }: { rows: IngredientInput[]; scanned?: boolean }) => (
    <div className="grid gap-3">
      {rows.map((row, index) => {
        const value = calculateIngredientNutrition(row);
        const showOil = oilMethods.has(row.cookingMethod ?? "raw");
        return <Card key={index} className="p-4">
          <div className="grid gap-3 lg:grid-cols-6">
            <Field label="Food"><Input value={row.name} onChange={(e) => updateRow(index, { name: e.target.value }, scanned)} /></Field>
            <Field label="Category"><Select value={row.category ?? ""} onChange={(e) => updateRow(index, { category: e.target.value }, scanned)}>{FOOD_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</Select></Field>
            <Field label="Amount"><Input type="number" value={row.amount} onChange={(e) => updateRow(index, { amount: Number(e.target.value) }, scanned)} /></Field>
            <Field label="Unit"><Select value={row.unit} onChange={(e) => updateRow(index, { unit: e.target.value }, scanned)}>{UNITS.map((item) => <option key={item}>{item}</option>)}</Select></Field>
            <Field label="Cooking"><Select value={row.cookingMethod} onChange={(e) => updateRow(index, { cookingMethod: e.target.value }, scanned)}>{COOKING_METHODS.map((item) => <option key={item}>{item}</option>)}</Select></Field>
            <div className="flex items-end"><Button type="button" variant="danger" onClick={() => (scanned ? setScanRows : setIngredients)((items) => items.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4" />Remove</Button></div>
          </div>
          {showOil && <div className="mt-3 grid gap-3 md:grid-cols-3">
            <Field label="Oil type"><Select value={row.oilType ?? "olive oil"} onChange={(e) => updateRow(index, { oilType: e.target.value }, scanned)}>{OIL_TYPES.map((item) => <option key={item}>{item}</option>)}</Select></Field>
            <Field label="Oil amount"><Input type="number" value={row.oilAmount ?? 0} onChange={(e) => updateRow(index, { oilAmount: Number(e.target.value), oilType: row.oilType ?? "olive oil", oilUnit: row.oilUnit ?? "tbsp" }, scanned)} /></Field>
            <Field label="Oil unit"><Select value={row.oilUnit ?? "tbsp"} onChange={(e) => updateRow(index, { oilUnit: e.target.value }, scanned)}>{OIL_UNITS.map((item) => <option key={item}>{item}</option>)}</Select></Field>
          </div>}
          <div className="mt-3 grid gap-2 rounded-xl bg-muted p-3 text-sm md:grid-cols-4">
            <b>{metric(value.calories, " kcal")}</b><span>P {metric(value.protein)}</span><span>C {metric(value.carbs)}</span><span>F {metric(value.fat)}</span>
            <span>Fiber {metric(value.fiber)}</span><span>Sugar {metric(value.sugar)}</span><span>Sodium {metric(value.sodium, "mg")}</span><span>{value.calculationNote}</span>
          </div>
        </Card>;
      })}
    </div>
  );

  return <div className="space-y-6">
    <PageTitle eyebrow="Nutrition command center" title="Meals" />
    <div className="flex flex-wrap gap-2">{tabs.map((tab) => <Button key={tab} type="button" variant={active === tab ? "primary" : "secondary"} onClick={() => setActive(tab)}>{tab}</Button>)}</div>

    {active === "Log Meal" && <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <Card className="p-5">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Meal name"><Input value={mealName} onChange={(e) => setMealName(e.target.value)} /></Field>
            <Field label="Meal type"><Select value={mealType} onChange={(e) => setMealType(e.target.value as (typeof MEAL_TYPES)[number])}>{MEAL_TYPES.map((item) => <option key={item}>{item}</option>)}</Select></Field>
            <Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            <div className="flex items-end"><Button type="button" onClick={() => saveMeal()}><Save className="h-4 w-4" />Save meal</Button></div>
          </div>
          <Textarea className="mt-3" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Card>
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><PageTitle eyebrow="Ingredient calculator" title="Meal Builder" /><Button type="button" variant="secondary" onClick={() => addBlank()}><Plus className="h-4 w-4" />Add ingredient</Button></div>
          <Builder rows={ingredients} />
          {!ingredients.length && <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Choose foods from the library or add a custom ingredient to start calculating.</div>}
        </Card>
      </div>
      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="text-xl font-black">Live totals</h2>
          <p className="mt-1 text-sm text-muted-foreground">Nutrition values are estimates based on selected food and portion.</p>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><b>{metric(totals.calories, " kcal")}</b><span>Protein {metric(totals.protein)}</span><span>Carbs {metric(totals.carbs)}</span><span>Fat {metric(totals.fat)}</span><span>Fiber {metric(totals.fiber)}</span><span>Sugar {metric(totals.sugar)}</span><span>Sodium {metric(totals.sodium, "mg")}</span></div>
          <div className="mt-4 space-y-2 text-xs text-muted-foreground">{calculated.map((item, index) => <p key={index}>{item.calculationNote}</p>)}</div>
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center gap-2"><Search className="h-4 w-4" /><Input placeholder="Search foods" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Select value={category} onChange={(e) => setCategory(e.target.value)}>{FOOD_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</Select>
          <div className="mt-3 max-h-[520px] space-y-2 overflow-auto">{visibleFoods.slice(0, 30).map((food) => <button key={food.id} type="button" onClick={() => addFood(food)} className="w-full rounded-xl border bg-card p-3 text-left hover:bg-muted"><b>{food.name}</b><p className="text-xs text-muted-foreground">{food.category} • {metric(food.caloriesPer100g ?? 0, " kcal")} per 100g • P {metric(food.proteinPer100g ?? 0)} C {metric(food.carbsPer100g ?? 0)} F {metric(food.fatPer100g ?? 0)}</p></button>)}</div>
        </Card>
      </div>
    </div>}

    {active === "Food Library" && <div className="space-y-4">
      <div className="grid gap-2 md:grid-cols-5">{FOOD_CATEGORIES.map((item) => <Button key={item} type="button" variant={category === item ? "primary" : "secondary"} onClick={() => setCategory(item)}>{item}</Button>)}</div>
      <Card className="p-5"><div className="mb-4 flex items-center gap-2"><Search className="h-4 w-4" /><Input placeholder="Search food database" value={search} onChange={(e) => setSearch(e.target.value)} /></div><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{visibleFoods.map((food) => <Card key={food.id} className="p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-black capitalize">{food.name}</h3><p className="text-xs text-muted-foreground">{food.category}</p></div><Button type="button" onClick={() => addFood(food)}><Plus className="h-4 w-4" />Add to meal</Button></div><div className="mt-3 grid grid-cols-2 gap-2 text-sm"><span>{metric(food.caloriesPer100g ?? 0, " kcal")} / 100g</span><span>Protein {metric(food.proteinPer100g ?? 0)}</span><span>Carbs {metric(food.carbsPer100g ?? 0)}</span><span>Fat {metric(food.fatPer100g ?? 0)}</span><span>Fiber {metric(food.fiberPer100g ?? 0)}</span><span>Sugar {metric(food.sugarPer100g ?? 0)}</span><span>Sodium {metric(food.sodiumPer100g ?? 0, "mg")}</span></div></Card>)}</div></Card>
    </div>}

    {active === "Scan Meal" && <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
      <Card className="p-5">
        <PageTitle eyebrow="AI photo scanner" title="Scan Meal" />
        <form action={scanPhoto} className="mt-4 grid gap-3"><Input name="image" type="file" accept="image/*" required /><Button disabled={loadingScan}><Camera className="h-4 w-4" />{loadingScan ? "Scanning..." : "Scan meal"}</Button></form>
        {preview && <img src={preview} alt="Meal preview" className="mt-4 aspect-video w-full rounded-xl object-cover" />}
        <p className="mt-4 text-sm text-amber-500">AI estimates are approximate. Confirm food and portion before saving.</p>
        {scanNote && <p className="mt-2 text-sm text-muted-foreground">{scanNote}</p>}
      </Card>
      <Card className="p-5">
        <div className="grid gap-3 md:grid-cols-4"><Field label="Meal name"><Input value={scanName} onChange={(e) => setScanName(e.target.value)} /></Field><Field label="Meal type"><Select value={mealType} onChange={(e) => setMealType(e.target.value as (typeof MEAL_TYPES)[number])}>{MEAL_TYPES.map((item) => <option key={item}>{item}</option>)}</Select></Field><Field label="Date"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field><div className="flex items-end gap-2"><Button type="button" variant="secondary" onClick={() => addBlank(true)}><Plus className="h-4 w-4" />Add ingredient</Button><Button type="button" onClick={() => saveMeal(true)}>Save meal</Button></div></div>
        <div className="mt-4"><Builder rows={scanRows} scanned /></div>
        <div className="mt-4 rounded-xl bg-muted p-4 text-sm"><b>{metric(scanTotals.calories, " kcal")}</b> • Protein {metric(scanTotals.protein)} • Carbs {metric(scanTotals.carbs)} • Fat {metric(scanTotals.fat)} • Fiber {metric(scanTotals.fiber)} • Sugar {metric(scanTotals.sugar)} • Sodium {metric(scanTotals.sodium, "mg")}</div>
      </Card>
    </div>}

    {active === "Meal History" && <div className="space-y-3">{meals.map((meal) => <Card key={meal.id} className="p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-black">{meal.name}</h3><p className="text-sm text-muted-foreground">{meal.type} • {String(meal.date).slice(0, 10)} • {metric(meal.calories, " kcal")} • P {metric(meal.protein)} C {metric(meal.carbs)} F {metric(meal.fat)} • Fiber {metric(meal.fiber)} Sugar {metric(meal.sugar)} Sodium {metric(meal.sodium, "mg")}</p></div><div className="flex gap-2"><Button type="button" variant="secondary" onClick={() => setExpanded(expanded === meal.id ? null : meal.id)}>{expanded === meal.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}Ingredients</Button><Button type="button" variant="secondary" onClick={() => editMeal(meal)}>Edit</Button><Button type="button" variant="danger" onClick={() => deleteMeal(meal.id)}>Delete</Button></div></div>{expanded === meal.id && <div className="mt-3 grid gap-2">{meal.ingredients.map((item) => <div key={item.id} className="rounded-xl bg-muted p-3 text-sm"><b>{item.name}</b> {metric(item.amount, item.unit)} • {item.calculationNote}</div>)}</div>}</Card>)}{!meals.length && <Card className="p-8 text-center text-muted-foreground"><Utensils className="mx-auto mb-2 h-8 w-8" />No meals logged yet.</Card>}</div>}
  </div>;
}
