import { z } from "zod";

export const locales = ["en", "fa"] as const;
export type Locale = (typeof locales)[number];
export const kinds = ["projects", "articles", "journal", "gallery", "library"] as const;
export type Kind = (typeof kinds)[number];
export const isLocale = (s: string): s is Locale => locales.some((v) => v === s);
export const isKind = (s: string): s is Kind => kinds.some((v) => v === s);

export const webUrl = z.url({ protocol: /^https?$/ });
const optionalUrl = z.union([z.literal(""), webUrl]);
const slug = z.string().regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u).max(100);
const id = z.uuid();
export const translationSchema = z.object({
  slug, title: z.string().trim().min(1).max(150),
  summary: z.string().trim().max(400), body: z.string().max(80_000), visible: z.boolean().optional(),
});
export const entrySchema = z.object({
  kind: z.enum(kinds), status: z.enum(["draft", "published"]),
  visibility: z.enum(["public", "private"]), featured: z.boolean(), story: z.boolean().optional(),
  en: translationSchema.optional(), fa: translationSchema.optional(),
  category: id.nullable(), tags: z.array(id).max(20),
  media: z.array(id).max(24), album: id.nullable(),
  repository: optionalUrl, demo: optionalUrl, projectStatus: z.string().trim().max(80),
})
  .refine((value) => !value.story || value.kind === "journal", {path:["story"],message:"Stories are published from the journal"})
  .refine((value) => value.en || value.fa, {path:["en"],message:"Add at least one translation"})
  .refine((value) => value.status !== "published" || value.visibility !== "public" ||
    locales.some((locale) => value[locale] && value[locale].visible !== false),
  {path:["en"],message:"Choose a public translation"});
export type EntryInput = z.infer<typeof entrySchema>;
const labels = z.object({en: z.string().trim().max(120), fa: z.string().trim().max(120)})
  .refine((value) => value.en || value.fa);
export const termSchema = z.object({type: z.enum(["category", "tag"]), labels});
export const profileLocaleSchema = z.object({
  name: z.string().trim().min(1).max(100), headline: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120), bio: z.string().trim().min(1).max(3000),
  education: z.array(z.string().trim().min(1).max(280)).max(25),
  experience: z.array(z.string().trim().min(1).max(280)).max(25),
  certifications: z.array(z.string().trim().min(1).max(280)).max(25),
  interests: z.array(z.string().trim().min(1).max(120)).max(30),
  focus: z.array(z.string().trim().min(1).max(120)).max(20),
});
export const profileSchema = z.object({
  en: profileLocaleSchema, fa: profileLocaleSchema,
  tech: z.array(z.string().trim().min(1).max(60)).max(30),
  links: z.array(z.object({label: z.string().trim().min(1).max(60), url: webUrl})).max(15),
  portrait: id.nullable(), outdoors: id.nullable(), resume: id.nullable(),
  brand: z.string().trim().min(1).max(70),
});
export type Profile = z.infer<typeof profileSchema>;

export const defaultProfile: Profile = {
  brand: "MHMirzakhani",
  en: {
    name: "Mohammad Hossein Mirzakhani", headline: "Life has more than one story.",
    role: "React developer · Computer Engineering MSc student",
    bio: "I’m Mohammad Hossein Mirzakhani. I write about chess, Bayern, photography and the things I learn. Here I keep notes from my cloud computing coursework, follow Bayern and Formula 1, and share the photographs, reading material, and small projects I want to come back to.",
    education: ["MSc in Computer Engineering · In progress", "BSc in Computer Engineering · Islamic Azad University, South Tehran Branch"],
    experience: ["React.js development on financial software · Approximately seven months of professional experience"],
    certifications: ["Cisco Certified Network Associate (CCNA)"],
    interests: ["Chess","Bayern Munich","Football","Gaming","Technology","Photography","Personal development","Quiet places"],
    focus: ["Go","C# and ASP.NET Core","Software architecture","AI, networking, and cloud computing"],
  },
  fa: {
    name: "محمدحسین میرزاخانی", headline: "زندگی فقط یک روایت ندارد.",
    role: "توسعه‌دهندهٔ React · دانشجوی کارشناسی ارشد مهندسی کامپیوتر",
    bio: "محمدحسین میرزاخانی‌ام. از شطرنج، بایرن، عکاسی و چیزهایی که یاد می‌گیرم می‌نویسم. اینجا یادداشت‌های درس رایانش ابری، تماشای فوتبال و فرمول یک، و عکس‌ها و کتاب‌هایی را نگه می‌دارم که دوست دارم دوباره به آن‌ها برگردم.",
    education: ["کارشناسی ارشد مهندسی کامپیوتر · در حال تحصیل", "کارشناسی مهندسی کامپیوتر · دانشگاه آزاد اسلامی، واحد تهران جنوب"],
    experience: ["توسعه با React.js در پروژهٔ نرم‌افزار مالی · حدود هفت ماه تجربهٔ حرفه‌ای"],
    certifications: ["گواهی Cisco Certified Network Associate (CCNA)"],
    interests: ["شطرنج","بایرن مونیخ","فوتبال","بازی‌های ویدیویی","فناوری","عکاسی","توسعهٔ فردی","محیط‌های آرام"],
    focus: ["Go","C# و ASP.NET Core","معماری نرم‌افزار","هوش مصنوعی، شبکه و رایانش ابری"],
  },
  tech: ["React", "TypeScript", "Next.js", "Python", "FastAPI"],
  links: [
    {label:"Instagram",url:"https://www.instagram.com/mhm1381s/"},
    {label:"Telegram",url:"https://t.me/mhm1381s"},
    {label:"LinkedIn",url:"https://www.linkedin.com/in/mhm1381s/"},
    {label:"GitHub",url:"https://github.com/mhm1381s"},
  ],
  portrait:null, outdoors:null, resume:null,
};

export function dateLabel(date: Date | number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "fa" ? "fa-IR-u-ca-persian" : "en-GB", {
    dateStyle: "long", timeZone: "UTC",
  }).format(date);
}

export function bytesLabel(size: number, locale: Locale) {
  const scale = size >= 1048576 ? 1048576 : size >= 1024 ? 1024 : 1;
  const unit = scale === 1048576 ? "MB" : scale === 1024 ? "KB" : "B";
  return new Intl.NumberFormat(locale, {maximumFractionDigits: 1}).format(size / scale) + " " + unit;
}

export function searchText(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/ي/g, "ی").replace(/ك/g, "ک").trim();
}

