# 星降る森の七夜

架空のギャルゲー（恋愛アドベンチャー）「星降る森の七夜」の公式サイト風ページです。趣味の制作で、実在の作品ではありません。山奥の灯森村と、夜の森の奥に眠るプラネタリウム「星見館」を舞台に、入口の演出、ものがたり、森の七つの場所を結んだ星図、4人のヒロイン（制服・私服の切り替えと1文字ずつ出る台詞）、ギャラリー、製品・特典を紹介します。

## イラストの差し替え

イラストは `public/art/` に置きます。ファイル名と縦横比、ChatGPT に渡す指示文は `docs/superpowers/specs/2026-12-04-aoba-line-image-prompts.md` にまとめています。画像がまだ無い場所には、ビルド時にファイル名入りの差し替え枠が出ます。画像を置いて再ビルドすれば、そのまま表示に切り替わります。

デザインの元データ（Claude Design のアートボード）は `docs/superpowers/design/` にあります。

## ローカルで開く

Node.js 24.15.0 を使います。

```sh
npm ci
npm run dev
```

開発サーバーは `http://localhost:3000` で開きます。静的エクスポートを確認するときは `npm run build` の後に `npm start` を実行してください。

## テスト

```sh
npx playwright install chromium --only-shell
npm run lint
npm run test:unit
npm run build
npm run test:e2e
npm run test:vrt
```

- UNIT は作品データ（ヒロイン・七つの場所・画像パス）、画像の有無の判定、入口の記録、台詞の進み方を確認します。
- E2E は静的ビルドを使用し、入口の演出（1回だけ・スキップ・動きを減らす設定）、星図のキーボード操作とスマホ幅、4人の直リンクと衣装の切り替え・台詞、404、ギャラリーの絞り込みとお気に入りを確認します。
- VRT は同じビルドの主要7画面をデスクトップ・モバイルの2幅で比較します。基準画像は `tests/browser/snapshots/` にあります。意図したデザイン変更がある場合は Windows 上で `npm run test:vrt:update` を実行し、画像差分をレビューしてください。CI と同じ Windows・Chromium で撮影し、同梱の Noto Sans JP・Shippori Mincho B1・Klee One でフォント差を抑えています。

## CI/CD

Pull Request と `main` への push で GitHub Actions が lint、UNIT、静的ビルド、E2E、VRT を実行します。CI は本番と同じ `/next-hp` 配下で検証します。失敗時は Actions の `playwright-report` にブラウザーのトレースと画像差分が保存されます。

GitHub Pages の公開元は **Settings → Pages → Build and deployment → GitHub Actions** です。`main` の検証成功後に、そのジョブで検証した `out/` を Pages に配信します。サブパスをローカルで再現する場合は `NEXT_PUBLIC_BASE_PATH=/next-hp` を設定した同じシェルからビルド、プレビュー、ブラウザーテストを実行してください。
