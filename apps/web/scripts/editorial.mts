import { readFile } from "node:fs/promises";
import { addAsset, findAsset, getAdminEntry, listTerms, saveEntry, saveTerm } from "@mh/database";
import { entrySchema, type EntryInput, type Kind } from "@mh/core";

const topics = [
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b001","Chess","شطرنج"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b002","Football","فوتبال"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b003","Photography","عکاسی"],
  ["ab6d1d54-8f81-47fe-a377-2ac5d1d2b004","Gaming","بازی"],
] as const;
type Copy = [slug:string,title:string,summary:string,body:string];

const images = [
  {id:"70b081bf-4808-4efb-970a-b3444f726001",name:"quiet-desk.webp",altEn:"Editorial illustration of a chess knight beside a notebook on a wooden desk",altFa:"تصویرسازی تحریریه از مهرهٔ اسب شطرنج کنار دفترچه‌ای روی میز چوبی"},
  {id:"70b081bf-4808-4efb-970a-b3444f726002",name:"after-the-match.webp",altEn:"Editorial illustration of an empty football pitch under floodlights",altFa:"تصویرسازی تحریریه از زمین خالی فوتبال زیر نورافکن‌ها"},
  {id:"70b081bf-4808-4efb-970a-b3444f726003",name:"light-around-the-corner.webp",altEn:"Editorial illustration of early morning light across a stone alley",altFa:"تصویرسازی تحریریه از نور صبح روی سنگ‌فرش کوچه"},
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
    await addAsset({id:image.id,key:"editorial/"+image.name,filename:image.name,mime:"image/webp",width:1440,height:960,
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
}
