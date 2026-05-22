import { NextResponse } from "next/server";
import OpenAI from "openai";
import { z } from "zod";
import { apiError, parseJson, requireUser } from "@/lib/api";

const requestSchema = z.object({
  goal: z.string().min(1),
  daysPerWeek: z.coerce.number().int().min(1).max(7),
  equipment: z.string().min(1),
  experienceLevel: z.string().min(1),
  targetMuscles: z.string().default("full body"),
  durationMinutes: z.coerce.number().int().min(15).max(180).default(45)
});

function demoPlan(input: Required<z.infer<typeof requestSchema>>) {
  const split = ["Push strength", "Lower body", "Pull and core", "Conditioning", "Full body"].slice(0, input.daysPerWeek);
  return {
    setupRequired: !process.env.OPENAI_API_KEY,
    goal: input.goal,
    notes: process.env.OPENAI_API_KEY ? "Generated with AI. Review form and safety notes before training." : "Demo plan because OPENAI_API_KEY is not configured.",
    days: split.map((title, index) => ({
      day: index + 1,
      title,
      durationMinutes: input.durationMinutes,
      exercises: [
        { name: index % 2 ? "Goblet squat" : "Dumbbell bench press", muscleGroup: index % 2 ? "legs" : "chest", sets: 3, reps: "8-12", rest: "75 sec", formTips: "Control the lowering phase and keep your brace tight.", commonMistakes: "Rushing reps or losing neutral spine.", safetyNotes: "Use a load you can stop cleanly before form breaks." },
        { name: index % 2 ? "Romanian deadlift" : "Seated row", muscleGroup: index % 2 ? "hamstrings" : "back", sets: 3, reps: "10-12", rest: "75 sec", formTips: "Move through a comfortable range and pause briefly at the hard point.", commonMistakes: "Shrugging shoulders or bouncing reps.", safetyNotes: "Stop for sharp pain and reduce load when needed." },
        { name: "Plank", muscleGroup: "core", sets: 3, reps: "30-45 sec", rest: "45 sec", formTips: "Keep ribs down and glutes lightly squeezed.", commonMistakes: "Sagging hips.", safetyNotes: "Switch to an easier variation if your low back takes over." }
      ]
    }))
  };
}

export async function POST(request: Request) {
  try {
    const { response } = await requireUser();
    if (response) return response;
    const parsed = await parseJson(request, requestSchema);
    const input = { ...parsed, targetMuscles: parsed.targetMuscles ?? "full body", durationMinutes: parsed.durationMinutes ?? 45 };
    if (!process.env.OPENAI_API_KEY) return NextResponse.json(demoPlan(input));

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [{
        role: "user",
        content: `Create a weekly workout plan as strict JSON. Inputs: goal=${input.goal}, daysPerWeek=${input.daysPerWeek}, equipment=${input.equipment}, experienceLevel=${input.experienceLevel}, targetMuscles=${input.targetMuscles}, durationMinutes=${input.durationMinutes}. Return {goal, notes, days:[{day,title,durationMinutes,exercises:[{name,muscleGroup,sets,reps,rest,formTips,commonMistakes,safetyNotes}]}]}.`
      }]
    });
    return NextResponse.json(JSON.parse(completion.choices[0]?.message?.content || "{}"));
  } catch (error) {
    return apiError(error);
  }
}
