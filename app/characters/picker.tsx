import Link from "next/link";
import ArtFrame from "../art-frame";
import { heroines, standImage } from "../content/heroines";
import styles from "./characters.module.scss";

/** 上に並ぶヒロインのアイコン。いま見ている人に aria-current を付ける */
export default function HeroinePicker({ activeId }: { activeId?: string }) {
  return (
    <nav aria-label="ヒロインを選ぶ" className={styles.picker}>
      {heroines.map((heroine) => (
        <Link key={heroine.id} href={`/characters/${heroine.id}/`} aria-current={heroine.id === activeId ? "page" : undefined}>
          <ArtFrame src={standImage(heroine.id, "uniform")} alt="" ratio="1 / 1" round top sizes="68px" className={styles.pickerIcon} />
          <span>{heroine.short}</span>
        </Link>
      ))}
    </nav>
  );
}
