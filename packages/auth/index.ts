import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { getOwnerCredential, hasWritableDatabase, initializeOwnerCredential, recordOwnerAttempt, resetOwnerCredential } from "@mh/database";
import { makePasswordHash, ownerMatches, passwordMatches, setupCodeMatches, validPassword, recoveryDigest, recoveryCodeMatches } from "./owner.ts";
export { AuthError } from "next-auth";

const ownerEmail = () => process.env.ADMIN_EMAIL;
const isOwnerToken = (token: Record<string,unknown>) =>
  token.ownerProvider === "credentials" && token.ownerSubject === "owner" && ownerMatches(token.ownerEmail,ownerEmail());

export function authConfigured() {
  return hasWritableDatabase() && Boolean(process.env.AUTH_SECRET && ownerMatches(ownerEmail(),ownerEmail()));
}

export async function needsOwnerSetup() {
  return authConfigured() && Boolean(process.env.ADMIN_SETUP_TOKEN_SHA256) && !await getOwnerCredential();
}

export async function setupOwner(email:string,password:string,code:string) {
  if (!authConfigured() || !ownerMatches(email,ownerEmail()) || !validPassword(password) ||
      !setupCodeMatches(code,process.env.ADMIN_SETUP_TOKEN_SHA256)) return false;
  return initializeOwnerCredential(await makePasswordHash(password));
}

export function recoveryConfigured() {
  return authConfigured() && Boolean(recoveryDigest(process.env.ADMIN_RECOVERY_TOKEN_SHA256,process.env.ADMIN_RECOVERY_EXPIRES_AT));
}

export async function recoverOwner(email:string,password:string,code:string) {
  const expires = process.env.ADMIN_RECOVERY_EXPIRES_AT;
  const digest = recoveryDigest(process.env.ADMIN_RECOVERY_TOKEN_SHA256,expires);
  if (!authConfigured() || !digest || !ownerMatches(email,ownerEmail()) || !validPassword(password) ||
      !recoveryCodeMatches(code,digest)) return false;
  return resetOwnerCredential(await makePasswordHash(password),digest,Date.parse(expires ?? ""));
}

export const {auth,handlers,signIn,signOut} = NextAuth({
  trustHost:true,
  providers:[Credentials({
    credentials:{email:{type:"email"},password:{type:"password"}},
    async authorize({email,password}) {
      if (!authConfigured() || !ownerMatches(email,ownerEmail()) || !validPassword(password)) return null;
      const credential = await getOwnerCredential();
      if (!credential || credential.lockedUntil > Date.now()) return null;
      const valid = await passwordMatches(password,credential.passwordHash);
      if (!await recordOwnerAttempt(valid,Date.now(),credential.passwordHash)) return null;
      return {id:"owner",email:ownerEmail()?.trim().toLowerCase(),name:"MHMirzakhani",sessionVersion:credential.sessionVersion};
    },
  })],
  session:{strategy:"jwt",maxAge:60 * 60 * 8},
  callbacks:{
    async jwt({token,account,user}) {
      if (account) {
        if (account.provider !== "credentials" || user?.id !== "owner" || !ownerMatches(user.email,ownerEmail())) return null;
        token.ownerProvider = "credentials";
        token.ownerSubject = "owner";
        token.ownerEmail = user.email;
        token.sessionVersion = (user as {sessionVersion?:number}).sessionVersion;
      }
      if (!isOwnerToken(token)) return null;
      const credential = await getOwnerCredential();
      return (token.sessionVersion ?? 0) === (credential?.sessionVersion ?? 0) ? token : null;
    },
    session({session,token}) {
      return {...session,ownerId:isOwnerToken(token) ? "owner" : undefined};
    },
  },
});

export async function ownerSession() {
  if (!authConfigured()) return false;
  const session = await auth() as ({ownerId?:string} | null);
  return session?.ownerId === "owner";
}
