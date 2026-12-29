import { randomUUID } from "node:crypto";
import { ownerSession } from "@mh/auth";
import { addAsset, listAssets } from "@mh/database";
import { getUploadLimit, prepareUpload, removeUpload, UploadError, writeUpload } from "@mh/storage";

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const canonical = process.env.AUTH_URL || process.env.NEXT_PUBLIC_SITE_URL;
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!origin) return false;
  try {
    const given = new URL(origin);
    return canonical && process.env.VERCEL === "1"
      ? given.origin === new URL(canonical).origin
      : given.host === host && (given.protocol === "https:" || given.protocol === "http:");
  } catch { return false; }
}

const headers = {"Cache-Control":"private, no-store"};
const json = (body:unknown,status=200) => Response.json(body,{status,headers});
const recent: number[] = [];
export async function GET(request: Request) {
  if (!await ownerSession()) return json({error:"unauthorized"},401);
  const url = new URL(request.url);
  const query = url.searchParams.get("q")?.slice(0,100) || "";
  const requested = Number(url.searchParams.get("page") || "1");
  const page = Number.isSafeInteger(requested) ? Math.min(1000,Math.max(1,requested)) : 1;
  const values = await listAssets(query,31,(page-1)*30);
  return json({items:values.slice(0,30).map(({id,filename,mime,altFa,altEn,width,height}) => ({id,filename,mime,altFa,altEn,width,height})),hasMore:values.length>30});
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !await ownerSession()) return json({error:"unauthorized"},403);
  const now = Date.now();
  while (recent.length && recent[0] < now - 60_000) recent.shift();
  if (recent.length >= 20) return json({error:"rate"},429);
  recent.push(now);
  const max = getUploadLimit() + 16_384;
  const contentLength = Number(request.headers.get("content-length"));
  if ((contentLength && contentLength > max) || !request.body) return json({error:"file"},413);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) { await reader.cancel(); return json({error:"file"},413); }
      chunks.push(value);
    }
    const form = await new Response(new Uint8Array(Buffer.concat(chunks)),{
      headers:{"Content-Type":request.headers.get("content-type") || ""},
    }).formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json({error:"file"},400);
    const altEn = String(form.get("altEn") ?? "").trim();
    const altFa = String(form.get("altFa") ?? "").trim();
    if (altEn.length > 280 || altFa.length > 280) return json({error:"file"},400);
    const upload = await prepareUpload(file);
    const {data,key,filename,mime,width,height} = upload;
    const id = randomUUID();
    await writeUpload(upload);
    try {
      await addAsset({id,key,filename,mime,width,height,size:data.byteLength,createdAt:Date.now(),altEn,altFa});
    } catch (error) {
      await removeUpload(key,width).catch(() => undefined);
      throw error;
    }
    return json({id,filename,mime,altFa,altEn,width,height},201);
  } catch (error) {
    if (error instanceof UploadError || error instanceof TypeError) return json({error:"file"},400);
    return json({error:"server"},500);
  }
}
