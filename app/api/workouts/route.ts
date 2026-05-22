import { userCrud } from "@/lib/crud"; import { workoutSchema } from "@/lib/validations";
const c = userCrud("workout", workoutSchema);
export const GET = c.GET; export const POST = c.POST;
