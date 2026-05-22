import { userCrud } from "@/lib/crud"; import { favoriteMealSchema } from "@/lib/validations";
const c = userCrud("favoriteMeal", favoriteMealSchema, []);
export const GET = c.GET; export const POST = c.POST;
