# 「星降る森の七夜」フェーズ2（Next.js 実装）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** このリポジトリのファンサイトを、承認済みデザインどおりの「星降る森の七夜」公式サイト風HP（7画面、静的出力）に置き換え、lint・単体・E2E・VRT がすべて通る状態にする。

**Architecture:**
- 作品データは `app/content/` の型付きモジュールに集め、ページ（サーバーコンポーネント）がそれを描く。
- 操作が必要な部分（入口演出、星図、キャラの衣装・表情・台詞、ギャラリー）だけをクライアントコンポーネントにし、判定ロジックは純粋関数に切り出して単体テストする。
- 画像はまだ無いので、`ArtFrame` がビルド時に `public/` のファイル有無を見て、無ければファイル名入りの差し替え枠を描く。

**Tech Stack:**
- Next.js 16.4.6（App Router、`output: "export"`）、React 19.3、Sass
- `@fontsource`（Shippori Mincho B1／Noto Sans JP／Klee One）
- `node --test`（単体）、Playwright 1.65（E2E・VRT）

**Spec:** `docs/superpowers/specs/2026-12-04-aoba-line-galge-site-design.md`（2026-12-05 改訂版）

**デザインの正:** Claude Design キャンバス https://claude.ai/artifact/CHaHB9EunnMXCkAQJ4WwgY。
Task 1 でその `.dc.html` を `docs/superpowers/design/` に保存する。各タスクの見た目・文言・演出は、対応するファイルを正として移植する。

## Global Constraints

- **Next.js の作法**: コードを書く前に、`node_modules/next/dist/docs/` の該当ガイドを読む（`AGENTS.md`）。対象は App Router のページ、`generateStaticParams`、`metadata`、`next/image`、静的出力。既存コードの書き方（`params` は Promise、`LayoutProps`）に合わせる。
- **静的出力の設定**: `output: "export"`、`trailingSlash: true`、`basePath` は `NEXT_PUBLIC_BASE_PATH`。画像やリンクのパスは `assetPath()` か `next/link` を通す。CI は `/next-hp` 配下で検証する。
- **作品名と場所の名前**
  - タイトル: 「星降る森の七夜」
  - 英字: 「SEVEN NIGHTS IN THE STARLIT FOREST」
  - 村: 「灯森（ひもり）村」
  - プラネタリウム: 「星見館（ほしみかん）」
- **ヒロイン**（並び順もこのとおり。id／名前／読み／由来）:
  - `shizuku` 六連 雫（むつら しずく）／六連星（昴）
  - `orika` 琴吹 織歌（ことぶき おりか）／織姫星 ベガ（こと座）
  - `noa` 天川 ノア（あまかわ のあ）／天の川・デネブ（はくちょう座）
  - `hikari` 鷲宮 光（わしみや ひかり）／彦星 アルタイル（わし座）
- **七つの場所**（夜の番号／id／名前／主なヒロイン）:
  - 1 `torii` 村はずれの鳥居／織歌
  - 2 `hotaru` 蛍の沢／光
  - 3 `sando` 苔の参道／織歌
  - 4 `tsukimi` 月見の池／ノア
  - 5 `tsuribashi` 霧の吊り橋／全員
  - 6 `hokora` 古い祠／雫
  - 7 `hoshimikan` 星見館／全員
- **画像のパス**（`public/art/` 配下。画像指示書 `docs/superpowers/specs/2026-12-04-aoba-line-image-prompts.md` と一致させる）:
  - `/art/key-visual.png`
  - `/art/chara/{id}-{yukata|casual}.png`
  - `/art/chara/{id}-face-{1..4}.png`
  - `/art/place/{n}-{placeId}.png`
  - `/art/cg/cg-{01..06}.png`
- **衣装と表情**: 衣装は `yukata`（浴衣）と `casual`（私服）。表情は浴衣のみで 1＝通常、2＝笑顔、3＝照れ、4＝驚き。私服では表情サムネイルを出さない。
- **入れないもの**: 魔法、音声、ボイスボタン、CV欄、年齢確認。
- **色**: 全ページ共通のダーク1テーマ。`app/globals.scss` の CSS 変数にする。
  - `--night #0d1630`
  - `--night-2 #16213f`
  - `--night-3 #101c3b`
  - `--forest #1c3a30`
  - `--moon #f2eee0`
  - `--mist #a9b3c8`
  - `--star #e8c872`
  - `--firefly #c8e66a`
  - `--lantern #e2754f`
  - 本文コントラストは 4.5:1 以上。
- **フォント**: `@fontsource/shippori-mincho-b1`（700/800、見出し）、`@fontsource-variable/noto-sans-jp`（本文）、`@fontsource/klee-one`（600、台詞・手書き）。`@fontsource-variable/noto-serif-jp` は外す。外部フォントの読み込みはしない。
- **動きを減らす設定**: `prefers-reduced-motion: reduce` で全アニメーションを止め、情報は欠けない。内容を最初から見えない状態で待たせる演出は使わない。
- **操作**: すべて `<button>` か `<a>`（`next/link`）で行う。タップ領域は44px以上。390px幅で横スクロールを出さない。

## Review Focus

1. **画像がまだ1枚も無い状態**: 全ページがビルドでき、壊れた `<img>` を出さず、差し替え枠（ファイル名つき）が出る。→ Task 2 の単体テストと E2E で確認する。
2. **sessionStorage が使えないブラウザ**（プライベートモードで例外になる）: 入口は表示されてもスキップで先に進め、2回目以降の判定で落ちない。→ Task 3 の単体テストで確認する。
3. **ヒロインを素早く続けて切り替える**: 前のヒロインの台詞のタイマーが残り、違う台詞が混ざる。→ Task 6 の E2E で確認する（2回続けて切り替えたら、表示中の台詞は最後のヒロインの1つ目の台詞の先頭で始まる）。
4. **390px幅でキーボードだけで星図を操作する**: 7つの星すべてにフォーカスが届き、横スクロールが出ない。→ Task 5 の E2E で確認する。
5. **サブパス `/next-hp` 配下**: 画像・リンク・入口からの遷移が壊れない。→ 既存の CI（`NEXT_PUBLIC_BASE_PATH=/next-hp` で E2E）が確認する。各タスクでパスを直書きしない。

---

### Task 1: デザインの保存と作品データ

**Files:**
- Create: `docs/superpowers/design/*.dc.html`
  - scratchpad の `aoba/project/` から全9ファイルをコピーする。
  - 無ければ Artifact ツールの `read` で `project/<name>` を取得する。
- Create: `app/content/site.ts`, `app/content/heroines.ts`, `app/content/places.ts`
- Test: `tests/unit/content.test.mjs`

**Interfaces:**
- Produces:
  - `app/content/heroines.ts`
    - `heroines: readonly Heroine[]`
    - `type HeroineId = "shizuku"|"orika"|"noa"|"hikari"`
    - `type Heroine = { id; name; short; kana; star; catch; grade; birthday; height; likes; description; lines: readonly [string,string,string] }`
    - `findHeroine(id: string): Heroine | undefined`
    - `heroineNeighbors(id: string): { previous: Heroine; next: Heroine } | undefined`
    - `standImage(id: HeroineId, outfit: "yukata"|"casual"): \`/art/chara/${string}.png\``
    - `faceImage(id: HeroineId, face: 1|2|3|4): \`/art/chara/${string}.png\``
    - `faceLabels = ["通常","笑顔","照れ","驚き"] as const`
  - `app/content/places.ts`
    - `places: readonly Place[]`
    - `type Place = { night: 1..7; id; name; kana; who: HeroineId | "all"; title; text; scene; image: \`/art/place/${string}.png\` }`
    - `nightLabel(n: number): string`（`1 → "一夜目"`）
  - `app/content/site.ts`
    - `siteTitle`, `siteTitleEn`, `catchCopy`, `intro`
    - `news: readonly { date; tag; title; href }[]`
    - `banners`, `scenes`（STORY の3場面: `{ night, placeId, title, text, image: "/art/cg/cg-0N.png", alt }`）
    - `artwork: readonly Artwork[]`
    - `type Artwork = { image; title; alt; kind: "cg"|"key"|"portrait" }`
    - `products`, `shopBonuses`, `specRows`, `wallpapers`
  - 文言はすべて `docs/superpowers/design/` の該当 `.dc.html` の `renderVals()` から移す。

- [ ] **Step 1: Write the failing test** `tests/unit/content.test.mjs`

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { heroines, findHeroine, heroineNeighbors, standImage, faceImage } from "../../app/content/heroines.ts";
import { places, nightLabel } from "../../app/content/places.ts";
import { artwork, scenes } from "../../app/content/site.ts";

test("four heroines in the fixed order with kanji/katakana names", () => {
  assert.deepEqual(heroines.map((h) => h.id), ["shizuku", "orika", "noa", "hikari"]);
  for (const h of heroines) {
    assert.match(h.name, /^[\p{Script=Han}\p{Script=Katakana}ー]+ [\p{Script=Han}\p{Script=Katakana}ー]+$/u);
    assert.equal(h.lines.length, 3);
    assert.equal(findHeroine(h.id), h);
  }
  assert.equal(findHeroine("__proto__"), undefined);
});

test("neighbors wrap at both ends", () => {
  assert.equal(heroineNeighbors("shizuku").previous.id, "hikari");
  assert.equal(heroineNeighbors("hikari").next.id, "shizuku");
  assert.equal(heroineNeighbors("missing"), undefined);
});

test("image paths follow the prompt sheet", () => {
  assert.equal(standImage("noa", "yukata"), "/art/chara/noa-yukata.png");
  assert.equal(faceImage("orika", 3), "/art/chara/orika-face-3.png");
  assert.deepEqual(places.map((p) => p.image), [
    "/art/place/1-torii.png", "/art/place/2-hotaru.png", "/art/place/3-sando.png", "/art/place/4-tsukimi.png",
    "/art/place/5-tsuribashi.png", "/art/place/6-hokora.png", "/art/place/7-hoshimikan.png",
  ]);
  assert.equal(artwork.length, 15);
  assert.deepEqual(scenes.map((s) => s.image), ["/art/cg/cg-01.png", "/art/cg/cg-02.png", "/art/cg/cg-03.png"]);
});

test("places are seven nights with valid heroine references", () => {
  assert.deepEqual(places.map((p) => p.night), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(places.map((p) => p.who), ["orika", "hikari", "orika", "noa", "all", "shizuku", "all"]);
  assert.equal(nightLabel(1), "一夜目");
  assert.equal(nightLabel(7), "七夜目");
});
```

- [ ] **Step 2: 失敗を確かめる**
  - Run: `npm run test:unit`
  - Expected: FAIL（`app/content/heroines.ts` が見つからない）
- [ ] **Step 3: 3つのモジュールを実装する**
  - 既存の `app/characters.ts` と同じく `as const satisfies` で型を固める。
  - 旧ファイルはまだ消さない（Task 9 で消す）。
- [ ] **Step 4: 通ることを確かめる**
  - Run: `npm run test:unit`
  - Expected: PASS（既存テストも含めて全件）
- [ ] **Step 5: Commit**
  - `Add starry forest content data and design reference`

### Task 2: テーマ・フォント・共通フレーム・画像枠と TOP

**Files:**
- Modify:
  - `package.json`（fontsource を差し替え）
  - `app/layout.tsx`（フォントの import、`metadata` を新作品に、`<body>` は夜色）
  - `app/globals.scss`（色トークン、基本の文字組み、`prefers-reduced-motion`）
  - `app/_motion.scss`（またたき・流れ星・蛍・提灯の keyframes）
  - `app/site-frame.tsx` と `app/frame.module.scss`（Nav／Footer をデザインの Nav・Footer に）
  - `app/page.tsx` と `app/page.module.scss`（TOP をデザインの Main に）
- Create:
  - `app/art-frame.tsx`（サーバーコンポーネント）
  - `app/art-exists.ts`
  - `public/art/.gitkeep`
- Test: `tests/unit/art-exists.test.mjs`, `tests/browser/site.spec.ts`（TOP 部分を書き換え）

**Interfaces:**
- Produces:
  - `artExists(src: \`/${string}\`): boolean`
    - `app/art-exists.ts`。`public/` 配下のファイルの有無を `existsSync` で返す。ビルド時にだけ使う。
  - `<ArtFrame src alt ratio="3 / 2"|"2 / 3"|"1 / 1" label? sizes? priority? round? />`
    - ファイルがあれば `next/image`（`assetPath(src)`、`fill`）を描く。
    - 無ければ `<figure data-placeholder>` に、ファイル名（`src` から `/art/` を除いたもの）と `label` を描く。
  - `SiteFrame({ children, current?: "/"|"/story/"|"/starmap/"|"/characters/"|"/gallery/"|"/special/" })`
    - ナビの名前は `aria-label="サイト内メニュー"`。
    - 各リンクの読み上げ名は日本語（トップ、ものがたり、星図、登場人物、ギャラリー、製品・特典）。
    - 現在のページに `aria-current="page"` を付ける。

- [ ] **Step 1: 失敗するテストを書く**
  - `tests/unit/art-exists.test.mjs`:
    - `artExists("/art/key-visual.png") === false`（まだ無い）
    - `artExists("/icon-missing.png") === false`
    - `artExists("/next.svg") === true`（既存ファイル）
  - E2E `TOP shows the title, placeholders and site menu`:
    - `goto("./")`
    - 入口を避けるため、`page.addInitScript(() => sessionStorage.setItem("entrance-seen","1"))` を先に入れる。
    - `h1` が「星降る森の七夜」。
    - ナビ「サイト内メニュー」に6リンク。
    - `[data-placeholder]` に `key-visual.png` が含まれる。
    - `naturalWidth === 0` の `img` が0件。
- [ ] **Step 2: 失敗を確かめる**
  - Run: `npm run test:unit` → Expected: FAIL（`art-exists` が無い）
- [ ] **Step 3: 実装する**
  - `npm i @fontsource/shippori-mincho-b1 @fontsource/klee-one && npm rm @fontsource-variable/noto-serif-jp`
  - その後、上記ファイルを `docs/superpowers/design/Nav.dc.html`・`Footer.dc.html`・`Main.dc.html` に合わせて書く。
  - 旧ページはこの時点では旧データのまま動けばよい。
- [ ] **Step 4: 確かめる**
  - Run: `npm run lint && npm run test:unit && npm run build && npx playwright test --project=e2e -g "TOP shows"`
  - Expected: すべて PASS
- [ ] **Step 5: Commit**
  - `Build the starry night frame, art placeholders and TOP`

### Task 3: 入口演出（ENTRANCE）

**Files:**
- Create:
  - `app/entrance/entrance.tsx`（client）
  - `app/entrance/entrance-state.ts`
  - `app/entrance/entrance.module.scss`
- Modify: `app/page.tsx`（TOP にだけ `<Entrance />` を重ねる）
- Test: `tests/unit/entrance.test.mjs`, `tests/browser/site.spec.ts`

**Interfaces:**
- Produces（`entrance-state.ts`）:
  - `ENTRANCE_KEY = "entrance-seen"`
  - `hasSeenEntrance(storage: Pick<Storage,"getItem"> | null): boolean`
    - 例外や `null` なら `false`。
  - `markEntranceSeen(storage: Pick<Storage,"setItem"> | null): void`
    - 例外は握りつぶす。
- 振る舞い:
  - 初回だけ、全画面の `role="dialog" aria-label="星見館の入口"` を出す。
    - 「星を灯す」（button）を押すと、星・線・タイトルの演出のあと「森へ入る」（button）が現れる。押すと閉じて、`markEntranceSeen` を呼ぶ。
    - 「スキップしてTOPへ」（button）は常に出す。
    - Esc キーでもスキップできる。
  - 閉じたら、TOP の `h1` にフォーカスを移す。
  - 動きを減らす設定では、「星を灯す」で即座に「森へ入る」が出る。
  - 表示はクライアントでの判定後にだけ行う。サーバー出力には含めず、VRT にも出さない。

- [ ] **Step 1: 失敗するテストを書く**
  - 単体:
    - `hasSeenEntrance({ getItem: () => "1" }) === true`
    - `hasSeenEntrance({ getItem: () => { throw new Error("blocked"); } }) === false`
    - `hasSeenEntrance(null) === false`
    - `markEntranceSeen({ setItem: () => { throw new Error("quota"); } })` が例外を出さない
  - E2E:
    - `entrance appears once per session and can be skipped`:
      - 初回は dialog が見える。
      - 「スキップしてTOPへ」で閉じ、`h1` にフォーカス。
      - `reload` 後は dialog が出ない。
    - `entrance is not shown on deep links`:
      - `goto("characters/shizuku/")` で dialog 0件。
    - `entrance under reduced motion`:
      - `emulateMedia({ reducedMotion: "reduce" })` で「星を灯す」を押す。
      - 直後に「森へ入る」が見え、押すと閉じる。
- [ ] **Step 2: 失敗を確かめる**
  - `npm run test:unit` → Expected: FAIL
- [ ] **Step 3: 実装する**
  - 見た目と演出の段階は `docs/superpowers/design/Entrance.dc.html` のとおり。
  - SVG の星と線は CSS のトランジションで再生する。
- [ ] **Step 4: 確かめる**
  - `npm run lint && npm run test:unit && npm run build && npx playwright test --project=e2e -g "entrance"`
  - Expected: PASS
- [ ] **Step 5: Commit**
  - `Add the planetarium entrance on TOP`

### Task 4: STORY

**Files:**
- Modify: `app/story/page.tsx`
- Create: `app/story/story.module.scss`
- Test: `tests/browser/site.spec.ts`

- [ ] **Step 1: 失敗するテストを書く** `story lists three nights in order`
  - `h1` が「ものがたり」。
  - `h3` の並びが「ドームの下の少女」「足りない星」「手のひらの星」。
  - 「七つの場所を星図で見る」のリンクで `/starmap/` に移る。
- [ ] **Step 2: 失敗を確かめる**（Run: `npx playwright test --project=e2e -g "story lists"` → FAIL）
- [ ] **Step 3: 実装する**
  - `docs/superpowers/design/Story.dc.html` を移植する。
  - 場面の画像は `ArtFrame`、文言は `scenes`。
  - ドームの星空の回転は CSS で行う。
- [ ] **Step 4: 確かめる**（`npm run build && npx playwright test --project=e2e -g "story lists"` → PASS）
- [ ] **Step 5: Commit**
  - `Rebuild STORY around the seven nights`

### Task 5: STAR MAP

**Files:**
- Create:
  - `app/starmap/page.tsx`
  - `app/starmap/star-map.tsx`（client）
  - `app/starmap/starmap.module.scss`
- Test: `tests/browser/site.spec.ts`

**Interfaces:**
- Consumes: `places`, `nightLabel`, `findHeroine`（Task 1）, `ArtFrame`（Task 2）
- `ArtFrame` はサーバー側で全7枚分を描いて `children` として渡す。`star-map.tsx` は選択中の1枚だけを表示する（`hidden`）。
- `<StarMap>` の状態は `selected: number`（0〜6）だけ。
  - 各星は `<button aria-pressed aria-label="一夜目 村はずれの鳥居">`。
  - 「前の夜」「次の夜」ボタンは端で一周する。
- 星の座標はデザインの値を使う。
  - PC（`x,y`%）: `8,78 22,58 34,74 48,48 62,64 76,36 91,20`
  - スマホ（760px以下）: `24,93 70,80 34,66 68,52 30,38 66,24 44,8`

- [ ] **Step 1: 失敗するテストを書く**
  - `star map switches nights by keyboard`:
    - `goto("starmap/")`
    - 「四夜目 月見の池」ボタンにフォーカスして Enter を押す。
    - `aria-pressed="true"` になり、`h2` が「月見の池」。
    - 「次の夜」で `h2` が「霧の吊り橋」。
    - 七夜目で「次の夜」を押すと一夜目に戻る。
  - `star map fits a phone`:
    - 390×844 で7つのボタンがすべて表示されている。
    - Tab で7つすべてにフォーカスが届く。
    - `document.documentElement.scrollWidth <= innerWidth`
- [ ] **Step 2: 失敗を確かめる**（FAIL: 404）
- [ ] **Step 3: 実装する**
  - `docs/superpowers/design/Route.dc.html`（STAR MAP）を移植する。
  - `SiteFrame current="/starmap/"`。
- [ ] **Step 4: 確かめる**（build と `-g "star map"` → PASS）
- [ ] **Step 5: Commit**
  - `Add the star map of the seven places`

### Task 6: CHARACTER（一覧・個別・衣装・表情・台詞）

**Files:**
- Modify:
  - `app/characters/page.tsx`（一覧：4人のカードから個別ページへ）
  - `app/characters/[id]/page.tsx`（`generateStaticParams` を `heroines` から）
  - `app/characters/picker.tsx`（アイコン帯）
  - `app/characters/showcase.tsx`
- Create:
  - `app/characters/dialogue.ts`
  - `app/characters/message-window.tsx`（client）
  - `app/characters/outfit-switcher.tsx`（client）
  - `app/characters/characters.module.scss`
- Test: `tests/unit/dialogue.test.mjs`, `tests/browser/site.spec.ts`

**Interfaces:**
- Produces（`dialogue.ts`、純粋関数）:
  - `type Dialogue = { line: number; shown: number }`
  - `tick(d: Dialogue, length: number): Dialogue`
    - `shown` を1増やす。上限は `length`。
  - `advance(d: Dialogue, length: number, count: number): Dialogue`
    - 表示途中なら `shown = length`（全文）。
    - 表示し終わっていれば `{ line: (line+1) % count, shown: 0 }`。
  - `isDone(d: Dialogue, length: number): boolean`
- `<MessageWindow name lines />`
  - 60ms ごとに `tick` する。
  - 動きを減らす設定（`matchMedia`）では初期値を `shown = length` にする。
  - 個別ページ間の移動ではコンポーネントを `key={heroine.id}` で作り直し、タイマーはアンマウント時に止める。
  - ボタンの名前は「全文を表示」または「次の台詞」。
- `<OutfitSwitcher heroineId>`
  - 衣装ボタン2つ（`aria-pressed`）と、浴衣のときだけ表情ボタン4つ。
  - 立ち絵と表情の画像は、サーバーで描いた `ArtFrame` を `slots` として受け取り、表示を切り替える。
  - 衣装はページ間で保持しない。個別ページは毎回浴衣・通常で始まる。

- [ ] **Step 1: 失敗するテストを書く**
  - 単体:
    - `tick({line:0,shown:4},5)` → `{line:0,shown:5}`
    - `tick({line:0,shown:5},5)` → `{line:0,shown:5}`
    - `advance({line:0,shown:2},5,3)` → `{line:0,shown:5}`
    - `advance({line:2,shown:5},5,3)` → `{line:0,shown:0}`
    - `isDone({line:0,shown:5},5) === true`
  - E2E:
    - `each heroine page opens directly`:
      - 4人それぞれ `goto("characters/<id>/")` で status 200。
      - `h1` が名前。
    - `outfit switch hides expressions`:
      - 雫のページで「私服」を押す。
      - 表情ボタン（`role=group name="表情を選ぶ"`）が0件になる。
      - 「浴衣」で戻すと表情ボタンが4件。
    - `dialogue restarts per heroine`:
      - 雫のページから、アイコン帯の「織歌」→「ノア」を続けて押す。
      - メッセージ枠のテキストが、ノアの1つ目の台詞の先頭（「今夜は晴れ。」）で始まる。
    - `dialogue under reduced motion shows full text at once`:
      - reduce で光のページを開き、全文「遅い！ 蛍、もう出てきちゃってるよ！」が即座に見える。
    - `unknown heroine returns 404`:
      - `characters/unknown/` は 404。
- [ ] **Step 2: 失敗を確かめる**（`npm run test:unit` → FAIL）
- [ ] **Step 3: 実装する**
  - `docs/superpowers/design/Character.dc.html` を移植する。
  - 前後のヒロインへのリンクには `heroineNeighbors` を使う。
- [ ] **Step 4: 確かめる**
  - `npm run lint && npm run test:unit && npm run build && npx playwright test --project=e2e -g "heroine|outfit|dialogue"`
  - Expected: PASS
- [ ] **Step 5: Commit**
  - `Rebuild the heroine pages with outfits and dialogue`

### Task 7: GALLERY

**Files:**
- Modify:
  - `app/gallery/page.tsx`（`artwork` を `app/content/site.ts` から）
  - `app/gallery/gallery.tsx`
    - 絞り込みは「すべて／CG／キービジュアル／立ち絵／お気に入り」。
    - 画像が無いときは、ライトボックスにも差し替え枠を出す。
    - 拡大ボタンとダイアログの名前は、今のまま「<title>を拡大」と `<title>` にする。
  - 見た目の SCSS（夜の配色）
- Test: `tests/browser/site.spec.ts`（既存のギャラリーテスト群の名前と期待値を新しいタイトルに更新する）, `tests/unit/favorites.test.mjs`（そのまま通ること）

**Interfaces:**
- Consumes:
  - `artwork`（Task 1）
  - 画像の有無は、ページ（サーバー）で `artExists` を使って `available: boolean` を付けて渡す（`Artwork & { available: boolean }`）。

- [ ] **Step 1: テストを更新する**
  - 既存の「mobile gallery opens an image and restores keyboard focus on Escape」を、「キービジュアルを拡大」で開く形のまま新しい作品に合わせる。
    - ダイアログ内では、`img` の代わりに `[data-placeholder]` が見えることを確認する（画像が無いため）。
  - 「CG」で絞ると6件になることを確認する。
- [ ] **Step 2: 失敗を確かめる**（`-g "gallery"` → FAIL）
- [ ] **Step 3: 実装する**
  - デザインは `docs/superpowers/design/Gallery.dc.html`。
  - お気に入りのロジック（`favorites.ts`）と、フォーカスの扱いは今のまま残す。
- [ ] **Step 4: 確かめる**
  - `npm run test:unit && npm run build && npx playwright test --project=e2e -g "gallery"` → PASS
- [ ] **Step 5: Commit**
  - `Bring the gallery into the starry forest`

### Task 8: SPECIAL と 404

**Files:**
- Create: `app/special/page.tsx`, `app/special/special.module.scss`
- Modify: `app/not-found.tsx`（夜の配色で「この先は森の外です」とTOPへのリンク）
- Test: `tests/browser/site.spec.ts`

- [ ] **Step 1: 失敗するテストを書く** `special lists products and spec`
  - `h1` が「製品・特典」。
  - SPEC 表の「ジャンル」行が「夏の夜の森と星の恋愛アドベンチャー」。
  - 「レーティング」行が「全年齢」。
  - 390px で `scrollWidth <= innerWidth`。表は枠内でスクロールする。
- [ ] **Step 2: 失敗を確かめる**（FAIL: 404）
- [ ] **Step 3: 実装する**
  - `docs/superpowers/design/Special.dc.html` を移植する。
- [ ] **Step 4: 確かめる**（build と `-g "special"` → PASS）
- [ ] **Step 5: Commit**
  - `Add the products and spec page`

### Task 9: 旧サイトの撤去・README・見た目テストの更新

**Files:**
- Delete:
  - `public/cafe/`
  - `app/characters.ts`
  - `app/site-content.ts`
  - `app/subpage.module.scss` と `app/page.module.scss` のうち使われなくなった部分（ファイルごと不要なら削除）
  - `tests/unit/characters.test.mjs`
  - 旧ページ向けの E2E（ココア等の名前を含むもの）
- Modify:
  - `README.md`: 作品の説明を新しいものにする。画像の置き場所 `public/art/` と画像指示書の場所を追記する。
  - `tests/browser/site.visual.spec.ts`: routes を top, story, starmap, characters, profile（`characters/shizuku/`）, gallery, special の7つにする。入口は `addInitScript` で抑止する。
  - `tests/browser/snapshots/`: 基準画像を作り直す。
- Test: 全スイート

- [ ] **Step 1: 旧コンテンツの名前が残っていないことを確かめる**
  - `grep -rE "ココア|チノ|リゼ|千夜|シャロ|ご注文|gochiusa|cafe" app tests public README.md`
  - Expected: 出力なし
- [ ] **Step 2: 基準画像を作り直す**
  - Run: `npm run build && npm run test:vrt:update`
  - 生成された14枚を開いて、崩れが無いことを目で確認する。
- [ ] **Step 3: 全スイートを通す**
  - Run: `npm run lint && npm run test:unit && npm run build && npm run test:e2e && npm run test:vrt`
  - Expected: すべて PASS
- [ ] **Step 4: サブパスでも通す**
  - PowerShell で `$env:NEXT_PUBLIC_BASE_PATH="/next-hp"; npm run build; npm run test:e2e`
  - Expected: PASS
- [ ] **Step 5: Commit**
  - `Retire the fan site and refresh visual baselines`
