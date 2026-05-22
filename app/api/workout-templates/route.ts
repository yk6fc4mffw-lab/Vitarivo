import { userCrud } from "@/lib/crud"; import { templateSchema } from "@/lib/validations";
const c = userCrud("workoutTemplate", templateSchema, []);
export const GET = c.GET; export const POST = c.POST;
