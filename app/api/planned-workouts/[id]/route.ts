import { NextResponse } from "next/server"; import { userCrud } from "@/lib/crud"; import { requireUser } from "@/lib/api"; import { prisma } from "@/lib/prisma"; import { plannedWorkoutSchema } from "@/lib/validations";
const c = userCrud("plannedWorkout", plannedWorkoutSchema);
type RouteContext = { params: Promise<{ id: string }> };
export const PUT = async (r: Request, x: RouteContext) => c.PUT(r, (await x.params).id);
export const DELETE = async (_: Request, x: RouteContext) => c.DELETE((await x.params).id);
export async function PATCH(_: Request, { params }: RouteContext) { const { id } = await params; const { userId, response } = await requireUser(); if (response) return response; const p = await prisma.plannedWorkout.update({ where: { id, userId: userId! }, data: { completed: true, completedAt: new Date() }, include: { exercises: true } }); for (const e of p.exercises) await prisma.workout.create({ data: { userId: userId!, exerciseName: e.name, category: "full body", sets: e.sets, reps: parseInt(e.reps) || 10, restTime: e.restTime, duration: 30, caloriesBurned: 220, notes: e.notes, date: p.date, completed: true, plannedWorkoutId: p.id } }); return NextResponse.json(p); }
