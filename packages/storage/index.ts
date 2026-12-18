import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { basename, extname, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import sharp from "sharp";

const allowed = new Map([
  [".jpg","image/jpeg"],[".jpeg","image/jpeg"],[".png","image/png"],[".webp","image/webp"],
  [".pdf","application/pdf"],[".txt","text/plain"],[".md","text/markdown"],
]);
const supportedKey = /^[a-f0-9-]{36}(?:-(?:640|1080))?\.(webp|pdf|txt|md)$/;
const imageWidths = [640,1080] as const;
type ImageWidth = (typeof imageWidths)[number];

export function imageVariant(key:string, width:number|null, requested:number) {
  const size = imageWidths.find((value) => value === requested);
  return size && width && size < width && key.endsWith(".webp") ? variantKey(key,size) : undefined;
}

function variantKey(key:string,width:ImageWidth) {
  return key.slice(0,-5) + "-" + width + ".webp";
}
export function getUploadLimit() {
  const max = process.env.VERCEL === "1" ? 4_000_000 : 12_000_000;
  const value = Number(process.env.UPLOAD_LIMIT_BYTES);
  return Number.isSafeInteger(value) && value > 0 ? Math.min(value,max) : max;
}

export class UploadError extends Error {}

export async function prepareUpload(file: File) {
  const filename = basename(file.name.replaceAll("\\","/")).normalize("NFC").replace(/[\u0000-\u001f\u007f]/g,"").slice(0,200);
  const extension = extname(filename).toLowerCase();
  const mime = allowed.get(extension);
  if (!mime || file.size < 1 || file.size > getUploadLimit()) throw new UploadError("unsupported");
  const suppliedMime = file.type.split(";")[0];
  const text = mime === "text/plain" || mime === "text/markdown";
  if (suppliedMime && suppliedMime !== mime && !(text && suppliedMime === "text/plain")) throw new UploadError("unsupported");
  const data = Buffer.from(await file.arrayBuffer());
  if (mime.startsWith("image/")) {
    try {
      const image = sharp(data,{limitInputPixels:30_000_000});
      const {format} = await image.metadata();
      if ("image/" + format !== mime) throw new UploadError("unsupported");
      const oriented = image.rotate();
      const {data:optimized,info} = await oriented.clone().resize({width:1920,height:1920,fit:"inside",withoutEnlargement:true})
        .webp({quality:86}).toBuffer({resolveWithObject:true});
      if (optimized.byteLength > getUploadLimit()) throw new UploadError("unsupported");
      const key = randomUUID()+".webp";
      const variants = await Promise.all(imageWidths.filter((width) => width < info.width).map(async (width) => ({
        key:variantKey(key,width),data:await oriented.clone().resize({width,withoutEnlargement:true}).webp({quality:82}).toBuffer(),
      })));
      return {data:optimized,key,variants,filename:filename.slice(0,-extension.length)+".webp",
        mime:"image/webp",width:info.width,height:info.height};
    } catch { throw new UploadError("unsupported"); }
  }
  if (mime === "application/pdf") {
    if (data.subarray(0,5).toString() !== "%PDF-" || !data.subarray(-4096).includes(Buffer.from("%%EOF"))) {
      throw new UploadError("unsupported");
    }
  } else {
    try {
      const decoded = new TextDecoder("utf-8",{fatal:true}).decode(data);
      if (decoded.includes("\0")) throw new Error("Binary text");
    } catch { throw new UploadError("unsupported"); }
  }
  return {data,key:randomUUID()+extension,filename,mime,width:null,height:null,variants:[]};
}

function isRemote() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return true;
  if (process.env.VERCEL === "1") throw new Error("Private Blob storage is not configured");
  return false;
}

function localPath(key:string) {
  if (!supportedKey.test(key)) throw new Error("Invalid storage key");
  return resolve(process.env.LOCAL_MEDIA_DIR || ".local/media",key);
}

export async function writeAsset(key:string, data:Buffer, contentType:string) {
  if (isRemote()) {
    await put("media/"+key,data,{access:"private",contentType,addRandomSuffix:false});
  } else {
    const path = localPath(key);
    await mkdir(resolve(path,".."),{recursive:true,mode:0o700});
    await writeFile(path,data,{flag:"wx",mode:0o600});
  }
}

export async function readAsset(key:string) {
  if (/^editorial\/[a-z0-9-]+(?:\.[a-z]{2})?\.(?:webp|md)$/.test(key)) {
    const file = resolve(key);
    try { return new Uint8Array(await readFile(/* turbopackIgnore: true */ file)); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      try { return new Uint8Array(await readFile(/* turbopackIgnore: true */ resolve("apps/web",key))); }
      catch (fallbackError) {
        if ((fallbackError as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw fallbackError;
      }
    }
  }
  if (isRemote()) {
    const result = await get("media/"+key,{access:"private"});
    return result?.statusCode === 200 ? result.stream : null;
  }
  try { return new Uint8Array(await readFile(/* turbopackIgnore: true */ localPath(key))); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function removeAsset(key:string) {
  if (isRemote()) { await del("media/"+key); return; }
  try { await unlink(localPath(key)); }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
}

export async function writeUpload(upload:Awaited<ReturnType<typeof prepareUpload>>) {
  const files = [{key:upload.key,data:upload.data},...upload.variants];
  const results = await Promise.allSettled(files.map(({key,data}) => writeAsset(key,data,upload.mime)));
  const failed = results.find((result) => result.status === "rejected");
  if (failed) {
    await Promise.allSettled(files.filter((_,index) => results[index].status === "fulfilled").map(({key}) => removeAsset(key)));
    throw failed.reason;
  }
}

export async function removeUpload(key:string,width:number|null) {
  if (key.startsWith("editorial/")) return;
  const keys = [key,...imageWidths.flatMap((size) => imageVariant(key,width,size) ?? [])];
  if (isRemote()) { await del(keys.map((item) => "media/"+item)); return; }
  await Promise.all(keys.map(removeAsset));
}
