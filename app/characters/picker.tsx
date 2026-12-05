import Link from "next/link";
import ArtFrame from "../art-frame";
import { faceImage, heroines } from "../content/heroines";
import styles from "./characters.module.scss";

/** 上に並ぶヒロインのアイコン。いま見ている人に aria-current を付ける */
export default function HeroinePicker({ activeId }: { activeId?: string }) {
  return (
    <nav aria-label="ヒロインを選ぶ" className={styles.picker}>
      {heroines.map((heroine) => (
        <Link key={heroine.id} href={`/characters/${heroine.id}/`} aria-current={heroine.id === activeId ? "page" : undefined}>
          <ArtFrame src={faceImage(heroine.id, 1)} alt="" ratio="1 / 1" round sizes="68px" className={styles.pickerIcon} />
          <span>{heroine.short}</span>
        </Link>
      ))}
    </nav>
  );
}
