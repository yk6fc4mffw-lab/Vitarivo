import { userCrud } from "@/lib/crud"; import { waterSchema } from "@/lib/validations";
const c = userCrud("waterEntry", waterSchema);
export const GET = c.GET; export const POST = c.POST;
