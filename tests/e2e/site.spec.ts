import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect,test,type BrowserContext } from "@playwright/test";

const secret = "isolated-playwright-only-0123456789-0123456789";
const ownerId = "owner@example.test";

async function setSession(context:BrowserContext,ownerEmail:string) {
  const localRequire = createRequire(resolve("packages/auth/package.json"));
  const {encode} = await import(pathToFileURL(localRequire.resolve("next-auth/jwt")).href) as {
    encode:(args:{secret:string;salt:string;token:{ownerEmail:string;ownerProvider:string;ownerSubject:string;sub:string;name:string}})=>Promise<string>;
  };
  const cookie = "authjs.session-token";
  const token = await encode({secret,salt:cookie,token:{ownerEmail,ownerProvider:"credentials",ownerSubject:"owner",sub:"owner",name:"Isolated test session"}});
  await context.addCookies([{name:cookie,value:token,url:"http://localhost:3100",httpOnly:true,sameSite:"Lax"}]);
}

test("localized navigation, theme persistence, mobile menu, and responsive widths",async ({page},testInfo) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/fa$/);
  await expect(page.locator("html")).toHaveAttribute("dir","rtl");
  await expect(page.getByRole("heading",{level:1})).toHaveText("زندگی فقط یک روایت ندارد.");
  await page.getByRole("link",{name:"تغییر زبان به انگلیسی"}).click();
  await expect(page.locator("html")).toHaveAttribute("dir","ltr");
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await page.getByLabel("Appearance",{exact:true}).click();
  await page.getByRole("button",{name:"Dark",exact:true}).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme","dark");
  for (const width of [360,375,390,760,761,768,1024,1440,1920]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({width:1440,height:1050});
  await page.screenshot({path:testInfo.outputPath("en-dark.png"),fullPage:true,animations:"disabled"});
  await page.getByLabel("Appearance",{exact:true}).click();
  await page.getByRole("button",{name:"Light",exact:true}).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme","light");
  await page.getByRole("navigation",{name:"Navigation menu"}).getByRole("link",{name:"Projects"}).click();
  await expect(page).toHaveURL(/\/en\/projects$/);
  await page.getByRole("link",{name:"GolangLearning",exact:true}).click();
  await expect(page).toHaveURL(/\/en\/projects\/golang-learning$/);
  await page.getByRole("link",{name:"Switch to Persian"}).click();
  await expect(page).toHaveURL(/\/fa\/projects\/.+/);
  await expect(page.getByRole("heading",{level:1})).toHaveText("GolangLearning");
  await page.goto("/fa");
  for (const width of [360,375,390,760,761,768,1024,1440,1920]) {
    await page.setViewportSize({width,height:900});
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({width:1440,height:1050});
  await page.screenshot({path:testInfo.outputPath("fa-light.png"),fullPage:true,animations:"disabled"});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:testInfo.outputPath("fa-mobile.png"),fullPage:true,animations:"disabled"});
  await page.locator(".mobile-nav summary").click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".mobile-nav summary")).toBeFocused();
  await page.locator(".mobile-nav summary").click();
  await page.getByRole("navigation",{name:"منوی پیمایش"}).getByRole("link",{name:"کتابخانه"}).click();
  await expect(page).toHaveURL(/\/fa\/library$/);
});

test("anonymous and wrong-account sessions are denied",async ({context,page,request}) => {
  await page.goto("/en/admin/articles/new");
  await expect(page).toHaveURL(/\/en\/admin\/sign-in$/);
  expect((await request.get("/api/admin/media")).status()).toBe(401);
  expect((await request.get("/api/media/c8463a26-dba5-4ba2-9515-96b4fffb760e")).status()).toBe(404);
  await setSession(context,"123456789");
  await page.goto("/en/admin");
  await expect(page).toHaveURL(/\/en\/admin\/sign-in$/);
});

test("owner uploads and edits a private file, then publishes and unpublishes a library entry",async ({context,page,browser}) => {
  await setSession(context,ownerId);
  const visitor = await browser.newContext({baseURL:"http://localhost:3100"});
  try {
    await page.goto("/en/admin/media");
    await expect(page.getByRole("heading",{level:1})).toHaveText("Media library");
    await page.locator('input[type="file"]').setInputFiles({name:"workflow-test.txt",mimeType:"text/plain",buffer:Buffer.from("Isolated browser fixture")});
    const upload = page.waitForResponse((response) => response.url().endsWith("/api/admin/media") && response.request().method() === "POST");
    await page.getByRole("button",{name:"Upload file"}).click();
    const uploaded = await upload;
    expect(uploaded.status(),await uploaded.text()).toBe(201);
    const file = page.getByRole("link",{name:"workflow-test.txt"});
    await expect(file).toBeVisible();
    const asset = (await file.getAttribute("href"))!;
    expect((await visitor.request.get(asset)).status()).toBe(404);
    expect((await context.request.get(asset)).status()).toBe(200);

    await page.goto("/en/admin/library/new");
    await page.locator('input[name="en.title"]').fill("Workflow reference");
    await page.locator('input[name="en.slug"]').fill("workflow-reference");
    await page.locator('textarea[name="en.summary"]').fill("A temporary reference for the isolated browser test.");
    await page.locator('textarea[name="en.body"]').fill("Testing **Markdown** safely.");
    await page.getByRole("button",{name:"Choose media"}).click();
    await page.getByRole("button",{name:"workflow-test.txt"}).click();
    await page.getByRole("dialog").getByRole("button",{name:"Close",exact:true}).last().click();
    await expect(page.locator("input[name=media]")).toHaveCount(1);
    await page.getByRole("button",{name:"Save draft"}).click();
    await expect(page).toHaveURL(/\/en\/admin\/library\/[a-f0-9-]{36}$/);
    await page.reload();
    await expect(page.locator('input[name="en.title"]')).toHaveValue("Workflow reference");
    await expect(page.getByRole("link",{name:"Open saved preview"})).toBeVisible();
    expect((await visitor.request.get("/en/library/workflow-reference")).status()).toBe(404);
    await page.locator('textarea[name="en.body"]').fill("Updated **Markdown** safely.");
    await page.getByRole("button",{name:"Publish",exact:true}).click();
    await expect(page.getByRole("button",{name:"Unpublish"})).toBeVisible();
    const publicPage = await visitor.newPage();
    await publicPage.goto("/en/library?q=Workflow");
    await publicPage.getByRole("link",{name:"Workflow reference"}).click();
    await expect(publicPage.locator(".prose strong")).toHaveText("Markdown");
    await expect(publicPage.locator(".prose")).toContainText("Updated");
    expect(await (await visitor.request.get(asset)).text()).toBe("Isolated browser fixture");
    await page.getByRole("button",{name:"Unpublish"}).click();
    await expect(page.getByRole("button",{name:"Save draft"})).toBeVisible();
    expect((await visitor.request.get(asset)).status()).toBe(404);
    expect((await visitor.request.get("/en/library/workflow-reference")).status()).toBe(404);
  } finally {await visitor.close();}
});

test("owner publishes a gallery album and visitors can open and close its lightbox",async ({context,page,browser}) => {
  await setSession(context,ownerId);
  await page.setViewportSize({width:390,height:844});
  await page.goto("/en/admin/media");
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 300;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#4a4a4a";
    context.fillRect(0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator('input[type="file"]').setInputFiles({name:"gallery-fixture.png",mimeType:"image/png",buffer:Buffer.from(png,"base64")});
  const response = page.waitForResponse((response) => response.url().endsWith("/api/admin/media") && response.request().method() === "POST");
  await page.getByRole("button",{name:"Upload file"}).click();
  const result = await response;
  expect(result.status(),await result.text()).toBe(201);
  const {id} = await result.json() as {id:string};

  await page.goto("/en/admin/gallery/new");
  await page.locator('input[name="en.title"]').fill("Isolated gallery fixture");
  await page.locator('input[name="en.slug"]').fill("gallery-fixture");
  await page.getByRole("button",{name:"Choose media"}).click();
  await page.getByRole("button",{name:"gallery-fixture.webp"}).click();
  await page.getByRole("dialog").getByRole("button",{name:"Close",exact:true}).last().click();
  await page.getByRole("button",{name:"Publish",exact:true}).click();
  await expect(page.getByRole("button",{name:"Unpublish"})).toBeVisible();

  const visitor = await browser.newContext({baseURL:"http://localhost:3100"});
  try {
    const album = await visitor.newPage();
    await album.goto("/en/gallery");
    await album.getByRole("link",{name:"Isolated gallery fixture"}).click();
    const opener = album.getByRole("button",{name:"Open · Isolated gallery fixture"});
    await opener.click();
    await expect(album.getByRole("dialog",{name:"Photos"})).toBeVisible();
    await expect(album.getByRole("dialog").getByRole("img")).toBeVisible();
    await expect.poll(() => album.getByRole("dialog").getByRole("img").evaluate((image:HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    const variantWidth = await album.evaluate(async (assetId) => {
      const file = await fetch("/api/media/"+assetId+"?w=640");
      return (await createImageBitmap(await file.blob())).width;
    },id);
    expect(variantWidth).toBe(640);
    await album.keyboard.press("Escape");
    await expect(album.getByRole("dialog")).toBeHidden();
    await expect(opener).toBeFocused();
  } finally {await visitor.close();}
});

test("article and journal publication supplies rendered Markdown and a localized RSS feed",async ({context,page,browser}) => {
  await setSession(context,ownerId);
  for (const [section,title,slug] of [
    ["articles","Browser test article","browser-test-article"],
    ["journal","Browser test journal","browser-test-journal"],
  ]) {
    await page.goto("/en/admin/"+section+"/new");
    await page.locator('input[name="en.title"]').fill(title);
    await page.locator('input[name="en.slug"]').fill(slug);
    await page.locator('textarea[name="en.body"]').fill("Text for an isolated test.\n\n~~~js\nconst sample = 42;\n~~~\n");
    await page.getByRole("button",{name:"Publish",exact:true}).click();
    await expect(page.getByRole("button",{name:"Unpublish"})).toBeVisible();
  }
  const visitor = await browser.newContext({baseURL:"http://localhost:3100"});
  try {
    const reading = await visitor.newPage();
    await reading.goto("/en/articles/browser-test-article");
    await expect(reading.locator("pre[dir=ltr] code .hljs-keyword")).toHaveText("const");
    await reading.goto("/en/journal");
    await expect(reading.getByText(/Text for an isolated test/)).toBeVisible();
    await reading.getByRole("link",{name:"Browser test journal"}).click();
    await expect(reading.getByRole("heading",{level:1})).toHaveText("Browser test journal");
    const feeds = await Promise.all([visitor.request.get("/rss/en"),visitor.request.get("/rss/fa")]);
    const [en,fa] = await Promise.all(feeds.map((feed) => feed.text()));
    expect(en).toContain("Browser test journal");
    expect(en).toContain("Browser test article");
    expect(fa).not.toContain("Browser test article");
  } finally {await visitor.close();}
});


test("article cover, selected figures and keyboard zoom use only attached images",async({page,context})=>{
  await setSession(context,ownerId);
  await page.goto("/en/admin/articles/new");
  const ids:string[]=[];
  for(const name of ["cover","diagram","detail"]){
    const data=await page.evaluate(()=>document.createElement("canvas").toDataURL().split(",")[1]);
    const response=await context.request.post("/api/admin/media",{headers:{origin:"http://localhost:3100"},multipart:{
      file:{name:name+".png",mimeType:"image/png",buffer:Buffer.from(data,"base64")},altEn:name
    }});
    expect(response.status()).toBe(201);
    ids.push((await response.json()).id);
  }
  await page.locator('[name="en.title"]').fill("Article figures");
  await page.locator('[name="en.slug"]').fill("article-figures");
  await page.getByRole("button",{name:"Choose media"}).click();
  for(const name of ["cover","diagram","detail"])await page.getByRole("button",{name:name+".webp",exact:true}).click();
  await page.getByRole("dialog").getByRole("button",{name:"Close",exact:true}).last().click();
  await page.locator('[name="en.body"]').fill("## Workflow\n\n[Figure 1](/api/media/"+ids[2]+"?w=1920)\n\n![Diagram](/api/media/"+ids[1]+")\n\n![External](https://example.org/no.png)\n\n~~~\n![Cover](/api/media/"+ids[0]+")\n~~~");
  await page.getByRole("button",{name:"Publish",exact:true}).click();
  await expect(page.getByRole("button",{name:"Unpublish"})).toBeVisible();
  await page.goto("/en/articles/article-figures");
  await expect(page.locator(".prose img")).toHaveCount(3);
  await expect(page.locator(".prose img").nth(1)).toHaveAttribute("alt","detail");
  await expect(page.locator(".contents a")).toHaveAttribute("href","#section-1");
  await expect(page.locator(".prose pre")).toContainText("![Cover]");
  const button=page.locator(".inline-figure button").nth(1);
  await button.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
  await page.goto("/en");
  await expect(page.locator("#articles .card-link").first()).toHaveText("Article figures");
  await page.locator("#articles .card-link").first().hover();
  await expect(page.locator(".site-header")).toHaveClass(/compact/);
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect(page.locator(".site-header")).not.toHaveClass(/compact/);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(page.locator(".aurora i").first()).toHaveCSS("animation-name","none");
});

test("activates the single owner, signs in with a password and publishes a story",async ({page,browser}) => {
  await page.goto("/en/admin/sign-in");
  await page.getByLabel("Email",{exact:true}).fill(ownerId);
  await page.getByLabel("One-time activation code").fill("isolated-playwright-activation-code");
  const password = "isolated-studio-test-password";
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByRole("button",{name:"Activate studio"}).click();
  await expect(page.getByRole("status")).toContainText("Studio activated");
  await expect(page.getByLabel("One-time activation code")).toHaveCount(0);
  await page.getByLabel("Email",{exact:true}).fill(ownerId);
  await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await expect(page).toHaveURL(/\/en\/admin$/);
  await page.getByRole("link",{name:"Post a story"}).click();
  await expect(page.getByRole("checkbox",{name:/visible for 24 hours/})).toBeChecked();
  const en = page.locator('section[lang="en"]');
  await en.getByLabel("Title").fill("An evening in the studio");
  await en.getByLabel("URL slug").fill("an-evening-in-the-studio");
  await en.getByLabel("Body (Markdown)").fill("A note for today.");
  await page.getByRole("button",{name:"Publish",exact:true}).click();
  await expect(page).toHaveURL(/\/en\/admin\/journal\/[0-9a-f-]+$/);
  const visitor = await browser.newPage({baseURL:"http://localhost:3100"});
  try {
    await visitor.goto("/en/journal");
    await expect(visitor.getByRole("region",{name:"Stories"}).getByRole("link",{name:"An evening in the studio"})).toBeVisible();
    await visitor.getByRole("link",{name:"An evening in the studio"}).click();
    await expect(visitor.getByRole("heading",{level:1})).toHaveText("An evening in the studio");
  } finally {await visitor.close();}
});

test("recovers the owner password and revokes old sessions and reset codes",async ({page,browser}) => {
  const oldSession = await browser.newContext({baseURL:"http://localhost:3100"});
  try {
    await setSession(oldSession,ownerId);
    await page.goto("/en/admin/sign-in");
    await page.getByRole("link",{name:"Forgot password?"}).click();
    await expect(page).toHaveURL(/forgot-password$/);
    const fresh = "isolated-studio-recovered-password";
    async function submit(code:string) {
      await page.getByLabel("Email",{exact:true}).fill(ownerId);
      await page.getByLabel("One-time recovery code").fill(code);
      await page.getByLabel("New password",{exact:true}).fill(fresh);
      await page.getByLabel("Confirm password").fill(fresh);
      await page.getByRole("button",{name:"Reset password"}).click();
    }
    await submit("cd".repeat(32));
    await expect(page.getByRole("main").getByRole("alert")).toContainText("Password recovery failed");
    await submit("ab".repeat(32));
    await expect(page.getByRole("status")).toContainText("Password changed");
    const stale = await oldSession.newPage();
    await stale.goto("/en/admin");
    await expect(stale).toHaveURL(/sign-in$/);
    await page.getByLabel("Email",{exact:true}).fill(ownerId);
    await page.getByLabel("Password",{exact:true}).fill("isolated-studio-test-password");
    await page.getByRole("button",{name:"Sign in",exact:true}).click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await page.getByLabel("Email",{exact:true}).fill(ownerId);
    await page.getByLabel("Password",{exact:true}).fill(fresh);
    await page.getByRole("button",{name:"Sign in",exact:true}).click();
    await expect(page).toHaveURL(/\/en\/admin$/);
    await page.goto("/en/admin/forgot-password");
    await submit("ab".repeat(32));
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  } finally {await oldSession.close();}
});

test("neutral dark palette, moving light fields, cursor feedback and motion preferences", async ({browser}) => {
  const desktop = await browser.newContext({baseURL:"http://localhost:3100", viewport:{width:1440,height:900}, colorScheme:"dark", reducedMotion:"no-preference"});
  try {
    await desktop.addInitScript(() => Object.defineProperty(navigator, "hardwareConcurrency", {get: () => 2}));
    const page = await desktop.newPage();
    await page.goto("/en");
    await expect(page.locator("body")).toHaveCSS("background-color","rgb(10, 10, 10)");
    const palette = await page.locator("html").evaluate(el => {
      const probe = document.createElement("span");
      el.appendChild(probe);
      const colors = ["--surface", "--raised", "--editorial-accent", "--editorial-tint"].map(name => {
        probe.style.color = "var(" + name + ")";
        return getComputedStyle(probe).color;
      });
      probe.remove();
      return colors;
    });
    expect(palette).toEqual(["rgb(17, 17, 17)","rgb(27, 27, 27)","rgb(130, 207, 255)","rgb(20, 37, 55)"]);
    const field = page.locator(".aurora i").first();
    await expect(field).toHaveCSS("animation-play-state","running");
    const start = await field.evaluate(el => getComputedStyle(el).transform);
    await expect.poll(() => field.evaluate(el => getComputedStyle(el).transform)).not.toBe(start);
    await page.mouse.move(350,300);
    await expect(page.locator(".motion-cursor")).toHaveClass(/visible/);
    const card = page.locator(".item-card").first();
    await card.scrollIntoViewIfNeeded();
    await card.hover({position:{x:30,y:30}});
    await expect(page.locator(".motion-cursor")).toHaveClass(/interactive/);
    await expect.poll(() => card.evaluate(el=>el.style.getPropertyValue("--tilt-x"))).not.toBe("");
    await page.mouse.down();
    await expect(page.locator(".motion-cursor")).toHaveClass(/pressed/);
    // Release outside the link so the test stays on the homepage.
    await page.mouse.move(10,10);
    await page.mouse.up();
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    await expect(field).toHaveCSS("animation-play-state","paused");
    await page.evaluate(()=>window.scrollTo(0,0));
    await expect(field).toHaveCSS("animation-play-state","running");
    await page.emulateMedia({reducedMotion:"reduce"});
    await expect(field).toHaveCSS("animation-name","none");
    await expect(page.locator(".motion-cursor")).toBeHidden();
  } finally { await desktop.close(); }
  const mobile = await browser.newContext({baseURL:"http://localhost:3100", viewport:{width:390,height:844}, hasTouch:true, isMobile:true, colorScheme:"dark"});
  try {
    const page = await mobile.newPage();
    await page.goto("/fa");
    await expect(page.locator(".motion-cursor")).toBeHidden();
    await expect(page.locator(".aurora i").first()).toHaveCSS("animation-play-state","running");
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  } finally { await mobile.close(); }
});

test("section-specific choreography and symmetric collection filter controls", async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/en");
  for (const [id, motion] of [
    ["articles","editorial-unfold"],["projects","tile-assembly"],["journal-home","journal-swing"],
    ["gallery","gallery-fan"],["library","library-glide"],
  ]) {
    const card = page.locator("#"+id+" .item-card").first();
    // In a fresh seeded database some collections may be empty.
    if (!(await card.count())) continue;
    await page.locator("#"+id).evaluate(el=>el.scrollIntoView({block:"start"}));
    await expect(card).toHaveClass(/entered/);
    await expect(card).toHaveCSS("animation-name",motion);
    await page.waitForTimeout(1100);
  }
  const project = page.locator("#projects .item-card").first();
  await page.evaluate(()=>window.scrollTo(0,0));
  await expect(project).not.toHaveClass(/entered/);
  await page.locator("#projects").evaluate(el=>el.scrollIntoView({block:"start"}));
  await expect(project).toHaveCSS("animation-name","tile-assembly");
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(project).toHaveCSS("animation-name","none");

  for (const locale of ["en","fa"]) {
    for (const section of ["articles","projects","journal","library"]) {
      await page.goto("/"+locale+"/"+section+"?q=test");
      for (const width of [1440,768,641,390,360]) {
        await page.setViewportSize({width,height:900});
        const fields = await page.locator(".filters :is(input[type=search],select,.button)").evaluateAll(els=>els.map(el => {
          const r = el.getBoundingClientRect();
          return {height:r.height,top:r.top,left:r.left,right:r.right};
        }));
        expect(fields.length).toBeGreaterThanOrEqual(3);
        expect(fields.every(f=>f.height===48)).toBe(true);
        const iconCenter = await page.locator(".filters .search-field").evaluate(el=>{
          const input=el.querySelector("input")!.getBoundingClientRect();
          const icon=el.querySelector("svg")!.getBoundingClientRect();
          return Math.abs((input.top+input.height/2)-(icon.top+icon.height/2));
        });
        expect(iconCenter).toBeLessThanOrEqual(1);

        if (width>640) expect(new Set(fields.map(f=>f.top)).size).toBe(1);
        for (let i=0;i<fields.length;i++) {
          expect(fields[i].left).toBeGreaterThanOrEqual(0);
          expect(fields[i].right).toBeLessThanOrEqual(width+0.5);
        }
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
    }
  }
});

test("scroll reveals wait for the central reading area and scroll settling", async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/en");
  const card = page.locator("#projects .item-card").first();
  await expect(card).toHaveClass(/motion-ready/);
  const positionAt = async (fraction:number) => {
    await card.evaluate((el,fraction)=>window.scrollTo({
      top:window.scrollY+el.getBoundingClientRect().top-window.innerHeight*fraction,
      behavior:"instant",
    }),fraction);
  };
  // A card grazing the bottom of the viewport stays fully staged even if scrolling stops.
  await positionAt(.92);
  await page.waitForTimeout(420);
  await expect(card).toHaveClass(/motion-ready/);
  await expect(card).toHaveCSS("animation-play-state","paused");
  await expect(card).not.toHaveClass(/entered/);
  // When the user reaches the main reading area, a fresh scroll event resets
  // the delay instead of allowing an already-running animation to finish unseen.
  await positionAt(.40);
  await page.waitForTimeout(80);
  await expect(card).not.toHaveClass(/entered/);
  await positionAt(.34);
  await page.waitForTimeout(90);
  await expect(card).not.toHaveClass(/entered/);
  await expect(card).toHaveClass(/entered/);
  await expect(card).toHaveCSS("animation-play-state","running");
  await expect(card).toHaveCSS("animation-name","tile-assembly");
  await page.waitForTimeout(1100);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await expect(card).toHaveClass(/motion-ready/);
  await expect(card).not.toHaveClass(/entered/);
  // A fast pass through the center must not start the animation offscreen.
  await positionAt(.4);
  await page.waitForTimeout(50);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForTimeout(300);
  await expect(card).toHaveClass(/motion-ready/);
  await expect(card).not.toHaveClass(/entered/);
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(card).toHaveCSS("animation-name","none");
});
