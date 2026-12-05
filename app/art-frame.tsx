import Image from "next/image";
import { artExists } from "./art-exists";
import { assetPath } from "./asset-path";
import styles from "./art-frame.module.scss";

export type ArtRatio = "3 / 2" | "2 / 3" | "1 / 1" | "3 / 4";

/**
 * イラストの枠。public/ に画像があれば表示し、まだ無ければ
 * 画像指示書のファイル名と内容を書いた差し替え枠を描く。
 */
export default function ArtFrame({
  src,
  alt,
  ratio,
  label,
  sizes = "100vw",
  priority = false,
  round = false,
  className,
}: {
  src: `/${string}`;
  alt: string;
  ratio: ArtRatio;
  label?: string;
  sizes?: string;
  priority?: boolean;
  round?: boolean;
  className?: string;
}) {
  const shape = `${styles.frame} ${round ? styles.round : ""} ${className ?? ""}`;
  if (artExists(src)) {
    return (
      <figure className={shape} style={{ aspectRatio: ratio }}>
        <Image src={assetPath(src)} alt={alt} fill sizes={sizes} fetchPriority={priority ? "high" : undefined} />
      </figure>
    );
  }
  return (
    <figure
      className={`${shape} ${styles.placeholder}`}
      style={{ aspectRatio: ratio }}
      data-placeholder
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
    >
      <figcaption>
        <span className={styles.file}>{src.replace(/^\/art\//, "")}</span>
        {label && <span className={styles.label}>{label}</span>}
      </figcaption>
    </figure>
  );
}
