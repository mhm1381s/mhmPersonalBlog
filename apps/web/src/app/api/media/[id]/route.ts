import { ownerSession } from "@mh/auth";
import { findAsset, findPublicAsset } from "@mh/database";
import { imageVariant, readAsset } from "@mh/storage";
import { z } from "zod";

export async function GET(request: Request, {params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  if (!z.uuid().safeParse(id).success) return new Response(null,{status:404});
  const headers = {"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
  const asset = await findPublicAsset(id) ?? (await ownerSession() ? await findAsset(id) : undefined);
  if (!asset) return new Response(null,{status:404,headers});
  const query = new URL(request.url).searchParams;
  const download = query.has("download") || !asset.mime.startsWith("image/");
  const candidate = download ? undefined : imageVariant(asset.key,asset.width,Number(query.get("w")));
  const variant = candidate ? await readAsset(candidate) : null;
  const data = variant ?? await readAsset(asset.key);
  if (!data) return new Response(null,{status:404,headers});
  const filename = encodeURIComponent(asset.filename).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16));
  return new Response(data,{headers:{...headers,"Content-Type":asset.mime,...(!variant ? {"Content-Length":String(asset.size)} : {}),
    "Content-Disposition":(download ? "attachment" : "inline") + "; filename*=UTF-8''" + filename}});
}
