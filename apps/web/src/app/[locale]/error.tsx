"use client";
import { useTranslations } from "next-intl";
export default function ErrorPage({reset}:{reset:()=>void}) {
  const t = useTranslations();
  return <main className="wrap page-heading"><h1>{t("error")}</h1><button className="button primary" onClick={reset}>{t("retry")}</button></main>;
}
