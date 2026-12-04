# 「星降る森の七夜」フェーズ1（画像指示書＋Claude Design）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ChatGPT 用の画像指示書を新コンセプトで書き直し、Claude Design のキャンバスの全アートボードを「星降る森の七夜」の回遊できるデザイン試作に置き換え、ユーザーのOKをもらう。

**Architecture:** 既存キャンバス https://claude.ai/artifact/CHaHB9EunnMXCkAQJ4WwgY の各アートボードを同じファイル名のまま書き直す（旧 `Route.dc.html` は STAR MAP として使う）。共通ヘッダー・フッターは部品アートボードを `<dc-import>` で使い回す。画像はまだ無いので、画像指示書と同じ縦横比・ファイル名を書いたプレースホルダで描く。

**Tech Stack:** Claude Design（Design 型アーティファクト、`.dc.html` 形式）、Google Fonts、`orca-cli` の内蔵ブラウザでのスクリーンショット確認。

**Spec:** `docs/superpowers/specs/2026-12-04-aoba-line-galge-site-design.md`（2026-12-05 改訂版）

**範囲外:** フェーズ2（Next.js 実装）。デザイン承認後に別の計画として書く。

## Global Constraints

- タイトル「星降る森の七夜」。村は「灯森（ひもり）村」、森の奥のプラネタリウムは「星見館（ほしみかん）」。夏祭りの七夜。
- ヒロイン（id／表示名／読み／由来）:
  - `shizuku` 六連 雫（むつら しずく）／六連星（昴）
  - `orika` 琴吹 織歌（ことぶき おりか）／ベガ
  - `noa` 天川 ノア（あまかわ のあ）／天の川・はくちょう座
  - `hikari` 鷲宮 光（わしみや ひかり）／アルタイル
- 七つの場所（夜／id／名前／主なヒロイン）:
  - 一 `torii` 村はずれの鳥居／織歌
  - 二 `hotaru` 蛍の沢／光
  - 三 `sando` 苔の参道／織歌
  - 四 `tsukimi` 月見の池／ノア
  - 五 `tsuribashi` 霧の吊り橋／全員
  - 六 `hokora` 古い祠／雫
  - 七 `hoshimikan` 星見館／全員
- 不思議な存在（森の神様・神隠し・言い伝え）は可。魔法・呪文は不可。音声・ボイスボタン・CV欄・年齢確認なし。
- 衣装は 浴衣（`yukata`）／私服（`casual`）。表情差分は浴衣のみ1人4枚（通常／笑顔／照れ／驚き）。私服に切り替えたら表情サムネイルを隠す。
- 色トークン（ダーク1テーマ。本文コントラスト 4.5:1 以上）:
  - `night #0d1630`（地＝ドームの濃紺）
  - `night-2 #16213f`（面）
  - `forest #1c3a30`（森）
  - `moon #f2eee0`（本文）
  - `mist #a9b3c8`（補助文字）
  - `star #e8c872`（星の金、主な差し色）
  - `firefly #c8e66a`（蛍、第二の差し色）
  - `lantern #e2754f`（提灯、装飾のみ）
- フォント（すべて `@fontsource` にあるもの）:
  - 見出し: `Shippori Mincho B1` 700/800
  - 本文: `Noto Sans JP` 400/500/700
  - 台詞・手書き: `Klee One` 600
- アンチゴール: 紫〜青のグラデーションの宇宙ヒーロー、左ボーダーのカード、絵文字アイコン、参考サイトの写し、最初は見えない状態で待たせるスクロール演出。アイコンは線のSVG。
- すべてのアートボードは PAGE（`expand: "fill"`、幅1440、流体レイアウト）。390px幅で横スクロールなし。タップ領域44px以上。
- 動きを減らす設定では全アニメーションを止め、情報が欠けないこと。
- 入口画面は TOP からだけ入る。必ずスキップできる。

## Review Focus

1. **390px幅**: ヒロインのアイコン列、星図、SPEC表、ナビで横スクロールが出ない。星図はスマホ幅で縦向きに組み替える。→ 各画面の確認で見る。
2. **動きを減らす設定**: 入口は演出なしで入場ボタンだけ。台詞は即座に全文表示。星・霧・蛍の演出は止まる。→ Task 3・7 で確認する。
3. **キーボード操作**: 入口のスキップ、ヒロイン・衣装・表情の切り替え、星図の場所選択、ライトボックスが、すべて `<button>` か `<a href>` で操作できる。→ Task 10 で `onClick` を grep する。
4. **暗い配色での読みやすさ**: 補助文字やプレースホルダの文字色が `night` 上で 4.5:1 以上。→ トークン以外の色を使わない。
5. **状態の組み合わせ**: 私服のままヒロインを切り替えても、私服のまま・表情サムネイルは隠れたまま。台詞はヒロインを切り替えたら最初から。→ Task 7 で確認する。

---

### Task 1: 画像指示書の書き直し

**Files:**
- Modify: `docs/superpowers/specs/2026-12-04-aoba-line-image-prompts.md`（全面書き直し）

**Interfaces:**
- Produces: ファイル名と縦横比（以降の全タスクのプレースホルダと、フェーズ2の配置がこれに従う）。
  | 種類 | ファイル名 | サイズ | 透過 | 枚数 |
  |---|---|---|---|---|
  | キービジュアル | `key-visual.png` | 1536×1024 | なし | 1 |
  | 立ち絵 | `chara/{id}-{yukata\|casual}.png` | 1024×1536 | あり | 8 |
  | 表情 | `chara/{id}-face-{1..4}.png` | 1024×1024 | あり | 16 |
  | 場所の風景 | `place/{1..7}-{placeId}.png` | 1536×1024 | なし | 7 |
  | イベントCG | `cg/cg-{01..06}.png` | 1536×1024 | なし | 6 |

- [ ] **Step 1**: 作り方のコツ、共通の画風指示（夜の森・星明かり・蛍の光）、キャラ固定設定文（髪型、髪色、目の色、体格、浴衣の色柄、私服）を書く。浴衣の柄は由来の星にちなむ（雫＝星の雫、織歌＝織姫の琴と糸、ノア＝白鳥と天の川、光＝鷲の羽と流れ星）。
- [ ] **Step 2**: 全38枚の指示文を `####` 見出しで書く。
- [ ] **Step 3**: Run `grep -c "^#### " docs/superpowers/specs/2026-12-04-aoba-line-image-prompts.md` → Expected: `38`。旧コンセプトの語が残っていないことを `grep -c -E "青葉|駅|夏帆|千景|ハル|澄" …` → Expected: `0`。
- [ ] **Step 4**: Commit `Rewrite image prompts for the starry forest concept`

### Task 2: キャンバスの index と共通部品

**Files（キャンバス内。作業フォルダは scratchpad の `aoba/`）:** Modify `project/canvas.json`（タイトル「星降る森の七夜 公式サイト」、アートボードのタイトルを更新。ファイル名と配置は維持）、`project/Nav.dc.html`、`project/Footer.dc.html`

**Interfaces:**
- Produces:
  - `<dc-import name="Nav" current="top|story|starmap|character|gallery|special">`
    - リンク先: `Main.dc.html` / `Story.dc.html` / `Route.dc.html` / `Character.dc.html` / `Gallery.dc.html` / `Special.dc.html`
    - 現在のページには星の金で印を付ける。
  - `<dc-import name="Footer">`
  - プレースホルダの書き方（全画面共通）: 固定の `aspect-ratio`、`night-2` の地に星の金の破線枠、Task 1 のファイル名と内容の説明を表示する。

- [ ] **Step 1**: canvas.json を読み直してから更新する。Nav・Footer を書いて、1ファイルずつ公開する。

### Task 3: ENTRANCE

**Files:** Modify `project/Entrance.dc.html`

- [ ] **Step 1**: 書いて公開する。
  - 暗いドームの中に、星を一つずつ灯す（state で段階を管理し、CSS のトランジション／アニメーションで再生）。
  - 「星を灯す」ボタンを押すと、星座の線がつながり、タイトル「星降る森の七夜」が浮かぶ。
  - その後「森へ入る」（`<a href="Main.dc.html">`）が現れる。
  - 「スキップしてTOPへ」は常に表示する。
  - 下端に森のシルエットを置く。

### Task 4: TOP

**Files:** Modify `project/Main.dc.html`

- [ ] **Step 1**: 書いて公開する。
  - 構成: Nav → キービジュアル（`key-visual.png`、3:2）にタイトルとキャッチコピー → 発売日の帯 → 流れる帯（「灯森村 夏祭り 七夜」）→ 導入文 → NEWS → 登場人物4人 → バナー4つ → Footer。
  - 演出: 星のまたたき、流れ星、蛍、提灯の揺れ。

### Task 5: STORY

**Files:** Modify `project/Story.dc.html`

- [ ] **Step 1**: 書いて公開する。
  - 見出しの下に、星見館のドームと投影機の装飾。
  - あらすじは3〜4段落。
  - 場面3つを夜の順に並べる（一夜目・cg-01／四夜目・cg-02／六夜目・cg-03）。星座の線でつなぐ。
  - 末尾に STAR MAP への導線。

### Task 6: STAR MAP

**Files:** Modify `project/Route.dc.html`（ファイル名は維持、見出しは「星図 STAR MAP」）

- [ ] **Step 1**: 書いて公開する。
  - 七つの場所を、星座のように配置した `<button>` にし、線で結ぶ。
    - PC: 横長の星図に、手前から奥へ蛇行する配置。
    - スマホ: 縦長の配置。
  - 選んだ星は光って大きくなる。
  - 下に、場所の風景（`place/{n}-{id}.png` のプレースホルダ）、「第N夜」、場所の名前、出来事、主に関わるヒロインを表示する。

### Task 7: CHARACTER

**Files:** Modify `project/Character.dc.html`

- [ ] **Step 1**: 書いて公開する。
  - 旧版の状態設計（heroine / outfit / face / line / shown と、componentDidUpdate での台詞の再開）を引き継ぐ。
  - 衣装は 浴衣／私服。
  - 由来の星の表示を加える。
  - メッセージウィンドウは夜色の地、名前の札は星の金、台詞は Klee One。

### Task 8: GALLERY

**Files:** Modify `project/Gallery.dc.html`

- [ ] **Step 1**: 書いて公開する。
  - 中身を新しいファイル名とタイトルに差し替え、夜の配色にする。
  - ライトボックスの番号は「第N夜」ではなく「No. n / 15」のままにする。

### Task 9: SPECIAL

**Files:** Modify `project/Special.dc.html`

- [ ] **Step 1**: 書いて公開する。
  - 中身を新作品にし、夜の配色にする。
  - 初回限定版の同梱物例は「星見館 星座早見盤」など。
  - SPEC のジャンルは「夏の夜の森と星の恋愛アドベンチャー」。

### Task 10: 通しの確認とユーザーレビュー

- [ ] **Step 1**: `grep -n "onClick" project/*.dc.html | grep -v "<button" | grep -v "<a "` → Expected: 出力なし。
- [ ] **Step 2**: 旧コンセプトの語の残りを確認する。`grep -l -E "青葉|駅|夏帆|千景|ハル|澄|切符" project/*.dc.html` → Expected: 出力なし。
- [ ] **Step 3**: `orca-cli` の内蔵ブラウザで主要画面のスクリーンショットを撮り、見た目の崩れを直す。
- [ ] **Step 4**: ユーザーにキャンバスのリンクを渡し、判断した点を一覧にして伝える。
