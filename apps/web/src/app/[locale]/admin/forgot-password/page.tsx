import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { recoverOwner, recoveryConfigured } from "@mh/auth";
import { isLocale } from "@mh/core";
import { messages } from "@mh/i18n";
import { z } from "zod";
import { SiteShell } from "@/components/shell";
import { localePath } from "@/lib/site";

export const metadata = {robots:{index:false,follow:false}};
const recoveryForm = z.object({email:z.string().email().max(254),code:z.string().trim().regex(/^[a-f0-9]{64}$/i),password:z.string().min(14).max(128),confirm:z.string().min(14).max(128)});

export default async function ForgotPassword({params,searchParams}:{
  params:Promise<{locale:string}>;searchParams:Promise<{error?:string}>;
}) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  const t = messages[locale];
  const {error} = await searchParams;
  const loginPath = localePath(locale,"admin")+"/sign-in";
  const recoveryPath = localePath(locale,"admin")+"/forgot-password";

  async function recover(form:FormData) {
    "use server";
    const result = recoveryForm.safeParse({email:form.get("email"),code:form.get("code"),password:form.get("password"),confirm:form.get("confirm")});
    if (!result.success || result.data.password !== result.data.confirm || !await recoverOwner(result.data.email,result.data.password,result.data.code))
      redirect(recoveryPath+"?error=1");
    redirect(loginPath+"?recovered=ok");
  }

  return <SiteShell locale={locale} alternate="admin/forgot-password">
    <section className="signin form-section">
      <h1>{t.forgotPassword}</h1>
      <p>{recoveryConfigured() ? t.recoveryBody : t.recoveryUnavailable}</p>
      {error && <p role="alert" className="failure">{t.recoveryDenied}</p>}
      {recoveryConfigured() && <form className="owner-form" action={recover}>
        <label>{t.ownerEmail}<input name="email" type="email" autoComplete="username" required maxLength={254} dir="ltr"/></label>
        <label>{t.recoveryCode}<input name="code" autoComplete="one-time-code" required minLength={64} maxLength={64} dir="ltr"/></label>
        <label>{t.newPassword}<input name="password" type="password" autoComplete="new-password" required minLength={14} maxLength={128} dir="ltr"/></label>
        <label>{t.confirmPassword}<input name="confirm" type="password" autoComplete="new-password" required minLength={14} maxLength={128} dir="ltr"/></label>
        <button className="button primary">{t.resetPassword}</button>
      </form>}
      <Link href={loginPath}>{t.ownerLogin}</Link>
    </section>
  </SiteShell>;
}
