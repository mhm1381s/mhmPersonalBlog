"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ownerSession } from "@mh/auth";
import { entrySchema, isKind, isLocale, locales, profileSchema, termSchema } from "@mh/core";
import { deleteEntry, deleteTerm, detachAsset, saveEntry, saveProfile, saveTerm, updateAsset } from "@mh/database";
import { removeUpload } from "@mh/storage";

export type Result = {message?:"saved"|"invalid"|"conflict"|"serverError"|"fileInUse";href?:string};

const value = (form:FormData,key:string) => String(form.get(key) ?? "").trim();
const list = (form:FormData,key:string) => value(form,key).split(/\r?\n/).map((text) => text.trim()).filter(Boolean);
const uuid = z.uuid();
const invalid:Result = {message:"invalid"};

function failure(error:unknown):Result {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("INVALID_")) return invalid;
  if (message.includes("CONSTRAINT")) return {message:"conflict"};
  console.error("CMS storage operation failed",error instanceof Error ? error.name : "Error");
  return {message:"serverError"};
}

function refresh() {
  revalidatePath("/[locale]","layout");
  revalidatePath("/sitemap.xml");
}

export async function writeEntry(_previous:Result,form:FormData):Promise<Result> {
  if (!await ownerSession()) return invalid;
  const locale = value(form,"locale");
  const kind = value(form,"kind");
  const existingId = value(form,"id");
  if (!isLocale(locale) || !isKind(kind) || (existingId && !uuid.safeParse(existingId).success)) return invalid;
  const id = existingId || randomUUID();
  const translations = Object.fromEntries(locales.map((language) => {
    const translation = Object.fromEntries(["slug","title","summary","body"].map((key) => [key,value(form,language+"."+key)]));
    return [language,Object.values(translation).some(Boolean) ? {...translation,visible:form.has(language+".visible")} : undefined];
  }));
  const parsed = entrySchema.safeParse({
    ...translations,kind,status:value(form,"intent"),visibility:value(form,"visibility"),
    featured:form.has("featured"),story:form.has("story"),category:value(form,"category") || null,
    tags:form.getAll("tags"),media:form.getAll("media"),album:value(form,"album") || null,
    repository:value(form,"repository"),demo:value(form,"demo"),projectStatus:value(form,"projectStatus"),
  });
  if (!parsed.success) return invalid;
  try {

    await saveEntry(id,parsed.data,Boolean(existingId));
    refresh();
    return {message:"saved",href:!existingId ? "/"+locale+"/admin/"+kind+"/"+id : undefined};
  } catch (error) { return failure(error); }
}

export async function removeEntry(_previous:Result,form:FormData):Promise<Result> {
  if (!await ownerSession()) return invalid;
  const [id,kind,locale] = ["id","kind","locale"].map((key) => value(form,key));
  if (!uuid.safeParse(id).success || !isKind(kind) || !isLocale(locale)) return invalid;
  try {
    await deleteEntry(id,kind);
    refresh();
    return {message:"saved",href:"/"+locale+"/admin/"+kind};
  } catch (error) { return failure(error); }
}

export async function writeProfile(_previous:Result,form:FormData):Promise<Result> {
  if (!await ownerSession()) return invalid;
  const localized = Object.fromEntries(locales.map((locale) => [locale,{
    ...Object.fromEntries(["name","headline","role","bio"].map((key) => [key,value(form,locale+"."+key)])),
    ...Object.fromEntries(["education","experience","certifications","interests","focus"].map((key) => [key,list(form,locale+"."+key)])),
  }]));
  const labels = form.getAll("linkLabel");
  const urls = form.getAll("linkUrl");
  const parsed = profileSchema.safeParse({
    ...localized,tech:list(form,"tech"),brand:value(form,"brand"),
    links:labels.map((label,i) => ({label,url:urls[i]})).filter(({label,url}) => label || url),
    portrait:value(form,"portrait") || null,outdoors:value(form,"outdoors") || null,resume:value(form,"resume") || null,
  });
  if (!parsed.success) return invalid;
  try { await saveProfile(parsed.data); refresh(); return {message:"saved"}; }
  catch (error) { return failure(error); }
}

export async function writeTerm(_previous:Result,form:FormData):Promise<Result> {
  if (!await ownerSession()) return invalid;
  const id = value(form,"id") || randomUUID();
  if (!uuid.safeParse(id).success) return invalid;
  try {
    if (value(form,"intent") === "delete") await deleteTerm(id);
    else {
      const parsed = termSchema.safeParse({type:value(form,"type"),labels:{en:value(form,"en"),fa:value(form,"fa")}});
      if (!parsed.success) return invalid;
      await saveTerm(id,parsed.data);
    }
    refresh();
    return {message:"saved"};
  } catch (error) { return failure(error); }
}

export async function writeMedia(_previous:Result,form:FormData):Promise<Result> {
  if (!await ownerSession()) return invalid;
  const id = value(form,"id");
  if (!uuid.safeParse(id).success) return invalid;
  try {
    if (value(form,"intent") === "delete") {
      const asset = await detachAsset(id);
      if (asset) await removeUpload(asset.key,asset.width);
    } else {
      const parsed = z.tuple([z.string().max(280),z.string().max(280)]).safeParse([value(form,"altEn"),value(form,"altFa")]);
      if (!parsed.success) return invalid;
      await updateAsset(id,...parsed.data);
    }
    refresh();
    return {message:"saved"};
  } catch (error) {
    if (error instanceof Error && error.message.includes("CONSTRAINT")) return {message:"fileInUse"};
    return failure(error);
  }
}
