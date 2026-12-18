import { isLocale } from "@mh/core";
import { getProfile, listPublic } from "@mh/database";
import { entryPath, localePath, siteUrl } from "@/lib/site";

function escapeXml(value:string) {
  return value.replace(/[<>&"']/g,(char) => ({"<":"&lt;",">":"&gt;","&":"&amp;",'"':"&quot;","'":"&apos;"}[char] ?? char));
}

export async function GET(_request:Request,{params}:{params:Promise<{locale:string}>}) {
  const {locale} = await params;
  if (!isLocale(locale)) return new Response(null,{status:404});
  const [articles,journal,profile] = await Promise.all([listPublic("articles",locale,{limit:30,chronological:true}),listPublic("journal",locale,{limit:30,chronological:true}),getProfile()]);
  const root = siteUrl();
  const items = [...articles.items,...journal.items].sort((a,b) => (b.publishedAt ?? 0)-(a.publishedAt ?? 0)).slice(0,30);
  const rss = items.map((item) => {
    const url = escapeXml(root+localePath(locale,entryPath(item.kind,item.text.slug)));
    return "<item><title>"+escapeXml(item.text.title)+"</title><link>"+url+"</link><guid>"+url+"</guid>"+
      "<description>"+escapeXml(item.text.summary)+"</description><pubDate>"+new Date(item.publishedAt ?? item.createdAt).toUTCString()+"</pubDate></item>";
  }).join("");
  return new Response('<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+escapeXml(profile.brand)+
    "</title><link>"+escapeXml(root+localePath(locale))+"</link><description>"+escapeXml(profile[locale].headline)+
    "</description><language>"+locale+"</language>"+rss+"</channel></rss>",{
    headers:{"Content-Type":"application/rss+xml; charset=utf-8","Cache-Control":"no-cache"},
  });
}
