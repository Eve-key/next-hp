# 「終着駅まで、あと七駅」フェーズ1（画像指示書＋Claude Design）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ChatGPT 用の画像指示書を作り、Claude Design のキャンバス上に全7画面の回遊できるデザイン試作を完成させ、ユーザーのOKをもらう。

**Architecture:** 既存キャンバス https://claude.ai/artifact/CHaHB9EunnMXCkAQJ4WwgY の中身を置き換え、画面ごとに1アートボード（`.dc.html`）を作る。共通のヘッダーとフッターは部品アートボードにして `<dc-import>` で使い回す。画像はまだ無いので、画像指示書と同じ縦横比・ファイル名を書いたプレースホルダで描く。

**Tech Stack:** Claude Design（Design 型アーティファクト、`.dc.html` 形式）、Google Fonts、`orca-cli` の内蔵ブラウザでのスクリーンショット確認。

**Spec:** `docs/superpowers/specs/2026-12-04-aoba-line-galge-site-design.md`

**範囲外:** フェーズ2（Next.js 実装）。デザイン承認後に別の計画として書く。

## Global Constraints

- タイトル「終着駅まで、あと七駅」。路線名「青葉線」。最終運行は八月三十一日。
- ヒロイン（id／表示名／読み）: `kaho` 早瀬 夏帆（はやせ かほ）、`chikage` 篠宮 千景（しのみや ちかげ）、`haru` 一ノ瀬 ハル（いちのせ はる）、`sumi` 柚木 澄（ゆずき すみ）。名前は漢字かカタカナのみ。
- 駅（番号／id／名前）: 01 `aobacho` 青葉町（始発）、02 `inaho` 稲穂、03 `minazukibashi` 水無月橋、04 `hotarusawa` 蛍沢、05 `himawaridai` ひまわり台、06 `kumoi` 雲井、07 `natsumigahara` 夏見ヶ原（終着）。
- 魔法・ファンタジー要素なし。音声・BGM・ボイスボタン・CV欄なし。年齢確認なし。
- 衣装は 夏服の制服（`uniform`）／私服（`casual`）の2種。表情差分は制服のみ1人4枚。私服に切り替えたら表情サムネイルを隠す。
- 色トークン（全アートボード共通。本文コントラスト 4.5:1 以上）:
  - `ink #1b2a44`（文字）
  - `paper #f6f3ea`（地）
  - `cloud #ffffff`
  - `sky #3a8fd6`（装飾）
  - `sky-deep #1f5f99`（文字可）
  - `paddy #5c8f3a`（装飾）
  - `paddy-deep #3e6b25`（文字可）
  - `cream #efe4c4`（車体クリーム）
  - `vermilion #c8432b`（朱、文字可）
  - `muted #5a6478`（補助文字）
- フォント:
  - 見出し・駅名標風: `Zen Kaku Gothic New` 700/900
  - 本文: `Noto Sans JP` 400/500/700
  - 切符・日付・番号: `DotGothic16`
  - 3つとも `@fontsource` にあるもの（フェーズ2で同梱するため）。
- アンチゴール: グラデーションの多用、左ボーダーのカード、絵文字アイコン、参考サイトの写し。アイコンは線のSVG。
- すべてのアートボードは PAGE（`expand: "fill"`、幅1440、流体レイアウト）。390px幅で横スクロールが出ないこと。タップ領域は44px以上。
- 動きを減らす設定（`prefers-reduced-motion: reduce`）では全アニメーションを止め、情報が欠けないこと。
- 入口画面は TOP からだけ入る（直リンクの画面には出さない）。必ずスキップできる。

## Review Focus

1. **390px幅**: ヒロインのアイコン列、路線図（7駅の横並び）、SPEC表で横スクロールが出ない。路線図は縦向きに組み替え、表は枠内でスクロール。→ 各画面の確認ステップで 390px のスクリーンショットを撮って確認する。
2. **動きを減らす設定**: 入口画面は演出なしで「入場する」ボタンだけになる。台詞は即座に全文表示。流れる帯や車窓の演出は止まる。→ Task 3・7 の確認ステップで、エミュレートした状態のスクリーンショットを撮る。
3. **キーボード操作**: 入口のスキップ、ヒロインの切り替え、衣装の切り替え、駅の選択、ライトボックスの開閉と前後が、すべて `<button>` か `<a href>` で操作できる。→ 各インタラクティブ画面のマークアップ確認で、`div` に onClick がないことを grep する。
4. **画像が無い状態**: プレースホルダは固定の縦横比を持ち、ファイル名を表示する。画像が来ても配置が崩れない。→ Task 2 で決める共通プレースホルダの書き方を全画面で使う。
5. **状態の組み合わせ**: 私服のままヒロインを切り替えても、衣装は私服のまま、表情サムネイルは隠れたまま。台詞の1文字表示は、ヒロインを切り替えたら最初からやり直す。→ Task 7 で確認する。

---

### Task 1: ChatGPT 用の画像指示書

**Files:**
- Create: `docs/superpowers/specs/2026-12-04-aoba-line-image-prompts.md`

**Interfaces:**
- Produces: 画像のファイル名と縦横比。以降の全タスクのプレースホルダと、フェーズ2の `public/` 配置がこれに従う。
  | 種類 | ファイル名 | サイズ（ChatGPTの出力サイズ） | 透過 | 枚数 |
  |---|---|---|---|---|
  | キービジュアル | `key-visual.png` | 1536×1024 | なし | 1 |
  | 立ち絵 | `chara/{id}-{uniform\|casual}.png` | 1024×1536 | あり | 8 |
  | 表情 | `chara/{id}-face-{1..4}.png` | 1024×1024 | あり | 16 |
  | 駅の風景 | `station/{01..07}-{stationId}.png` | 1536×1024 | なし | 7 |
  | イベントCG | `cg/cg-{01..06}.png` | 1536×1024 | なし | 6 |
- ロゴは画像にせず、文字組みで作る（指示書にもその旨を書く）。

- [ ] **Step 1: キャラ固定設定文を書く**
  - 4人それぞれについて、髪型、髪色、目の色、身長と体格、表情の癖、夏服の制服、私服を書く。
  - 制服のデザインは4人共通の1つ（白の半袖ブラウス、紺のスカート、朱のリボン。学校名は架空）とする。
  - 私服は4人で色と系統がかぶらないようにする（例: 夏帆＝明るい色のTシャツ、千景＝きれいめのブラウス、ハル＝カメラを提げたラフな格好、澄＝白いワンピースと麦わら帽子）。
- [ ] **Step 2: 共通の画風指示を書く**
  - 日本の恋愛アドベンチャーゲームの立ち絵風。夏の強い光、透明感のある塗り。
  - 全プロンプトの先頭に付ける1段落にする。
  - 特定の実在作品や絵師の名前は入れない。
- [ ] **Step 3: 全38枚分の指示文を書く**
  - 上の表のすべてのファイルについて、そのまま ChatGPT に貼れる指示文を書く。
  - 立ち絵と表情は、「共通の画風指示 ＋ キャラ固定設定文 ＋ ポーズ／表情」の順にする。
  - 表情4種は全員共通の「通常／笑顔／照れ／驚き」とする。
  - 指示書の冒頭に、ChatGPT での作り方のコツを書く。
    - 1キャラにつき1つの会話で作り、最初の立ち絵を基準として添付し続ける。
    - 背景透過の指定方法。
- [ ] **Step 4: 枚数を数えて確認する**
  - Run: `grep -c "^#### " docs/superpowers/specs/2026-12-04-aoba-line-image-prompts.md`（各画像を `####` 見出しにしておく）
  - Expected: `38`
- [ ] **Step 5: Commit**
```bash
git add docs/superpowers/specs/2026-12-04-aoba-line-image-prompts.md
git commit -m "Add ChatGPT image prompts for the Aoba Line site"
```

### Task 2: キャンバスの初期化と共通部品（ヘッダー・フッター）

**Files（キャンバス内。ローカルの作業フォルダは scratchpad の `aoba/`）:**
- Modify: `project/canvas.json`（タイトル「終着駅まで、あと七駅 公式サイト」、アートボード9枚、`launch` は `Entrance.dc.html` の focused 表示）
- Create: `project/Nav.dc.html`, `project/Footer.dc.html`
- Remove: 旧 `project/Main.dc.html` の中身は Task 4 で TOP として書き直す（ファイル名は維持）

**Interfaces:**
- Produces:
  - `<dc-import name="Nav" current="top|story|route|character|gallery|special">`
    - ナビのリンク先: `Main.dc.html`, `Story.dc.html`, `Route.dc.html`, `Character.dc.html`, `Gallery.dc.html`, `Special.dc.html`
    - 現在のページに下線（朱）を引く。
    - 390px 幅ではメニューボタンで開閉する。
  - `<dc-import name="Footer">`
  - プレースホルダの書き方（全画面共通）: `<figure>` に固定の `aspect-ratio`、切符風の破線枠、`DotGothic16` で Task 1 のファイル名を表示する。
- キャンバス配置: 1行目に Entrance・Main・Story・Route、2行目に Character・Gallery・Special、3行目に Nav・Footer。間隔は横 80、縦 120。

- [ ] **Step 1: 着手前に `artifact-design` スキルを読み込む**（設計書のフェーズ1の約束）
- [ ] **Step 2: 既存キャンバスの `project/canvas.json` を読み込む**
  - 中身は `Main.dc.html` だけのはず。
- [ ] **Step 3: `canvas.json`・`Nav.dc.html`・`Footer.dc.html` を書いて公開する**
  - 色トークンとフォントは Global Constraints のとおり。
  - Nav は、駅名標を模した白地・紺文字・下に朱の線。
- [ ] **Step 4: 確認する**
  - `orca-cli` の内蔵ブラウザで Nav を 1440px と 390px で撮る。
  - Expected: 390px でメニューボタンが表示され、横スクロールがない。

### Task 3: ENTRANCE（入口画面）

**Files:** Create: `project/Entrance.dc.html`（`is_interactive: true`）

**Interfaces:**
- Consumes: Task 2 の色とフォント。
- Produces: 「入場する」と「スキップ」の2つの `<a href="Main.dc.html">`。

- [ ] **Step 1: 書いて公開する**
  - 夏空の地に、DotGothic16 で組んだ切符（「青葉町 → 夏見ヶ原」「8月31日限り有効」）を置く。
  - 「入場する」を押すと、切符が改札に吸い込まれ、ゲートが左右に開くアニメーションを再生し、そのあと TOP へ移る（状態で段階を管理）。
  - 「スキップ」は常に表示し、すぐ TOP へ移る。
  - 動きを減らす設定ではアニメーションを無効化し、「入場する」で即座に移る。
- [ ] **Step 2: 確認する**
  - 1440px、390px、reduced motion の3つの状態でスクリーンショットを撮る。
  - Expected: どの状態でも、2つのボタンが見えて押せる。

### Task 4: TOP

**Files:** Modify: `project/Main.dc.html`（全面書き直し、`is_interactive: true`）

- [ ] **Step 1: 書いて公開する**
  - 構成: `Nav` → キービジュアル（`key-visual.png` のプレースホルダ 3:2）にタイトルの文字組みとキャッチコピー → 発売日の帯（`[発売日]`、予約・体験版ボタン）→ 流れる帯（「青葉線 最終運行 8.31」）→ NEWS（4件）→ バナー群（体験版、店舗特典、壁紙、OPムービー枠。2列のグリッド）→ `Footer`。
  - 演出:
    - 入道雲がゆっくり流れる
    - 夏の光のきらめき
    - 踏切の警報灯の点滅（装飾）
    - スクロールで要素が現れる
    - ボタンやカードにマウスを乗せたときの反応
- [ ] **Step 2: 確認する**
  - 1440px、390px のスクリーンショットを撮る。
  - Expected: 390px で横スクロールなし、バナーは1列。

### Task 5: STORY

**Files:** Create: `project/Story.dc.html`

- [ ] **Step 1: 書いて公開する**
  - `Nav current="story"`。
  - あらすじ（設計書§2を膨らませた3〜4段落）。
  - 場面写真3枚（`cg/cg-01..03.png` のプレースホルダ、3:2）。それぞれに切符風の通し番号と短いキャプションを付ける。
  - 末尾に ROUTE MAP への導線。
- [ ] **Step 2: 確認する**（1440px／390px のスクリーンショット）

### Task 6: ROUTE MAP

**Files:** Create: `project/Route.dc.html`（`is_interactive: true`）

**Interfaces:**
- 駅データは `renderVals()` 内の配列にする。各要素は `{ no, id, name, kana, heroine: 'kaho'|'chikage'|'haru'|'sumi'|null, scene, text }`。7件、駅は Global Constraints のとおり。
- 割り当て（Claude の判断）: 01 青葉町＝夏帆、03 水無月橋＝千景、05 ひまわり台＝ハル、06 雲井＝澄、07 夏見ヶ原＝全員。

- [ ] **Step 1: 書いて公開する**
  - 1440px: 横向きの路線図。7つの駅を `<button>` にし、駅名標風のラベルを付ける。始発と終着は二重丸。
  - 選んだ駅について、風景（`station/{no}-{id}.png` のプレースホルダ）、駅名（漢字・かな）、出来事の文、関わるヒロインのアイコンを表示する。
  - 選んでいる駅には朱の印を付け、列車のアイコンがその駅へ移動する。
  - 390px: 路線図を縦向きに組み替える。
- [ ] **Step 2: 確認する**
  - 1440px、390px で、駅を2つ選んだ状態のスクリーンショットを撮る。
  - Expected: 表示内容が切り替わり、横スクロールがない。

### Task 7: CHARACTER

**Files:** Create: `project/Character.dc.html`（`is_interactive: true`）

**Interfaces:**
- 状態: `{ heroine: 'kaho'|'chikage'|'haru'|'sumi', outfit: 'uniform'|'casual', face: 1..4, lineIndex: number, shown: number }`
- ヒロインデータは `{ id, name, kana, catch, grade, birthday, height, likes, description, lines: string[3] }`。プロフィールは設計書§2の立ち位置に沿って書く。

- [ ] **Step 1: 書いて公開する**
  - 上部にアイコン4つ（`<button role="tab">`、選択中は朱の枠）。
  - 左に立ち絵（`chara/{id}-{outfit}.png` のプレースホルダ 2:3）。
  - 右に名前、読み、キャッチ、プロフィール表（学年、誕生日、身長、好きなもの）、紹介文。
  - 衣装切り替えボタン（制服／私服）。表情サムネイル4つは `outfit === 'uniform'` のときだけ表示し、選んだ表情は立ち絵枠のキャプションに反映する。
  - 下部にメッセージウィンドウ。名前の札を付け、台詞を `setInterval` で1文字ずつ表示する。
  - 「次へ」ボタン：表示中なら全文を表示し、表示し終わっていれば次の台詞へ進む。
  - ヒロインを切り替えたら `lineIndex=0, shown=0` に戻す。`outfit` は保持する。
  - 動きを減らす設定では、`matchMedia` で判定して即座に全文表示する。
  - `componentWillUnmount` でタイマーを止める。
- [ ] **Step 2: 確認する**
  - 1440px と 390px で撮る。
  - 私服を選んだまま別のヒロインに切り替えた状態を撮る。
  - Expected: 私服のまま、表情サムネイルは非表示。台詞は最初から。

### Task 8: GALLERY

**Files:** Create: `project/Gallery.dc.html`（`is_interactive: true`）

- [ ] **Step 1: 書いて公開する**
  - 絞り込み（すべて／CG／キービジュアル／立ち絵）の `<button>`。
  - サムネイルのグリッド（`repeat(auto-fill, minmax(240px, 1fr))`）。CG 6枚、KV 1枚、立ち絵 8枚のプレースホルダ。
  - 選ぶと全画面のライトボックスで拡大する。閉じる、前へ、次へのボタンと、「3 / 15」のような切符風の番号を付ける。
- [ ] **Step 2: 確認する**
  - ライトボックスを開いた状態を 1440px と 390px で撮る。

### Task 9: SPECIAL

**Files:** Create: `project/Special.dc.html`

- [ ] **Step 1: 書いて公開する**
  - 壁紙ダウンロード枠（3サイズ表記、プレースホルダ）。
  - 製品情報（初回限定版、通常版、店舗特典4件。いずれも `[価格]` などのプレースホルダ）。
  - SPEC 表（タイトル、ジャンル「夏のローカル線恋愛アドベンチャー」、発売日、対応機種、原画、シナリオ、音楽、レーティング）。表は 390px で枠内スクロールにする。
- [ ] **Step 2: 確認する**（1440px／390px のスクリーンショット）

### Task 10: 通しの確認とユーザーレビュー

- [ ] **Step 1: 画面を順に巡る**
  - Entrance → TOP → 各ページを、ナビのリンクで順に開く。
  - Expected: すべてのリンクが正しい画面に移る。
- [ ] **Step 2: マークアップを確認する**
  - 作業フォルダで `grep -n "onClick" project/*.dc.html` を実行する。
  - Expected: onClick がすべて `<button` か `<a` の上にある。
- [ ] **Step 3: ユーザーに渡す**
  - キャンバスのリンクと各画面へのリンク（`#artboard-<名前>`）を渡す。
  - 判断した点を一覧にして伝える。
  - OKが出たら、フェーズ2（Next.js 実装）の計画を `superpowers:writing-plans` で書く。
