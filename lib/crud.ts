import { NextResponse } from "next/server";
import { ZodSchema } from "zod";
import { apiError, parseJson, requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { toDate } from "@/lib/utils";

export function userCrud(model: keyof typeof prisma, schema: ZodSchema<any>, dateFields: string[] = ["date"]) {
  const db = prisma[model] as any;
  return {
    async GET(request: Request) {
      const { userId, response } = await requireUser(); if (response) return response;
      const search = new URL(request.url).searchParams.get("search") ?? "";
      const where: any = { userId };
      if (search) where.OR = ["foodName", "exerciseName", "title", "name"].map((key) => ({ [key]: { contains: search } }));
      return NextResponse.json(await db.findMany({ where, orderBy: { createdAt: "desc" } }).catch(() => db.findMany({ where })));
    },
    async POST(request: Request) {
      try {
        const { userId, response } = await requireUser(); if (response) return response;
        const input = await parseJson(request, schema);
        for (const field of dateFields) if (input[field]) input[field] = toDate(input[field]);
        const nested = input.exercises ? { exercises: { create: input.exercises } } : {};
        delete input.exercises;
        return NextResponse.json(await db.create({ data: { ...input, userId, ...nested } }), { status: 201 });
      } catch (error) { return apiError(error); }
    },
    async PUT(request: Request, id: string) {
      try {
        const { userId, response } = await requireUser(); if (response) return response;
        const input = await parseJson(request, schema);
        for (const field of dateFields) if (input[field]) input[field] = toDate(input[field]);
        const exercises = input.exercises; delete input.exercises;
        await db.updateMany({ where: { id, userId }, data: input });
        if (exercises && model === "plannedWorkout") { await prisma.plannedWorkoutExercise.deleteMany({ where: { plannedWorkoutId: id } }); await prisma.plannedWorkoutExercise.createMany({ data: exercises.map((e: any) => ({ ...e, plannedWorkoutId: id })) }); }
        if (exercises && model === "workoutTemplate") { await prisma.workoutTemplateExercise.deleteMany({ where: { templateId: id } }); await prisma.workoutTemplateExercise.createMany({ data: exercises.map((e: any) => ({ ...e, templateId: id })) }); }
        return NextResponse.json(await db.findUnique({ where: { id } }));
      } catch (error) { return apiError(error); }
    },
    async DELETE(id: string) {
      const { userId, response } = await requireUser(); if (response) return response;
      await db.deleteMany({ where: { id, userId } });
      return NextResponse.json({ ok: true });
    }
  };
}
