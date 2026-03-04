import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: { signIn: "/" },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/api/collaborators/:path*",
    "/api/posts",
    "/api/publish",
    "/api/users/:path*",
    "/api/auth/change-password",
  ],
};
