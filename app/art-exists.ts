import { existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const publicDir = resolve(process.cwd(), "public");

/**
 * public/ 配下に画像が置かれているかをビルド時に調べる。
 * イラストは後から差し替えるので、無いあいだは差し替え枠を描くために使う。
 */
export function artExists(src: `/${string}`): boolean {
  const target = resolve(join(publicDir, src));
  const rel = relative(publicDir, target);
  if (rel.startsWith("..") || rel === "") return false;
  return existsSync(target);
}
