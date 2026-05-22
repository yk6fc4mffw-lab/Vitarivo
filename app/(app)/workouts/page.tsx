"use client";
import * as React from "react";
import { CalendarPlus, CheckCircle2, Sparkles, Save } from "lucide-react";
import { Resource } from "@/components/resource";
import { Button, Card, Field, Input, PageTitle, Select, Textarea, useToast } from "@/components/ui";
import { exerciseCategories } from "@/lib/validations";
import { isoDate } from "@/lib/utils";

const fields = [{ name: "exerciseName", label: "Exercise", required: true }, { name: "category", label: "Category", type: "select" as const, options: [...exerciseCategories], required: true }, { name: "sets", label: "Sets", type: "number" as const }, { name: "reps", label: "Reps", type: "number" as const }, { name: "weight", label: "Weight", type: "number" as const }, { name: "duration", label: "Duration", type: "number" as const }, { name: "restTime", label: "Rest time" }, { name: "caloriesBurned", label: "Calories", type: "number" as const, required: true }, { name: "date", label: "Date", type: "date" as const, required: true }, { name: "completed", label: "Completed", type: "checkbox" as const }, { name: "notes", label: "Notes", type: "textarea" as const }];
const tabs = ["Workout Log", "Planner", "AI Plan"] as const;

export default function Page() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<(typeof tabs)[number]>("Workout Log");
  const [ex, setEx] = React.useState<any[]>([]);
  const [plans, setPlans] = React.useState<any[]>([]);
  const [aiPlan, setAiPlan] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);

  async function load() {
    const [exerciseRes, planRes] = await Promise.all([fetch("/api/exercises"), fetch("/api/planned-workouts")]);
    setEx(await exerciseRes.json());
    setPlans(await planRes.json());
  }
  React.useEffect(() => { load(); }, []);

  async function template(formData: FormData) {
    const name = String(formData.get("name"));
    const chosen = ex.slice(0, 4);
    const r = await fetch("/api/workout-templates", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, goal: "Reusable template", notes: "Saved from workout page", exercises: chosen.map(e => ({ exerciseId: e.id, name: e.name, sets: e.recommendedSets, reps: e.recommendedReps, restTime: e.recommendedRest, notes: e.perfectForm })) }) });
    toast(r.ok ? "Template saved" : "Template failed", r.ok ? "ok" : "error");
  }

  async function plan(formData: FormData) {
    const r = await fetch("/api/planned-workouts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: String(formData.get("title")), goal: "Manual plan", date: String(formData.get("date")), notes: "Editable planned workout", exercises: ex.slice(0, 3).map(e => ({ exerciseId: e.id, name: e.name, sets: e.recommendedSets, reps: e.recommendedReps, restTime: e.recommendedRest, notes: e.safetyTips })) }) });
    toast(r.ok ? "Planned workout saved" : "Plan failed", r.ok ? "ok" : "error");
    await load();
  }

  async function complete(id: string) {
    const r = await fetch(`/api/planned-workouts/${id}`, { method: "PATCH" });
    toast(r.ok ? "Workout completed" : "Could not complete", r.ok ? "ok" : "error");
    await load();
  }

  async function generate(formData: FormData) {
    setLoading(true);
    const r = await fetch("/api/generate-workout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goal: formData.get("goal"),
        daysPerWeek: formData.get("daysPerWeek"),
        equipment: formData.get("equipment"),
        experienceLevel: formData.get("experienceLevel"),
        targetMuscles: formData.get("targetMuscles"),
        durationMinutes: formData.get("durationMinutes")
      })
    });
    setLoading(false);
    const data = await r.json();
    if (!r.ok) return toast("Workout AI failed", "error");
    setAiPlan(data);
    toast(data.setupRequired ? "Demo AI plan ready" : "AI plan generated");
  }

  async function saveGeneratedPlan() {
    if (!aiPlan?.days?.length) return toast("Generate a plan first", "error");
    const start = new Date();
    for (const day of aiPlan.days) {
      const date = new Date(start);
      date.setDate(start.getDate() + Number(day.day || 1) - 1);
      await fetch("/api/planned-workouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: day.title,
          goal: aiPlan.goal,
          date: date.toISOString().slice(0, 10),
          notes: aiPlan.notes,
          exercises: (day.exercises ?? []).map((e: any) => ({ name: e.name, sets: Number(e.sets || 3), reps: String(e.reps || "8-12"), restTime: e.rest || "60-90 sec", notes: `${e.formTips || ""}\nMistakes: ${e.commonMistakes || ""}\nSafety: ${e.safetyNotes || ""}` }))
        })
      });
    }
    toast("Generated plan saved to calendar");
    await load();
  }

  return <div className="space-y-6">
    <PageTitle eyebrow="Training command center" title="Workouts" />
    <div className="flex flex-wrap gap-2">{tabs.map((item) => <Button key={item} type="button" variant={tab === item ? "primary" : "secondary"} onClick={() => setTab(item)}>{item}</Button>)}</div>
    {tab === "Workout Log" && <Resource title="Workout Log" endpoint="/api/workouts" fields={fields} initial={{ completed: true, date: isoDate(), caloriesBurned: 180 }} columns={[{ key: "exerciseName", label: "Exercise" }, { key: "sets", label: "Sets" }, { key: "reps", label: "Reps" }, { key: "weight", label: "Weight" }, { key: "completed", label: "Done" }, { key: "date", label: "Date", render: i => String(i.date).slice(0, 10) }]} />}
    {tab === "Planner" && <div className="grid gap-4 lg:grid-cols-2"><Card className="p-5"><PageTitle eyebrow="Reusable plans" title="Workout Templates" /><form action={template} className="mt-4 flex gap-2"><Input name="name" defaultValue="Strength Builder" /><Button><Save className="h-4 w-4" />Save template</Button></form></Card><Card className="p-5"><PageTitle eyebrow="Future training" title="Workout Planner" /><form action={plan} className="mt-4 grid gap-2 md:grid-cols-3"><Input name="title" defaultValue="Generated Push Day" /><Input name="date" type="date" defaultValue={isoDate()} /><Button><CalendarPlus className="h-4 w-4" />Plan</Button></form><div className="mt-4 grid gap-2">{plans.slice(0, 8).map(p => <div className="flex items-center justify-between rounded-xl bg-muted p-3" key={p.id}><span>{p.title} • {String(p.date).slice(0, 10)}</span><Button type="button" onClick={() => complete(p.id)}><CheckCircle2 className="h-4 w-4" />Complete</Button></div>)}</div></Card></div>}
    {tab === "AI Plan" && <div className="grid gap-5 lg:grid-cols-[380px_1fr]"><Card className="p-5"><PageTitle eyebrow="Workout AI" title="Generate Plan" /><form action={generate} className="mt-4 grid gap-3"><Field label="Goal"><Select name="goal" defaultValue="muscle gain"><option>muscle gain</option><option>fat loss</option><option>strength</option><option>general fitness</option></Select></Field><Field label="Days per week"><Input name="daysPerWeek" type="number" min={1} max={7} defaultValue={4} /></Field><Field label="Equipment"><Input name="equipment" defaultValue="dumbbells, bench, cables" /></Field><Field label="Experience level"><Select name="experienceLevel" defaultValue="intermediate"><option>beginner</option><option>intermediate</option><option>advanced</option></Select></Field><Field label="Target muscles"><Input name="targetMuscles" defaultValue="chest, back, legs, core" /></Field><Field label="Duration minutes"><Input name="durationMinutes" type="number" defaultValue={45} /></Field><Button disabled={loading}><Sparkles className="h-4 w-4" />{loading ? "Generating..." : "Generate plan"}</Button></form></Card><Card className="p-5"><div className="flex items-start justify-between gap-3"><PageTitle eyebrow="Editable weekly plan" title={aiPlan?.goal ?? "No plan yet"} /><Button type="button" onClick={saveGeneratedPlan}>Save planned workouts</Button></div>{aiPlan?.notes && <p className="mt-3 text-sm text-muted-foreground">{aiPlan.notes}</p>}<div className="mt-4 grid gap-3">{(aiPlan?.days ?? []).map((day: any) => <Card key={day.day} className="p-4"><h3 className="font-black">Day {day.day}: {day.title}</h3><div className="mt-3 grid gap-2">{(day.exercises ?? []).map((e: any, i: number) => <div key={`${day.day}-${i}`} className="rounded-xl bg-muted p-3 text-sm"><b>{e.name}</b> • {e.muscleGroup} • {e.sets} sets • {e.reps} • rest {e.rest}<p className="mt-1 text-muted-foreground">{e.formTips} Mistakes: {e.commonMistakes} Safety: {e.safetyNotes}</p></div>)}</div></Card>)}</div>{!aiPlan && <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">Generate a plan, review it, then save it to your calendar.</div>}</Card></div>}
  </div>;
}
