import { cache } from "react";
import { getProfile } from "@mh/database";
import type { Kind, Locale } from "@mh/core";
import type { Metadata } from "next";

export const profile = cache(getProfile);
export const localePath = (locale:Locale, path = "") => "/" + locale + (path ? "/" + path : "");
export const entryPath = (kind:Kind, slug:string) => kind + "/" + encodeURIComponent(slug);
export const mediaPath = (id:string, download = false) => "/api/media/" + id + (download ? "?download=1" : "");
export const siteUrl = () => new URL(process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://"+process.env.VERCEL_PROJECT_PRODUCTION_URL : "http://localhost:3000")).origin;

export function localizedMetadata(locale:Locale, title:string, description:string, path:string, otherPath?:string, image?:string):Metadata {
  const canonical = localePath(locale,path);
  const other = locale === "en" ? "fa" : "en";
  return {
    title,description,
    alternates:{canonical,types:{"application/rss+xml":"/rss/"+locale},languages:{[locale]:canonical,...(otherPath !== undefined ? {[other]:localePath(other,otherPath)} : {})}},
    openGraph:{title,description,url:canonical,locale:locale === "fa" ? "fa_IR" : "en_US", ...(image ? {images:[image]} : {})},
  };
}

export function queryString(values:Record<string,string|number|undefined>) {
  const params = new URLSearchParams();
  for (const [key,value] of Object.entries(values)) if (value) params.set(key,String(value));
  const result = params.toString();
  return result ? "?" + result : "";
}

