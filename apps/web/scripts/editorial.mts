import { readFile } from "node:fs/promises";
import { addAsset, findAsset, getAdminEntry, getProfile, listTerms, saveEntry, saveProfile, saveTerm } from "@mh/database";
import { entrySchema, type EntryInput, type Kind } from "@mh/core";

const topics = [
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b001","Chess","شطرنج"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b002","Football","فوتبال"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b003","Photography","عکاسی"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b004","Gaming","بازی"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b005","Formula 1","فرمول یک"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b006","Cloud computing","رایانش ابری"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b007","AI hardware","سخت‌افزار هوش مصنوعی"],
] as const;
type Copy = [slug:string,title:string,summary:string,body:string];

const winterId = "70b081bf-4808-4efb-970a-b3444f726004";
const publicationUrl = "https://raw.githubusercontent.com/mhm1381s/mhmPersonalBlog/main/publications/";
const doi = "https://doi.org/10.1007/s10586-026-06669-7";
const kaneSource = "https://commons.wikimedia.org/wiki/File:Harry_Kane_England_v_Ghana_23_June_2026-219_(cropped).jpg";
const w15Source = "https://commons.wikimedia.org/wiki/File:FIA_F1_Austria_2024_Nr._63_Russell_(side).jpg";
const ccShare = "https://creativecommons.org/licenses/by-sa/4.0/";
const images = [
  {id:"70b081bf-4808-4efb-970a-b3444f726001",name:"quiet-desk.webp",width:1440,height:960,altEn:"Editorial illustration of a chess knight beside a notebook on a wooden desk",altFa:"تصویرسازی تحریریه از مهرهٔ اسب شطرنج کنار دفترچه‌ای روی میز چوبی"},
  {id:"70b081bf-4808-4efb-970a-b3444f726002",name:"after-the-match.webp",width:1440,height:960,altEn:"Editorial illustration of an empty football pitch under floodlights",altFa:"تصویرسازی تحریریه از زمین خالی فوتبال زیر نورافکن‌ها"},
  {id:"70b081bf-4808-4efb-970a-b3444f726003",name:"light-around-the-corner.webp",width:1440,height:960,altEn:"Editorial illustration of early morning light across a stone alley",altFa:"تصویرسازی تحریریه از نور صبح روی سنگ‌فرش کوچه"},
  {id:winterId,name:"personal-winter.webp",width:460,height:460,altEn:"Mohammad Hossein on a snow-lined road",altFa:"محمدحسین در جاده‌ای میان درختان و برف"},
  {id:"70b081bf-4808-4efb-970a-b3444f726005",name:"harry-kane-2026.webp",width:960,height:1439,altEn:"Harry Kane at England v Ghana, 23 June 2026. Bryan Berlin / WikiPortraits, CC BY-SA 4.0.",altFa:"هری کین در بازی انگلیس و غنا، ۲۳ ژوئن ۲۰۲۶. عکس برایان برلین، ویکی‌پرتره، CC BY-SA 4.0"},
  {id:"70b081bf-4808-4efb-970a-b3444f726006",name:"mercedes-w15.webp",width:1440,height:810,altEn:"George Russell in the Mercedes W15, Austrian GP 2024. Lukas Raich, CC BY-SA 4.0.",altFa:"جورج راسل با مرسدس W15 در گرندپری اتریش ۲۰۲۴. عکس لوکاس رایخ، CC BY-SA 4.0"},
  {id:"70b081bf-4808-4efb-970a-b3444f726007",name:"ai-accelerators-cover.webp",width:814,height:1150,altEn:"Cover of AI Accelerators: Deep Learning Hardware by Hamidreza Bolhasani",altFa:"جلد کتاب شتاب‌دهنده‌های هوش مصنوعی، نوشتهٔ حمیدرضا بوالحسنی"},
  {id:"70b081bf-4808-4efb-970a-b3444f726008",name:"edge-cloud-paper-cover.webp",width:866,height:1150,altEn:"First page of the Kubernetes edge-cloud scheduling paper by Vid Bregar and Matjaz B. Juric",altFa:"صفحهٔ اول مقالهٔ زمان‌بندی بارکاری کوبرنتیز، نوشتهٔ وید برگار و ماتیاژ یوریچ"},

];
const resources = [
  {name:"chess-review",id:"86b081bf-4808-4efb-970a-b3444f726001"},
  {name:"match-notes",id:"86b081bf-4808-4efb-970a-b3444f726002"},
  {name:"photo-walk",id:"86b081bf-4808-4efb-970a-b3444f726003"},
];

function translation([slug,title,summary,body]:Copy) {
  return {slug,title,summary,body};
}

export async function seedEditorial() {
  const knownTerms = new Set((await listTerms()).map(({id}) => id));
  for (const [id,en,fa] of topics) if (!knownTerms.has(id)) await saveTerm(id,{type:"tag",labels:{en,fa}});
  for (const image of images) {
    if (await findAsset(image.id)) continue;
    const bytes = await readFile(new URL("../editorial/"+image.name,import.meta.url));
    await addAsset({id:image.id,key:"editorial/"+image.name,filename:image.name,mime:"image/webp",width:image.width,height:image.height,
      size:bytes.byteLength,altEn:image.altEn,altFa:image.altFa,createdAt:Date.now()});
  }
  for (const resource of resources) {
    for (const language of ["en","fa"] as const) {
      const id = language === "en" ? resource.id : resource.id.replace(/^86/,"87");
      if (await findAsset(id)) continue;
      const filename = resource.name+"."+language+".md";
      const file = await readFile(new URL("../editorial/"+filename,import.meta.url));
      await addAsset({id,key:"editorial/"+filename,filename,mime:"text/markdown",width:null,height:null,
        size:file.byteLength,altEn:"",altFa:"",createdAt:Date.now()});
    }
  }

  async function publish(id:string,kind:Kind,topic:number,en:Copy,fa:Copy,media:string[]=[]) {
    if (await getAdminEntry(id)) return;
    const entry:EntryInput = entrySchema.parse({
      kind,status:"published",visibility:"public",featured:true,category:null,tags:[topics[topic][0]],media,
      album:null,repository:"",demo:"",projectStatus:"",en:translation(en),fa:translation(fa),
    });
    await saveEntry(id,entry);
  }

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405001","journal",3,
    ["games-worth-staying-with","What makes a game worth staying with?","A question about the kind of games that hold your attention.",
    "A game can make ten minutes feel like an afternoon. Sometimes it’s the clear rules and the slow sense of mastery. Sometimes it’s the room the game gives you to experiment without penalty.\n\nA useful question after putting the controller down: what did the game leave room for? An interesting decision, a moment to wander, or a new way to play with someone else can matter more than the next achievement."],
    ["بازی-ارزشمند","چه چیزی یک بازی را ماندگار می‌کند؟","دربارهٔ بازی‌هایی که توجه آدم را برای مدتی طولانی نگه می‌دارند.",
    "گاهی ده دقیقه بازی حس یک بعدازظهر کامل را دارد. شاید دلیلش قواعد روشن و حس آرامِ پیشرفت باشد. شاید هم فرصتی که بازی برای امتحان کردن و اشتباه کردن می‌دهد.\n\nوقتی دسته را زمین می‌گذاریم، یک سؤال خوب این است: بازی برای چه چیزی جا باز کرد؟ یک انتخاب جالب، فرصتی برای پرسه‌زدن یا راهی تازه برای بازی با یک نفر دیگر، گاهی از رسیدن به دستاورد بعدی مهم‌تر است."]);
  await publish("076ef844-7a8a-41f0-98c8-2d38aa405002","journal",1,
    ["watching-the-space","Watching Bayern away from the ball","A way to follow a match by watching the space around the play.",
    "Pick a player on the far side of the pitch and watch for a few possessions. When Bayern have the ball, notice when that player stays wide, when they move inside, and how the defender reacts. On a turnover, follow the first few seconds before switching your eyes back to the ball.\n\nA match is easier to remember when there’s one sequence to come back to. Save the minute, sketch where the players were, and see if the replay changes your mind."],
    ["بایرن-بدون-توپ","تماشای بایرن دور از توپ","راهی برای دیدن فضای اطراف بازی، آن‌طرف‌تر از جایی که توپ هست.",
    "برای چند حمله، نگاهتان را به بازیکنی در سمت دور زمین بدهید. وقتی توپ دست بایرن است، ببینید چه زمانی بازیکن کنار خط می‌ماند، کی به داخل می‌زند و مدافع چه واکنشی دارد. بعد از لو رفتن توپ هم قبل از دنبال کردن دوبارهٔ توپ، چند ثانیه همان بازیکن را نگاه کنید.\n\nبرای به یاد سپردن بازی، یک صحنه کافی است. دقیقه را بنویسید، جای بازیکن‌ها را بکشید و ببینید تماشای دوبارهٔ صحنه نظرتان را عوض می‌کند یا نه."], [images[1].id]);
  await publish("076ef844-7a8a-41f0-98c8-2d38aa405003","journal",2,
    ["a-walk-for-the-light","A walk to look at the light","A small photography exercise for an ordinary, quiet place.",
    "Pick a familiar place and look for the way light lands, instead of looking for a new subject. A doorway, a stairwell, or a plain wall is enough. Try one wide frame, one detail, and one frame made from the other side.\n\nChoose one image afterward. Ask what changed when you moved: the story, the balance, or simply the place your eye landed first?"],
    ["قدم-زدن-برای-نور","قدم زدن به دنبال نور","تمرین کوچکی برای عکاسی در یک جای آرام و آشنا.",
    "یک جای آشنا انتخاب کنید و به مسیر نور نگاه کنید. یک درگاه، راه‌پله یا دیوار ساده کافی است. یک قاب باز بگیرید، یک جزئیات را نزدیک ببینید و یک بار از سمت دیگر قاب ببندید.\n\nبعد یکی را انتخاب کنید. از خودتان بپرسید با عوض کردن جای ایستادن چه چیزی تغییر کرد: قصه، تعادل تصویر یا فقط جایی که چشم اول به آن می‌افتد؟"]);
  await publish("076ef844-7a8a-41f0-98c8-2d38aa405004","journal",0,
    ["one-position-after-the-game","One chess position worth keeping","A small habit for thinking more clearly about a game of chess.",
    "After a game, find one position where you had a real choice. Write down what you were trying to do, one other move you considered, and the reply you expected. Then replay both lines on the board.\n\nOne position can teach more than a page of engine numbers. Keep the question that surprised you and bring it to the next game."],
    ["یک-موقعیت-بعد-از-بازی","یک موقعیت شطرنج که ارزش نگه‌داشتن دارد","یک تمرین کوچک برای فکر کردن به تصمیم‌های یک بازی شطرنج.",
    "بعد از بازی، یک موقعیت را پیدا کنید که در آن چند انتخاب واقعی داشتید. بنویسید هدفتان چه بود، به چه حرکت دیگری فکر کردید و انتظار داشتید حریف چه جوابی بدهد. بعد هر دو مسیر را روی صفحه مرور کنید.\n\nاز میان تمام عددهای موتور تحلیل، گاهی یک سؤال غافلگیرکننده بیشتر به کار می‌آید. همان سؤال را نگه دارید و با خودتان به بازی بعدی ببرید."], [images[0].id]);

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405005","gallery",0,
    ["quiet-desk","A quiet desk","A notebook, a chess knight and late light.","AI-generated editorial illustration inspired by chess, quiet spaces and analog photography."],
    ["میز-آرام","میزِ آرام","دفترچه، مهرهٔ اسب و نورِ آخر روز.","تصویرسازی تحریریه با هوش مصنوعی، الهام‌گرفته از شطرنج، فضاهای آرام و عکاسی آنالوگ."],[images[0].id]);
  await publish("076ef844-7a8a-41f0-98c8-2d38aa405006","gallery",1,
    ["after-the-match","After the match","An empty pitch under warm floodlights.","AI-generated editorial illustration inspired by the quiet of a football pitch after the game."],
    ["بعد-از-بازی","بعد از بازی","زمین خالی فوتبال زیر نور گرم نورافکن‌ها.","تصویرسازی تحریریه با هوش مصنوعی، الهام‌گرفته از آرامش زمین فوتبال بعد از بازی."],[images[1].id]);

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405010","gallery",2,
    ["light-around-the-corner","Light around the corner","Warm light moves across a narrow stone passage.","AI-generated editorial illustration inspired by an early morning photo walk."],
    ["نور-پشت-پیچ","نور پشت پیچ","نور گرم صبح روی سنگ‌فرش یک گذر باریک.","تصویرسازی تحریریه با هوش مصنوعی، الهام‌گرفته از پیاده‌روی عکاسی در ابتدای صبح."],[images[2].id]);

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405011","articles",2,
    ["paying-attention","The small practice of paying attention","What a chessboard, a football pitch and a walk with a camera have in common.",
    "## Choose one thing to watch\n\nOn a chessboard, choose the piece that has the fewest useful squares. In a match, choose a player the camera keeps leaving behind. On a walk, choose a single patch of light and notice where it seems to begin. Each is a small way to make a busy scene easier to read.\n\n## Keep a trace\n\nA coordinate, a minute on the match clock, or one frame is enough. Give the trace one sentence: what did you see, and what did you think would happen next? Later, separate the observation from the expectation. That is where a note becomes useful.\n\n## Leave room for another look\n\nTry a different move, replay the buildup, or stand on the opposite side of the street. The point of keeping a note is to give your future self something specific to return to."],
    ["تمرین-توجه","تمرین کوچکِ دقیق‌تر دیدن","صفحهٔ شطرنج، زمین فوتبال و قدم‌زدن با دوربین چه شباهتی دارند؟",
    "## یک چیز را دنبال کنید\n\nروی صفحهٔ شطرنج مهره‌ای را پیدا کنید که کمترین خانهٔ مفید را دارد. در فوتبال بازیکنی را دنبال کنید که مدام از قاب دوربین بیرون می‌ماند. موقع قدم‌زدن فقط افتادن نور روی یک سطح را ببینید. این انتخاب‌های کوچک، خواندن یک صحنهٔ شلوغ را آسان‌تر می‌کنند.\n\n## رد کوچکی بگذارید\n\nمختصات یک خانه، دقیقه‌ای از مسابقه یا یک قاب کافی است. یک جمله بنویسید: چه دیدید و فکر کردید بعدش چه اتفاقی می‌افتد؟ وقتی برمی‌گردید، مشاهده را از پیش‌بینی جدا کنید. اینجاست که یادداشت به کار می‌آید.\n\n## برای نگاه دوباره جا بگذارید\n\nحرکتی دیگر را امتحان کنید، شروع حمله را دوباره ببینید یا به سمت دیگر خیابان بروید. نگه‌داشتن یک یادداشت یعنی بعداً چیز مشخصی برای برگشتن داشته باشید."],[images[2].id]);

  const library: [number,Copy,Copy][] = [
    [0,["chess-review-sheet","One-position chess review","A reusable note sheet for reviewing a game in a few minutes.","Download the worksheet, record one position and compare your plan with the alternatives."],
      ["کاربرگ-مرور-شطرنج","کاربرگ مرور شطرنج","قالبی برای مرور یک موقعیت در چند دقیقه.","کاربرگ را دانلود کنید، یک موقعیت را ثبت کنید و نقشهٔ بازی را با گزینه‌های دیگر مقایسه کنید."]],
    [1,["football-match-notes","Football match notes","A compact template for following one tactical question through a match.","Use it for Bayern matches or any game you want to revisit. Keep one minute, one pattern and one question."],
      ["یادداشت-تماشای-فوتبال","یادداشت تماشای فوتبال","قالبی کوتاه برای دنبال کردن یک سؤال تاکتیکی در طول بازی.","برای بازی بایرن یا هر مسابقه‌ای که می‌خواهید دوباره مرور کنید، یک دقیقه، یک الگو و یک سؤال یادداشت کنید."]],
    [2,["photo-walk-card","A three-frame photo walk","A printable prompt for finding three frames in one quiet location.","Take the card outdoors and try a wide frame, a detail, and a frame from another angle."],
      ["کارت-پیاده-روی-عکاسی","کارت پیاده‌روی عکاسی","تمرینی کوتاه و قابل چاپ برای پیدا کردن سه قاب در یک مکان.","کارت را همراه ببرید و یک قاب باز، یک نمای نزدیک و یک قاب از زاویه‌ای دیگر را امتحان کنید."]],
  ];
  for (const [i,[topic,en,fa]] of library.entries()) {
    const {id} = resources[i];
    await publish("076ef844-7a8a-41f0-98c8-2d38aa40500"+(i+7),"library",topic,en,fa,[id,id.replace(/^86/,"87")]);
  }
  await publish("076ef844-7a8a-41f0-98c8-2d38aa405012","gallery",2,
    ["a-winter-road","A road in winter","A photograph from my own album.",
      "A quiet road lined with trees and snow. The frame is wide enough to keep the winter landscape around me. The photograph is also the portrait on the homepage."],
    ["جاده-زمستانی","جاده‌ای در زمستان","عکسی از آلبوم شخصی‌ام.",
      "یک جادهٔ آرام، درخت‌هایی دو طرف راه و برفی که هنوز کنار آسفالت مانده است. قاب باز این عکس حال‌وهوای زمستان را نگه می‌دارد. همین عکس را برای معرفی صفحهٔ اول هم انتخاب کرده‌ام."],[winterId]);

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405013","journal",1,
    ["harry-kane-ballon-dor-2026","Harry Kane and the 2026 Ballon d’Or","A Bayern fan’s note on the positions a centre-forward takes before the shot.",
      "The official Ballon d’Or winners list names Harry Kane as the 2026 men’s winner, with Bayern Munich his club at the time of the vote. For a Bayern supporter, it is also a reason to revisit the quieter parts of his game.\n\n## Watch the space before the pass\n\nWhen Kane drops toward midfield, the centre-backs have to choose whether to follow. If one follows, a winger or an attacking midfielder can run into the space behind. If the defender stays, Kane can turn and connect the play. A replay of the goal often starts too late to show this choice.\n\n## One detail for the next match\n\nFollow him through a few possessions without waiting for the shot. Notice the point where he turns from providing a passing option to arriving in the box. On a cross, compare his position when it leaves the foot with where he meets it. Those few steps tell their own story.\n\n[Official Ballon d’Or winners list](https://ballondor.com/en/winners). Photo from England v Ghana, June 2026, by [Bryan Berlin / WikiPortraits]("+kaneSource+"), [CC BY-SA 4.0]("+ccShare+"). Resized for the site."],
    ["توپ-طلای-هری-کین-۲۰۲۶","هری کین و توپ طلای ۲۰۲۶","یادداشت یک هوادار بایرن دربارهٔ حرکت‌هایی که پیش از ضربهٔ آخر اتفاق می‌افتند.",
      "فهرست رسمی توپ طلا، هری کین را برندهٔ بخش مردان در سال ۲۰۲۶ معرفی کرده است. باشگاه او هنگام رأی‌گیری بایرن مونیخ بود. برای یک هوادار بایرن، این جایزه بهانه‌ای است برای دوباره دیدن بخش‌های کم‌صداتر بازی او، از حرکت پیش از دریافت توپ گرفته تا لحظهٔ ورود به محوطه.\n\n## فضا را پیش از پاس ببینید\n\nوقتی کین برای گرفتن توپ عقب می‌آید، مدافع وسط باید انتخاب کند که همراهش بیاید یا در خط بماند. اگر جلو بیاید، فضا برای نفوذ وینگر یا هافبک باز می‌شود. اگر بماند، کین فرصت دارد توپ را بگیرد و مسیر حمله را عوض کند. بازپخش گل معمولاً از جایی شروع می‌شود که این تصمیم قبلاً گرفته شده است.\n\n## برای بازی بعد\n\nچند حمله فقط کین را نگاه کنید. ببینید چه زمانی از یک گزینهٔ پاس به کسی تبدیل می‌شود که باید در محوطه منتظر توپ باشد. روی ارسال‌ها، جای او را در لحظهٔ ارسال با محل ضربه مقایسه کنید. تفاوت این دو جایگاه اغلب از خود ضربه دیدنی‌تر است.\n\n[فهرست رسمی برندگان توپ طلا](https://ballondor.com/en/winners). عکس بازی انگلیس و غنا در ژوئن ۲۰۲۶ از [برایان برلین / ویکی‌پرتره]("+kaneSource+") با مجوز [CC BY-SA 4.0]("+ccShare+")، تغییر اندازه برای وب."],["70b081bf-4808-4efb-970a-b3444f726005"]);

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405014","journal",4,
    ["formula-one-watching-the-race","Formula 1 beyond the stopwatch","What to watch when trying to understand the shape of an F1 race.",
      "I’m adding Formula 1 to my notebook. Each race gives you several things to follow: qualifying, the opening laps, tyre management, and pit decisions. Pick one battle and follow it across a stint.\n\n## Read the gap and the tyres together\n\nA driver gaining on older tyres may be spending grip they will need later. Another driver may leave a gap before attacking to cool the tyres and get clear air. Track the gap for a few laps, jot down the compound and tyre age, then look again after the pit stops. A pit decision can turn a five-second deficit into a different race.\n\n## One question for the next Grand Prix\n\nFind two drivers with the same compound and similar tyre age. Who can maintain their lap time behind another car? Start with that comparison before deciding whose strategy worked better.\n\nPhoto: George Russell in the Mercedes W15 at Austria in 2024, [Lukas Raich]("+w15Source+"), [CC BY-SA 4.0]("+ccShare+"). Resized."],
    ["تماشای-فرمول-یک","فرمول یک، فراتر از زمان دور","چند نشانه برای دنبال کردن نبردی که در طول یک مسابقه شکل می‌گیرد.",
      "فرمول یک هم به دفتر یادداشت‌هایم اضافه شد. در یک مسابقه می‌شود تعیین خط، شروع، مدیریت تایر و تصمیم پیت‌استاپ را جداگانه دنبال کرد. برای شروع، یک رقابت دونفره را انتخاب کنید و در طول یک دورهٔ استفاده از تایر زیر نظر بگیرید.\n\n## فاصله و تایر را با هم بخوانید\n\nراننده‌ای که با تایر قدیمی‌تر دارد فاصله را کم می‌کند، ممکن است چسبندگی‌ای را خرج کند که آخر مسابقه به آن نیاز دارد. دیگری ممکن است پیش از حمله عقب بماند تا در هوای تمیز، وضعیت تایرها بهتر شود. چند دور اختلاف زمانی و عمر تایر هر دو نفر را ثبت کنید. بعد از پیت‌استاپ دوباره فاصله را نگاه کنید؛ موازنه ممکن است کاملاً تغییر کرده باشد.\n\n## یک سؤال برای گرندپری بعد\n\nدو راننده با ترکیب تایر یکسان و عمر نزدیک به هم پیدا کنید. کدام‌یک در تعقیب ماشین جلویی می‌تواند زمان دورش را حفظ کند؟ قبل از قضاوت دربارهٔ استراتژی، همین مقایسهٔ کوچک را انجام دهید.\n\nعکس جورج راسل با مرسدس W15 در گرندپری اتریش ۲۰۲۴ از [لوکاس رایخ]("+w15Source+") با مجوز [CC BY-SA 4.0]("+ccShare+")، تغییر اندازه برای وب."],["70b081bf-4808-4efb-970a-b3444f726006"]);

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405015","articles",5,
    ["adaptive-kubernetes-edge-cloud","Adaptive workload scheduling in Kubernetes","A cloud computing course reading on placement, network-aware decisions and CosmoSpan.",
      "**Course reading · Vid Bregar and Matjaz B. Juric · Cluster Computing 29, 850 (2026)**\n\n[Original PDF]("+publicationUrl+"edge-cloud-kubernetes-en.pdf) · [Persian translation, Markdown]("+publicationUrl+"edge-cloud-kubernetes-fa.md) · [Google-translated PDF]("+publicationUrl+"edge-cloud-kubernetes-fa-google.pdf)\n\n## Why placement matters\n\nMoving a workload closer to its users can reduce network latency, while a more distant data centre may have more compute capacity and a more reliable connection. The paper studies how a Kubernetes-based platform can account for both sides of that trade-off across an edge–cloud continuum.\n\n## How CosmoSpan makes a decision\n\nThe workload descriptor records placement requirements and preferences. The data collector provides information about the available nodes and the network. The scheduler uses that information to select a placement; the descheduler revisits placements as conditions change. One useful distinction for the course is between a hard requirement that a candidate must satisfy and a preference used to rank otherwise valid candidates.\n\n## Reading the evaluation\n\nIn the authors’ evaluation, the average placement score improved by 41% over the standard Kubernetes scheduler and 27% over the network-aware Diktyo baseline. Those percentages refer to the paper’s composite score. The score includes resources, network conditions, fault tolerance and unscheduled instances. Read the latency and overhead measurements alongside that score before applying the result to your own cluster.\n\n## A class discussion prompt\n\nTake a camera workload with a latency budget and an analytics job with a large memory requirement. Which constraints would you make mandatory for each workload? Which change in network or node conditions would justify rescheduling, given that moving a service has a cost?\n\n[Publisher and DOI]("+doi+"). Original article under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Persian resources are translations; the PDF identifies itself as a Google machine translation."],
    ["زمان-بندی-تطبیقی-کوبرنتیز","زمان‌بندی تطبیقی بارکاری در کوبرنتیز","مطالعهٔ درس رایانش ابری دربارهٔ جانمایی بارکاری در پیوستار لبه–ابر و معماری CosmoSpan.",
      "**مطالعهٔ درس رایانش ابری · وید برگار و ماتیاژ بی. یوریچ · Cluster Computing، جلد ۲۹، شمارهٔ مقاله ۸۵۰، ۲۰۲۶**\n\n[دانلود PDF اصل مقاله]("+publicationUrl+"edge-cloud-kubernetes-en.pdf) · [دانلود ترجمهٔ فارسی Markdown]("+publicationUrl+"edge-cloud-kubernetes-fa.md) · [دانلود PDF ترجمهٔ ماشینی گوگل]("+publicationUrl+"edge-cloud-kubernetes-fa-google.pdf)\n\n## مسئلهٔ جانمایی در لبه و ابر\n\nاجرای یک سرویس نزدیک کاربر می‌تواند تأخیر شبکه را کاهش دهد. در مقابل، مرکز دادهٔ دورتر ممکن است پردازنده، حافظه یا پایداری بیشتری در اختیار همان سرویس بگذارد. مقاله بررسی می‌کند یک پلتفرم مبتنی بر Kubernetes چطور این موازنه را در پیوستار لبه–ابر مدیریت می‌کند.\n\n## CosmoSpan چطور تصمیم می‌گیرد؟\n\nتوصیف‌گر بارکاری، الزام‌ها و ترجیح‌های جانمایی را ثبت می‌کند. جمع‌آوری‌کنندهٔ داده وضعیت گره‌ها و شبکه را به زمان‌بند می‌رساند. اگر شرایط شبکه عوض شود، زمان‌بندی‌مجدّد می‌تواند تصمیم اولیه را بازبینی کند. تفاوت مهم برای بحث کلاسی این است که الزام، نامزد نامعتبر را حذف می‌کند و ترجیح، نامزدهای معتبر باقی‌مانده را رتبه‌بندی می‌کند.\n\n## خواندن نتیجهٔ آزمایش\n\nنویسندگان در ارزیابی خود، بهبود ۴۱ درصدی نسبت به زمان‌بند معمول Kubernetes و ۲۷ درصدی نسبت به Diktyo را در میانگین امتیاز جانمایی گزارش کردند. این امتیاز ترکیبی شامل منابع، وضعیت شبکه، تاب‌آوری و بارکاری‌های بدون جانمایی است. برای نتیجه‌گیری دربارهٔ یک خوشهٔ واقعی، کنار امتیاز به تأخیر و سربارِ اندازه‌گیری‌شده هم نگاه کنید.\n\n## پرسشی برای کلاس\n\nفرض کنید یک سرویس دوربین سقف تأخیر دارد و یک کار تحلیلی به حافظهٔ زیاد نیاز دارد. برای هر کدام چه شرطی را الزامی می‌کنید؟ چه تغییر پایداری در شبکه یا ظرفیت گره می‌تواند هزینهٔ جابه‌جایی سرویس را توجیه کند؟\n\n[نسخهٔ ناشر و DOI]("+doi+"). مجوز اثر اصلی [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) است. فایل فارسی PDF به‌عنوان ترجمهٔ ماشینی گوگل مشخص شده است."],["70b081bf-4808-4efb-970a-b3444f726008"]);

  await publish("076ef844-7a8a-41f0-98c8-2d38aa405016","library",6,
    ["ai-accelerators-deep-learning-hardware","AI Accelerators: Deep Learning Hardware","Hamidreza Bolhasani’s Persian textbook on how hardware executes and moves data for deep learning.",
      "**Hamidreza Bolhasani · Persian · first edition · 2026 · 197 pages**\n\n[Read or download the book PDF]("+publicationUrl+"ai-accelerators-fa.pdf)\n\nThe book follows a path from multiply–accumulate operations and GPU execution to dataflow, systolic arrays, on-chip memory, quantization and sparsity. Worked examples and exercises connect architectural choices to workloads, including medical imaging.\n\n## Where to start\n\nIf you know computer architecture, read the sections on workload shape and energy first. Then compare weight-stationary and output-stationary dataflows on a small convolution. Count reads and writes at each level of memory before comparing the two schedules.\n\n© 2026 Hamidreza Bolhasani. The book is shared for non-commercial reading under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Figures retain the credits printed in the book."],
    ["شتاب-دهنده-های-هوش-مصنوعی","شتاب‌دهنده‌های هوش مصنوعی: سخت‌افزار یادگیری عمیق","کتاب درسی فارسی حمیدرضا بوالحسنی دربارهٔ جریان داده، آرایه‌های سیستولیک و اجرای یادگیری عمیق.",
      "**حمیدرضا بوالحسنی · فارسی · ویراست اول · آذر ۱۴۰۵ · ۱۹۷ صفحه**\n\n[مطالعه یا دانلود PDF کتاب]("+publicationUrl+"ai-accelerators-fa.pdf)\n\nکتاب از عملیات ضرب‌وجمع و اجرای GPU شروع می‌کند و به جریان داده، آرایه‌های سیستولیک، حافظهٔ روی تراشه، کوانتیزه‌سازی و تنکی می‌رسد. مثال‌های حل‌شده و تمرین‌ها پیوند تصمیم‌های معماری با بارهای کاری از جمله تصویربرداری پزشکی را روشن می‌کنند.\n\n## پیشنهاد برای شروع\n\nاگر مبانی معماری را می‌دانید، اول بخش شکل بار کاری و هزینهٔ انرژی را بخوانید. بعد یک کانولوشن کوچک انتخاب کنید و جریان دادهٔ وزن‌ثابت و خروجی‌ثابت را روی آن مقایسه کنید. تعداد خواندن و نوشتن در هر سطح حافظه را جداگانه حساب کنید؛ این مقایسه تفاوت دو راهبرد را ملموس می‌کند.\n\n© ۲۰۲۶ حمیدرضا بوالحسنی. بازنشر برای مطالعهٔ غیرتجاری طبق مجوز [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) انجام شده است. اعتبار شکل‌ها همان است که در متن کتاب آمده است."],["70b081bf-4808-4efb-970a-b3444f726007"]);

  const currentProfile = await getProfile();
  if (!currentProfile.portrait && !currentProfile.outdoors) {
    await saveProfile({...currentProfile,portrait:winterId,
      en:{...currentProfile.en,interests:[...new Set([...currentProfile.en.interests,"Formula 1"])]},
      fa:{...currentProfile.fa,interests:[...new Set([...currentProfile.fa.interests,"فرمول یک"])]}});
  }

}
