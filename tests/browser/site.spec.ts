import { expect, test } from "@playwright/test";


test("TOP shows the title, key visual and site menu", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("entrance-seen", "1"));
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("星降る森の七夜");
  const nav = page.getByRole("navigation", { name: "サイト内メニュー" });
  await expect(nav.getByRole("link")).toHaveCount(5);
  await expect(nav.getByRole("link", { name: /トップ/ })).toHaveAttribute("aria-current", "page");
  const keyVisual = page.getByRole("img", { name: /星見館のドーム/ });
  await expect(keyVisual).toBeVisible();
  await expect.poll(() => keyVisual.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const broken = await page.locator("img").evaluateAll((images) =>
    images.filter((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth === 0).length);
  expect(broken).toBe(0);
});

test("entrance appears once per session and can be skipped", async ({ page }) => {
  await page.goto("./");
  const entrance = page.getByRole("dialog", { name: "星見館の入口" });
  await expect(entrance).toBeVisible();
  await entrance.getByRole("button", { name: "スキップしてTOPへ" }).click();
  await expect(entrance).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "星見館の入口" })).toHaveCount(0);
});

test("entrance is not shown on other pages", async ({ page }) => {
  await page.goto("story/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "星見館の入口" })).toHaveCount(0);
});

test("entrance under reduced motion opens the forest at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const entrance = page.getByRole("dialog", { name: "星見館の入口" });
  await entrance.getByRole("button", { name: "星を灯す" }).click();
  const enter = entrance.getByRole("button", { name: "森へ入る" });
  await expect(enter).toBeVisible({ timeout: 500 });
  await enter.click();
  await expect(entrance).toBeHidden();
});

test("Escape skips the entrance", async ({ page }) => {
  await page.goto("./");
  const entrance = page.getByRole("dialog", { name: "星見館の入口" });
  await expect(entrance).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(entrance).toBeHidden();
});

test("entrance keeps keyboard focus and Escape after lighting the stars", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  const entrance = page.getByRole("dialog", { name: "星見館の入口" });
  await expect(entrance.getByRole("button", { name: "星を灯す" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  expect(await entrance.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(entrance).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("entrance moves focus to the way in once it appears", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  const entrance = page.getByRole("dialog", { name: "星見館の入口" });
  await entrance.getByRole("button", { name: "星を灯す" }).focus();
  await page.keyboard.press("Enter");
  await expect(entrance.getByRole("button", { name: "森へ入る" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(entrance).toBeHidden();
});

test("story lists three nights in order and leads to the star map", async ({ page }) => {
  await page.goto("story/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ものがたり");
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["ドームの下の少女", "足りない星", "手のひらの星"]);
  await expect(page.getByRole("navigation", { name: "サイト内メニュー" }).getByRole("link", { name: /ものがたり/ })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "七つの場所を星図で見る" }).click();
  await expect(page).toHaveURL(/\/starmap\/$/);
});

test("star map switches nights by keyboard and wraps", async ({ page }) => {
  await page.goto("starmap/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("星図");
  const fourth = page.getByRole("button", { name: "四夜目 月見の池" });
  await fourth.focus();
  await page.keyboard.press("Enter");
  await expect(fourth).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { level: 2, name: "月見の池" })).toBeVisible();
  await page.getByRole("button", { name: "次の夜" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "霧の吊り橋" })).toBeVisible();
  await page.getByRole("button", { name: "七夜目 星見館" }).click();
  await page.getByRole("button", { name: "次の夜" }).click();
  await expect(page.getByRole("button", { name: "一夜目 村はずれの鳥居" })).toHaveAttribute("aria-pressed", "true");
});

test("star map fits a phone and every star is reachable by Tab", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("starmap/");
  const stars = page.getByRole("group", { name: "森の七つの場所" }).getByRole("button");
  await expect(stars).toHaveCount(7);
  for (const star of await stars.all()) await expect(star).toBeVisible();
  await stars.first().focus();
  for (let i = 1; i < 7; i++) {
    await page.keyboard.press("Tab");
    await expect(stars.nth(i)).toBeFocused();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const [label, href] of [["TOP", "./"], ["story", "story/"], ["star map", "starmap/"], ["heroine", "characters/shizuku/"], ["gallery", "gallery/"]]) {
  test(`${label} draws its 3D scene when motion is allowed`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => sessionStorage.setItem("entrance-seen", "1"));
    await page.goto(href);
    await expect(page.locator("canvas[data-three-ready]").first()).toBeAttached({ timeout: 15000 });
  });
}

test("3D stays off under reduced motion and the flat art remains", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => sessionStorage.setItem("entrance-seen", "1"));
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.locator("canvas[data-three-ready]")).toHaveCount(0);
});

test("star map buttons still drive the 3D chart by keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("starmap/");
  await expect(page.locator("canvas[data-three-ready]").first()).toBeAttached({ timeout: 15000 });
  const sixth = page.getByRole("button", { name: "六夜目 古い祠" });
  await sixth.focus();
  await page.keyboard.press("Enter");
  await expect(sixth).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { level: 2, name: "古い祠" })).toBeVisible();
});

const heroines = [
  ["shizuku", "六連 雫"],
  ["orika", "琴吹 織歌"],
  ["noa", "天川 ノア"],
  ["mia", "鷲宮 ミア"],
];

for (const [id, name] of heroines) {
  test(`heroine page for ${name} opens directly`, async ({ page }) => {
    const response = await page.goto(`characters/${id}/`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.getByRole("navigation", { name: "ヒロインを選ぶ" }).getByRole("link", { name: name.split(" ")[1], exact: true })).toHaveAttribute("aria-current", "page");
  });
}

test("heroine index links to each page and neighbors wrap", async ({ page }) => {
  await page.goto("characters/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("登場人物");
  await page.getByRole("link", { name: /六連 雫/ }).first().click();
  await expect(page).toHaveURL(/\/characters\/shizuku\/$/);
  await page.getByRole("link", { name: /前のヒロイン.*鷲宮 ミア/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("鷲宮 ミア");
  await page.getByRole("link", { name: /次のヒロイン.*六連 雫/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("六連 雫");
});

test("outfit switch toggles uniform and casual without expressions", async ({ page }) => {
  await page.goto("characters/shizuku/");
  const outfits = page.getByRole("group", { name: "衣装を選ぶ" });
  await expect(outfits.getByRole("button")).toHaveText(["制服", "私服"]);
  await expect(outfits.getByRole("button", { name: "制服" })).toHaveAttribute("aria-pressed", "true");
  const uniform = page.getByRole("img", { name: "制服姿の六連 雫" });
  await expect(uniform).toBeVisible();
  await expect.poll(() => uniform.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await uniform.getAttribute("src")).toContain("chara/shizuku-uniform.png");
  await outfits.getByRole("button", { name: "私服" }).click();
  await expect(outfits.getByRole("button", { name: "私服" })).toHaveAttribute("aria-pressed", "true");
  const casual = page.getByRole("img", { name: "私服姿の六連 雫" });
  await expect(casual).toBeVisible();
  await expect.poll(() => casual.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("group", { name: "表情を選ぶ" })).toHaveCount(0);
});

test("dialogue restarts with the new heroine after quick switches", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("characters/shizuku/");
  const picker = page.getByRole("navigation", { name: "ヒロインを選ぶ" });
  await picker.getByRole("link", { name: "織歌", exact: true }).click();
  await picker.getByRole("link", { name: "ノア", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("天川 ノア");
  const typed = page.locator("[data-typed]");
  await expect(typed).toHaveText(/^今夜は晴れ/);
  await expect(typed).not.toHaveText(/提灯|あの星/);
  await page.getByRole("button", { name: "全文を表示" }).click();
  await expect(typed).toHaveText("今夜は晴れ。シーイング良好。……つまり、星がよく見えるってこと。");
  await page.getByRole("button", { name: "次の台詞" }).click();
  await expect(typed).not.toHaveText(/今夜は晴れ/);
});

test("dialogue under reduced motion shows the full line at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("characters/mia/");
  await expect(page.locator("[data-typed]")).toHaveText("おかえり。今年もちゃんと来てくれたね。");
  await expect(page.getByRole("button", { name: "次の台詞" })).toBeVisible();
});

test("unknown heroine returns 404", async ({ page }) => {
  const response = await page.goto("characters/unknown/");
  expect(response?.status()).toBe(404);
});

test("the products page is gone and nothing links to it", async ({ page }) => {
  const response = await page.goto("special/");
  expect(response?.status()).toBe(404);
  await page.addInitScript(() => sessionStorage.setItem("entrance-seen", "1"));
  await page.goto("./");
  await expect(page.locator('a[href*="special"]')).toHaveCount(0);
});

test("missing pages show the forest 404 with a way home", async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("entrance-seen", "1"));
  const response = await page.goto("no-such-page/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("この先は森の外です");
  await page.getByRole("link", { name: "トップへ戻る" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("星降る森の七夜");
});

test("gallery filters six CG", async ({ page }) => {
  await page.goto("gallery/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ギャラリー");
  await expect(page.getByRole("button", { name: /を拡大$/ })).toHaveCount(15);
  await page.getByRole("button", { name: "CG", exact: true }).click();
  await expect(page.getByRole("button", { name: /を拡大$/ })).toHaveCount(6);
});

test("mobile gallery opens an image and restores keyboard focus on Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("gallery/");
  const trigger = page.getByRole("button", { name: "キービジュアルを拡大" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "キービジュアル" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("img")).toBeVisible();
  await expect.poll(() => dialog.getByRole("img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  const overflowing = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflowing).toBe(false);
});

test("scene filter and arrow keys let visitors browse without closing the gallery", async ({ page }) => {
  await page.goto("gallery/");
  await page.getByRole("button", { name: "CG", exact: true }).click();
  await expect(page.getByRole("button", { name: "雫（制服）を拡大" })).toHaveCount(0);
  await page.getByRole("button", { name: "ドームの下の少女を拡大" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("ドームの下の少女");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toHaveAccessibleName("足りない星");
  await page.keyboard.press("ArrowLeft");
  await expect(dialog).toHaveAccessibleName("ドームの下の少女");
});

test("favorites survive a reload, narrow the gallery and keep focus when the last one is removed", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // hydration の不一致などを拾う。静的プレビューの RSC プリフェッチ 404 は本機能と無関係なので除く
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().startsWith("Failed to load resource")) errors.push(message.text());
  });

  await page.goto("gallery/");
  const zoomButtons = page.getByRole("button", { name: /を拡大$/ });
  const saveScene = page.getByRole("button", { name: "ドームの下の少女をお気に入りに保存" });
  const savePortrait = page.getByRole("button", { name: "織歌（制服）をお気に入りに保存" });
  const favoritesFilter = page.getByRole("button", { name: "お気に入り", exact: true });

  await expect(saveScene).toHaveAttribute("aria-pressed", "false");
  await saveScene.click();
  await savePortrait.focus();
  await page.keyboard.press("Enter");
  await expect(saveScene).toHaveAttribute("aria-pressed", "true");
  await expect(savePortrait).toHaveAttribute("aria-pressed", "true");
  // 保存しても拡大は開かない
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.reload();
  await expect(saveScene).toHaveAttribute("aria-pressed", "true");
  await favoritesFilter.click();
  await expect(favoritesFilter).toHaveAttribute("aria-pressed", "true");
  await expect(zoomButtons).toHaveCount(2);
  await expect(zoomButtons.nth(0)).toHaveAccessibleName("ドームの下の少女を拡大");
  await expect(zoomButtons.nth(1)).toHaveAccessibleName("織歌（制服）を拡大");

  // 拡大中の左右キーはお気に入りの中だけを巡る
  await zoomButtons.nth(0).click();
  const dialog = page.getByRole("dialog");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toHaveAccessibleName("織歌（制服）");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toHaveAccessibleName("ドームの下の少女");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(zoomButtons.nth(0)).toBeFocused();

  await savePortrait.click();
  await expect(zoomButtons).toHaveCount(1);
  await expect(saveScene).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(zoomButtons).toHaveCount(0);
  const empty = page.getByText("まだお気に入りはありません", { exact: false });
  await expect(empty).toBeVisible();
  await expect(empty).toBeFocused();

  await page.reload();
  await favoritesFilter.click();
  await expect(empty).toBeVisible();
  await page.getByRole("button", { name: "すべて", exact: true }).click();
  await expect(zoomButtons).toHaveCount(15);
  expect(errors).toEqual([]);
});

test("gallery still works when saved favorites are corrupt or storage is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem("next-hp:gallery-favorites:v1", "{not json"); } catch {}
  });
  await page.goto("gallery/");
  await page.getByRole("button", { name: "お気に入り", exact: true }).click();
  await expect(page.getByText("まだお気に入りはありません", { exact: false })).toBeVisible();

  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException("blocked", "SecurityError"); };
    Storage.prototype.setItem = () => { throw new DOMException("blocked", "SecurityError"); };
  });
  await page.reload();
  const save = page.getByRole("button", { name: "キービジュアルをお気に入りに保存" });
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "お気に入り", exact: true }).click();
  await expect(page.getByRole("button", { name: /を拡大$/ })).toHaveCount(1);
});

test("an open favorite follows its image when another tab changes the saved list", async ({ page, context }) => {
  await page.goto("gallery/");
  for (const title of ["ドームの下の少女", "織歌（制服）"]) {
    await page.getByRole("button", { name: `${title}をお気に入りに保存` }).click();
  }
  const other = await context.newPage();
  await other.goto("gallery/");

  const favoritesFilter = page.getByRole("button", { name: "お気に入り", exact: true });
  await favoritesFilter.click();
  await page.getByRole("button", { name: "織歌（制服）を拡大" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("織歌（制服）");
  await expect(dialog.getByText("2 / 2")).toBeVisible();

  // 手前の絵だけが別タブで外れても、同じ絵と正しい番号のまま
  await other.getByRole("button", { name: "ドームの下の少女をお気に入りに保存" }).click();
  await expect(dialog).toHaveAccessibleName("織歌（制服）");
  await expect(dialog.getByText("1 / 1")).toBeVisible();

  // 開いている絵そのものが外れたら閉じ、残っている操作へフォーカスを戻す
  await other.getByRole("button", { name: "織歌（制服）をお気に入りに保存" }).click();
  await expect.poll(() => page.locator("dialog").evaluate((element: HTMLDialogElement) => element.open)).toBe(false);
  await expect(favoritesFilter).toBeFocused();
  await expect(page.getByText("まだお気に入りはありません", { exact: false })).toBeVisible();
});

test("Escape falls back to the selected filter when the opening button was removed in another tab", async ({ page, context }) => {
  await page.goto("gallery/");
  for (const title of ["ドームの下の少女", "織歌（制服）"]) {
    await page.getByRole("button", { name: `${title}をお気に入りに保存` }).click();
  }
  const other = await context.newPage();
  await other.goto("gallery/");

  const favoritesFilter = page.getByRole("button", { name: "お気に入り", exact: true });
  await favoritesFilter.click();
  await page.getByRole("button", { name: "ドームの下の少女を拡大" }).click();
  const dialog = page.getByRole("dialog");
  await page.keyboard.press("ArrowRight");
  await expect(dialog).toHaveAccessibleName("織歌（制服）");

  await other.getByRole("button", { name: "ドームの下の少女をお気に入りに保存" }).click();
  await expect(dialog).toHaveAccessibleName("織歌（制服）");
  await expect(dialog.getByText("1 / 1")).toBeVisible();

  // close 時点でフォーカスがダイアログ内に残る経路を狙う
  const closeButton = dialog.getByRole("button", { name: "閉じる" });
  await closeButton.focus();
  await expect(closeButton).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(favoritesFilter).toBeFocused();
});
