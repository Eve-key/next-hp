"use client";

import { useEffect, useState } from "react";
import { advance, isDone, tick, type Dialogue } from "./dialogue";
import styles from "./characters.module.scss";

const TICK_MS = 60;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * ギャルゲー風のメッセージウィンドウ。台詞を1文字ずつ表示する（音声の代わり）。
 * ヒロインごとに key を変えて作り直すので、前のヒロインのタイマーは残らない。
 */
export default function MessageWindow({ name, lines }: { name: string; lines: readonly string[] }) {
  // サーバー出力と一致させるため 0 文字から始め、動きを減らす設定なら直後に全文へ
  const [dialogue, setDialogue] = useState<Dialogue>({ line: 0, shown: 0 });
  const text = lines[dialogue.line];
  const done = isDone(dialogue, text.length);

  useEffect(() => {
    if (done) return;
    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => setDialogue((current) => ({ ...current, shown: lines[current.line].length })));
      return () => cancelAnimationFrame(id);
    }
    const id = window.setInterval(() => {
      setDialogue((current) => tick(current, lines[current.line].length));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [done, dialogue.line, lines]);

  return (
    <section className={styles.window} aria-label={`${name}の台詞`}>
      <span className={styles.nameTag}>{name}</span>
      <p className={styles.line}>
        <span aria-hidden="true">「</span>
        <span data-typed aria-hidden="true">{text.slice(0, dialogue.shown)}</span>
        <span aria-hidden="true" className={styles.rest}>{text.slice(dialogue.shown)}</span>
        <span aria-hidden="true">」</span>
        {done && <span aria-hidden="true" className={styles.caret}>✦</span>}
        <span className={styles.srOnly}>「{text}」</span>
      </p>
      <div className={styles.windowFoot}>
        <span>台詞 {dialogue.line + 1} / {lines.length}</span>
        <button type="button" onClick={() => setDialogue((current) => advance(current, text.length, lines.length))}>
          {done ? "次の台詞" : "全文を表示"}
        </button>
      </div>
    </section>
  );
}
