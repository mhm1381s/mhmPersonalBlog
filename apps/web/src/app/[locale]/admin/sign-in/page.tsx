import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthError } from "@mh/auth";
import { Github } from "lucide-react";
import { authConfigured, ownerSession, signIn } from "@mh/auth";
import { isLocale } from "@mh/core";
import { messages } from "@mh/i18n";
import { SiteShell } from "@/components/shell";
import { localePath } from "@/lib/site";

export default async function SignIn({params,searchParams}:{
  params:Promise<{locale:string}>;searchParams:Promise<{error?:string}>;
}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  if (await ownerSession()) redirect(localePath(locale,"admin"));
  const t = messages[locale];
  const {error} = await searchParams;
  const returnPath = localePath(locale,"admin");
  async function login() {
    "use server";
    if (!authConfigured()) return;
    try { await signIn("github",{redirectTo:returnPath}); }
    catch (error) {
      if (error instanceof AuthError) redirect(returnPath+"/sign-in?error=1");
      throw error;
    }
  }
  return <SiteShell locale={locale} alternate="admin/sign-in">
    <section className="signin form-section">
      <h1>{t.signin}</h1>
      <p>{authConfigured() ? t.signinBody : t.authUnavailable}</p>
      {error && <p role="alert" className="failure">{t.accessDenied}</p>}
      {authConfigured() && <form action={login}><button className="button primary"><Github size={18}/>{t.githubSignin}</button></form>}
      <Link href={localePath(locale)}>{t.backHome}</Link>
    </section>
  </SiteShell>;
}
