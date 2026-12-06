/** メッセージウィンドウの状態：何番目の台詞を、何文字まで見せているか */
export type Dialogue = { line: number; shown: number };

/** 1文字だけ進める（行の長さで止まる） */
export function tick(dialogue: Dialogue, length: number): Dialogue {
  return { line: dialogue.line, shown: Math.min(dialogue.shown + 1, length) };
}

/** 表示途中なら全文を見せ、表示し終わっていれば次の台詞へ（最後の次は最初に戻る） */
export function advance(dialogue: Dialogue, length: number, count: number): Dialogue {
  if (dialogue.shown < length) return { line: dialogue.line, shown: length };
  return { line: (dialogue.line + 1) % count, shown: 0 };
}

export function isDone(dialogue: Dialogue, length: number): boolean {
  return dialogue.shown >= length;
}
