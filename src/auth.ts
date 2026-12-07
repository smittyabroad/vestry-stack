import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { BASE_PATH } from "@/lib/basePath";

// Optional Google sign-in. The whole app works anonymously; signing in only
// adds a "My rooms" view tied to the user's stable Google id.
//
// JWT session strategy = no database tables needed. We surface the Google
// account id (token.sub) as session.user.id and stamp it onto rooms created
// while signed in.
const googleConfigured =
  !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET;

export const { handlers, auth, signIn, signOut } = NextAuth({
  // The route handler (see api/auth/[...nextauth]/route.ts) re-adds the /vestry
  // prefix that Next strips, so Auth.js sees the full path here. Set AUTH_URL to
  // the public origin (e.g. https://joy-project.org/vestry/api/auth) in prod —
  // otherwise the Google redirect_uri is built from the container's internal
  // address (http://0.0.0.0:3100). Only AUTH_URL's origin rewrites the callback.
  basePath: `${BASE_PATH}/api/auth`,
  trustHost: true,
  session: { strategy: "jwt" },
  providers: googleConfigured
    ? [
        Google({
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
      ]
    : [],
  callbacks: {
    session({ session, token }) {
      if (session.user && token.sub) session.user.id = token.sub;
      return session;
    },
  },
});
