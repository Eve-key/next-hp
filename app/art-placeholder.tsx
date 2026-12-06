import type { CSSProperties } from "react";
import styles from "./art-frame.module.scss";

/**
 * イラストがまだ無いときの差し替え枠（ファイル名と内容）。
 * ファイルの有無を調べないので、クライアントコンポーネントからも使える。
 */
export default function ArtPlaceholder({
  src,
  alt,
  label,
  className,
  style,
}: {
  src: `/${string}`;
  alt: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <figure
      className={`${styles.frame} ${styles.placeholder} ${className ?? ""}`}
      style={style}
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
