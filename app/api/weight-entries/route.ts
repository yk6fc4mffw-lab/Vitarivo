import { userCrud } from "@/lib/crud"; import { weightSchema } from "@/lib/validations";
const c = userCrud("weightEntry", weightSchema);
export const GET = c.GET; export const POST = c.POST;
