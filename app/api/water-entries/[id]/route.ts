import { userCrud } from "@/lib/crud"; import { waterSchema } from "@/lib/validations";
const c = userCrud("waterEntry", waterSchema);
type RouteContext = { params: Promise<{ id: string }> };
export const PUT = async (r: Request, x: RouteContext) => c.PUT(r, (await x.params).id);
export const DELETE = async (_: Request, x: RouteContext) => c.DELETE((await x.params).id);
