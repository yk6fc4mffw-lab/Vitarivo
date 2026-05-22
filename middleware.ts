import { withAuth } from "next-auth/middleware";
export default withAuth({ pages: { signIn: "/login" } });
export const config = { matcher: ["/dashboard/:path*", "/meals/:path*", "/workouts/:path*", "/exercises/:path*", "/goals/:path*", "/weight/:path*", "/water/:path*", "/calendar/:path*", "/profile/:path*", "/settings/:path*"] };
