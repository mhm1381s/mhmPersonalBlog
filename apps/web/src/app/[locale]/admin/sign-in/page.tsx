import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AuthError, authConfigured, needsOwnerSetup, ownerSession, setupOwner, signIn } from "@mh/auth";
import { LogIn } from "lucide-react";
import { isLocale } from "@mh/core";
import { messages } from "@mh/i18n";
import { SiteShell } from "@/components/shell";
import { localePath } from "@/lib/site";

export default async function SignIn({params,searchParams}:{
  params:Promise<{locale:string}>;searchParams:Promise<{error?:string;setup?:string;recovered?:string}>;
}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  if (await ownerSession()) redirect(localePath(locale,"admin"));
  const t = messages[locale];
  const {error,setup,recovered} = await searchParams;
  const returnPath = localePath(locale,"admin");
  const loginPath = returnPath+"/sign-in";
  const initializing = await needsOwnerSetup();

  async function login(form:FormData) {
    "use server";
    if (!authConfigured()) return;
    try {
      await signIn("credentials",{email:String(form.get("email")??""),password:String(form.get("password")??""),redirectTo:returnPath});
    } catch (error) {
      if (error instanceof AuthError) redirect(loginPath+"?error=1");
      throw error;
    }
  }

  async function initialize(form:FormData) {
    "use server";
    const email = String(form.get("email")??"");
    const password = String(form.get("password")??"");
    const code = String(form.get("code")??"");
    if (password !== form.get("confirm") || !await setupOwner(email,password,code)) redirect(loginPath+"?error=1");
    redirect(loginPath+"?setup=ok");
  }

  return <SiteShell locale={locale} alternate="admin/sign-in">
    <section className="signin form-section">
      <h1>{t.signin}</h1>
      <p>{!authConfigured() ? t.authUnavailable : initializing ? t.setupBody : t.signinBody}</p>
      {error && <p role="alert" className="failure">{t.accessDenied}</p>}
      {setup === "ok" && <p role="status">{t.setupDone}</p>}
      {recovered === "ok" && <p role="status">{t.recoveryDone}</p>}
      {authConfigured() && (initializing ?
        <form className="owner-form" action={initialize}>
          <label>{t.ownerEmail}<input name="email" type="email" autoComplete="username" required maxLength={254} dir="ltr"/></label>
          <label>{t.activationCode}<input name="code" autoComplete="one-time-code" required maxLength={128} dir="ltr"/></label>
          <label>{t.ownerPassword}<input name="password" type="password" autoComplete="new-password" required minLength={14} maxLength={128} dir="ltr"/></label>
          <label>{t.confirmPassword}<input name="confirm" type="password" autoComplete="new-password" required minLength={14} maxLength={128} dir="ltr"/></label>
          <button className="button primary">{t.activateStudio}</button>
        </form> : <form className="owner-form" action={login}>
          <label>{t.ownerEmail}<input name="email" type="email" autoComplete="username" required maxLength={254} dir="ltr"/></label>
          <label>{t.ownerPassword}<input name="password" type="password" autoComplete="current-password" required maxLength={128} dir="ltr"/></label>
          <button className="button primary"><LogIn size={18}/>{t.ownerLogin}</button>
        </form>)}
      {!initializing && <Link href={returnPath+"/forgot-password"}>{t.forgotPassword}</Link>}
      <Link href={localePath(locale)}>{t.backHome}</Link>
    </section>
  </SiteShell>;
}
