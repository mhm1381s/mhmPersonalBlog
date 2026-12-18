import NextAuth from "next-auth";
export { AuthError } from "next-auth";
import GitHub from "next-auth/providers/github";

import { ownerMatches } from "./owner.ts";

const isOwner = (value:unknown) => ownerMatches(value,process.env.ADMIN_GITHUB_ID);

export function authConfigured() {
  if (process.env.VERCEL === "1" && !process.env.TURSO_DATABASE_URL && !process.env.DATABASE_URL) return false;
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_GITHUB_ID &&
    process.env.AUTH_GITHUB_SECRET && isOwner(process.env.ADMIN_GITHUB_ID));
}

export const {auth,handlers,signIn,signOut} = NextAuth({
  trustHost: true,
  providers:[GitHub],
  session:{strategy:"jwt",maxAge:60 * 60 * 8},
  callbacks:{
    signIn({account,profile}) {
      return account?.provider === "github" && isOwner(account.providerAccountId) && isOwner(profile?.id);
    },
    jwt({token,account}) {
      if (account?.provider === "github") token.githubId = account.providerAccountId;
      return isOwner(token.githubId) ? token : null;
    },
    session({session,token}) {
      return {...session,ownerId:isOwner(token.githubId) ? String(token.githubId) : undefined};
    },
  },
});

export async function ownerSession() {
  if (!authConfigured()) return false;
  const session = await auth() as ({ownerId?:string} | null);
  return isOwner(session?.ownerId);
}
