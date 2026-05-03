import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";

import { exchangeOAuthIdentity } from "@/lib/api";

declare module "next-auth" {
  interface Session {
    user_id: string;
    blackbox_session_token: string;
    blackbox_session_expires_ns: number;
    user: {
      email: string;
      name?: string | null;
      image?: string | null;
    };
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    user_id?: string;
    blackbox_session_token?: string;
    blackbox_session_expires_ns?: number;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google, GitHub],
  session: { strategy: "jwt" },
  callbacks: {
    /**
     * Called once on initial sign-in (when account+profile are present)
     * and on every subsequent token refresh. We only do the Blackbox
     * exchange the FIRST time — the resulting session_token + expiry
     * stick on the JWT (encrypted, in an httpOnly cookie) for the rest
     * of the user's session.
     */
    async jwt({ token, account, profile, user }) {
      if (account && profile) {
        try {
          const exchanged = await exchangeOAuthIdentity({
            provider: account.provider,
            subject: account.providerAccountId,
            email: (user?.email ?? (profile as { email?: string }).email ?? "").trim(),
            display_name:
              user?.name ??
              (profile as { name?: string }).name ??
              null,
          });
          token.user_id = exchanged.user_id;
          token.blackbox_session_token = exchanged.session_token;
          token.blackbox_session_expires_ns = exchanged.expires_ns;
        } catch (err) {
          // Sign-in is rejected if Blackbox refuses (e.g. OAuth re-bind
          // conflict). Surface the error in dev; in prod this becomes a
          // generic auth failure on the user-facing side.
          console.error("[auth] Blackbox OAuth exchange failed:", err);
          throw err;
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (token.user_id) session.user_id = token.user_id;
      if (token.blackbox_session_token)
        session.blackbox_session_token = token.blackbox_session_token;
      if (token.blackbox_session_expires_ns)
        session.blackbox_session_expires_ns = token.blackbox_session_expires_ns;
      return session;
    },
  },
  pages: {
    signIn: "/",
  },
});
