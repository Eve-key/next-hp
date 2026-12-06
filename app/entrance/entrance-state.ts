/** 入口の演出を、同じセッション内で2回目以降は出さないための記録 */
export const ENTRANCE_KEY = "entrance-seen";

/** プライベートモードなどで storage が使えないときは「まだ見ていない」とみなす */
export function hasSeenEntrance(storage: Pick<Storage, "getItem"> | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ENTRANCE_KEY) === "1";
  } catch {
    return false;
  }
}

/** 書き込めなくても入口は閉じられるよう、例外は外へ出さない */
export function markEntranceSeen(storage: Pick<Storage, "setItem"> | null): void {
  if (!storage) return;
  try {
    storage.setItem(ENTRANCE_KEY, "1");
  } catch {
    // 保存できなくても、このページでは閉じたままにする
  }
}

export function sessionStore(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
