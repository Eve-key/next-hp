import type { Metadata } from "next";
import Link from "next/link";
import ArtFrame from "../art-frame";
import AmbientBackdrop from "./ambient-backdrop";
import { heroines, standImage } from "../content/heroines";
import SiteFrame from "../site-frame";
import styles from "./characters.module.scss";

export const metadata: Metadata = {
  title: "登場人物",
  description: "六連 雫、琴吹 織歌、天川 ノア、鷲宮 ミア。夏の星にちなむ4人のヒロイン。",
};

export default function Characters() {
  return (
    <SiteFrame current="/characters/">
      <main className={styles.page}>
        <AmbientBackdrop density="low" className={styles.rosterAmbient} />
        <header className={styles.indexHead}>
          <p lang="en">CHARACTER</p>
          <h1>登場人物</h1>
          <p className={styles.intro}>夏の星にちなむ4人。名前を選ぶと、制服と私服の立ち絵、プロフィール、台詞が見られます。</p>
        </header>
        <ul className={styles.roster}>
          {heroines.map((heroine) => (
            <li key={heroine.id}>
              <Link href={`/characters/${heroine.id}/`} className={styles.rosterCard}>
                <ArtFrame src={standImage(heroine.id, "uniform")} alt="" ratio="2 / 3" sizes="(max-width: 760px) 50vw, 300px" />
                <span className={styles.rosterStar}>{heroine.star}</span>
                <span className={styles.rosterName}>{heroine.name}</span>
                <span className={styles.rosterRole}>{heroine.role}</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </SiteFrame>
  );
}
