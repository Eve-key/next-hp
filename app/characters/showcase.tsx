import Link from "next/link";
import ArtFrame from "../art-frame";
import { faceImage, faceLabels, heroineNeighbors, standImage, type Heroine } from "../content/heroines";
import MessageWindow from "./message-window";
import OutfitSwitcher from "./outfit-switcher";
import HeroinePicker from "./picker";
import styles from "./characters.module.scss";

export default function HeroineShowcase({ heroine }: { heroine: Heroine }) {
  const neighbors = heroineNeighbors(heroine.id);
  const standSizes = "(max-width: 900px) 100vw, 520px";
  const stands = {
    yukata: <ArtFrame src={standImage(heroine.id, "yukata")} alt={`浴衣姿の${heroine.name}`} ratio="2 / 3" label="立ち絵（浴衣）1024×1536" sizes={standSizes} priority />,
    casual: <ArtFrame src={standImage(heroine.id, "casual")} alt={`私服姿の${heroine.name}`} ratio="2 / 3" label="立ち絵（私服）1024×1536" sizes={standSizes} />,
  };
  const faces = faceLabels.map((label, index) => (
    <ArtFrame key={label} src={faceImage(heroine.id, (index + 1) as 1 | 2 | 3 | 4)} alt="" ratio="1 / 1" sizes="96px" />
  ));

  return (
    <div className={styles.page}>
      <div className={styles.head}>
        <div className={styles.title}>
          <p lang="en">CHARACTER</p>
          <p className={styles.titleJa}>登場人物</p>
        </div>
        <HeroinePicker activeId={heroine.id} />
      </div>

      <OutfitSwitcher stands={stands} faces={faces} badge={heroine.star}>
        <div className={styles.nameBlock}>
          <p className={styles.catch}>{heroine.catch}</p>
          <h1>{heroine.name}</h1>
          <p className={styles.kana}>{heroine.kana}</p>
        </div>
        <dl className={styles.facts}>
          <div><dt>学年</dt><dd>{heroine.grade}</dd></div>
          <div><dt>誕生日</dt><dd>{heroine.birthday}</dd></div>
          <div><dt>身長</dt><dd>{heroine.height}</dd></div>
          <div><dt>好きなもの</dt><dd>{heroine.likes}</dd></div>
        </dl>
        <p className={styles.description}>{heroine.description}</p>
      </OutfitSwitcher>

      <MessageWindow key={heroine.id} name={heroine.short} lines={heroine.lines} />

      {neighbors && (
        <nav className={styles.neighbors} aria-label="前後のヒロイン">
          <Link href={`/characters/${neighbors.previous.id}/`}>
            <span aria-hidden="true">←</span>
            <small>前のヒロイン</small>
            <strong>{neighbors.previous.name}</strong>
          </Link>
          <Link href="/characters/" className={styles.toIndex}>登場人物一覧</Link>
          <Link href={`/characters/${neighbors.next.id}/`} className={styles.next}>
            <small>次のヒロイン</small>
            <strong>{neighbors.next.name}</strong>
            <span aria-hidden="true">→</span>
          </Link>
        </nav>
      )}
    </div>
  );
}
