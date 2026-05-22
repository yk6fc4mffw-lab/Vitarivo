"use client";
import * as React from "react";
import { addDays, format, getDay, isSameDay, startOfMonth } from "date-fns";
import { Button, Card, Field, PageTitle, Select, useToast } from "@/components/ui";
import { sum } from "@/lib/utils";

export default function Page() {
  const { toast } = useToast();
  const [data, setData] = React.useState<any>({ meals: [], workouts: [], water: [], weights: [], planned: [] });
  const [selected, setSelected] = React.useState(new Date());
  const load = React.useCallback(async () => {
    const [meals, workouts, water, weights, planned] = await Promise.all(["meals", "workouts", "water-entries", "weight-entries", "planned-workouts"].map(x => fetch(`/api/${x}`).then(r => r.json())));
    setData({ meals, workouts, water, weights, planned });
  }, []);
  React.useEffect(() => { load(); }, [load]);

  const first = startOfMonth(selected);
  const start = addDays(first, -getDay(first));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const onDate = (arr: any[]) => arr.filter(i => isSameDay(new Date(i.date), selected));

  async function quick(fd: FormData) {
    const type = String(fd.get("type"));
    const endpoint = type === "meal" ? "/api/meals" : type === "workout" ? "/api/workouts" : type === "planned" ? "/api/planned-workouts" : type === "water" ? "/api/water-entries" : "/api/weight-entries";
    const base: any = { date: format(selected, "yyyy-MM-dd") };
    const body = type === "meal"
      ? { ...base, name: "Calendar meal", type: "Snack", notes: "Quick calendar add", ingredients: [{ name: "protein bar", category: "Snacks & Sweets", amount: 1, unit: "serving", cookingMethod: "raw", caloriesPer100g: 350, proteinPer100g: 30, carbsPer100g: 32, fatPer100g: 11, fiberPer100g: 6, sugarPer100g: 12, sodiumPer100g: 220, servingSizeGram: 60 }] }
      : type === "workout" ? { ...base, exerciseName: "Calendar workout", category: "full body", sets: 3, reps: 10, weight: 0, duration: 30, caloriesBurned: 200, completed: true }
      : type === "planned" ? { ...base, title: "Planned workout", goal: "general fitness", exercises: [] }
      : type === "water" ? { ...base, amountMl: 500 }
      : { ...base, weight: 78 };
    const r = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    toast(r.ok ? "Added from calendar" : "Calendar add failed", r.ok ? "ok" : "error");
    load();
  }

  const meals = onDate(data.meals), workouts = onDate(data.workouts), water = onDate(data.water), weights = onDate(data.weights), planned = onDate(data.planned);
  return <div className="space-y-5"><PageTitle eyebrow="Monthly view" title="Calendar" /><div className="grid gap-4 xl:grid-cols-[1fr_380px]"><Card className="p-5"><h2 className="font-black">{format(selected, "MMMM yyyy")}</h2><div className="mt-4 grid grid-cols-7 gap-2">{days.map(d => { const count = [...data.meals, ...data.workouts, ...data.water, ...data.weights, ...data.planned].filter((i: any) => isSameDay(new Date(i.date), d)).length; return <Button key={d.toISOString()} variant={isSameDay(d, selected) ? "primary" : "secondary"} className="h-20 flex-col" onClick={() => setSelected(d)}>{format(d, "d")}{count > 0 && <span className="rounded-full bg-accent px-2 text-xs">{count}</span>}</Button>; })}</div></Card><Card className="p-5"><h2 className="font-black">{format(selected, "MMM d")} details</h2><p className="mt-3 text-sm text-muted-foreground">Meals {meals.length} • Calories {sum(meals, (m: any) => m.calories)} • Protein {sum(meals, (m: any) => m.protein)}g • Workouts {workouts.length} • Planned {planned.length} • Water {sum(water, (w: any) => w.amountMl)} ml • Weight {weights.at(-1)?.weight ?? "-"}</p><div className="mt-4 grid gap-2">{meals.map((m: any) => <div key={m.id} className="rounded-xl bg-muted p-3 text-sm"><b>{m.name}</b> • {m.type} • {Math.round(m.calories)} kcal</div>)}{planned.map((p: any) => <div key={p.id} className="rounded-xl bg-muted p-3 text-sm"><b>{p.title}</b> • planned</div>)}</div><form action={quick} className="mt-4 grid gap-2"><Field label="Add item"><Select name="type"><option value="meal">Meal</option><option value="workout">Workout</option><option value="planned">Planned workout</option><option value="water">Water</option><option value="weight">Weight</option></Select></Field><Button>Add to selected date</Button></form></Card></div></div>;
}
