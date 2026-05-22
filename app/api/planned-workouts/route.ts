import { userCrud } from "@/lib/crud"; import { plannedWorkoutSchema } from "@/lib/validations";
const c = userCrud("plannedWorkout", plannedWorkoutSchema);
export const GET = c.GET; export const POST = c.POST;
