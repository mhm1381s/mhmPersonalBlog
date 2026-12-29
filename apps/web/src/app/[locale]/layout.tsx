import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { isLocale } from "@mh/core";
import { messages } from "@mh/i18n";
import { Theme } from "@/components/controls";
import { siteUrl } from "@/lib/site";
import "@fontsource-variable/vazirmatn";
import "@/styles/globals.css";
import "@/styles/studio.css";
import "@/styles/public.css";

export const metadata: Metadata = {
  metadataBase:new URL(siteUrl()), title:{default:"MHMirzakhani",template:"%s · MHMirzakhani"},
  description:"The personal website of Mohammad Hossein Mirzakhani.",
  icons:{icon:"/icon.svg"},
};
export default async function RootLayout({children,params}:Readonly<{
  children:React.ReactNode; params:Promise<{locale:string}>;
}>) {
  const {locale} = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);
  return <html lang={locale} dir={locale === "fa" ? "rtl" : "ltr"} suppressHydrationWarning>
    <body>
      <NextIntlClientProvider locale={locale} messages={messages[locale]}>
        <Theme>{children}</Theme>
      </NextIntlClientProvider>
    </body>
  </html>;
}
