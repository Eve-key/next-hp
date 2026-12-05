import type { Metadata } from "next";
import { artExists } from "../art-exists";
import { artwork } from "../content/site";
import AmbientBackdrop from "../characters/ambient-backdrop";
import SiteFrame from "../site-frame";
import Gallery, { type GalleryItem } from "./gallery";
import styles from "./gallery.module.scss";

export const metadata: Metadata = {
  title: "ギャラリー",
  description: "イベントCG、キービジュアル、4人の制服と私服の立ち絵。",
};

export default function GalleryPage() {
  const items: readonly GalleryItem[] = artwork.map((piece) => ({ ...piece, available: artExists(piece.image) }));

  return (
    <SiteFrame current="/gallery/">
      <main className={styles.page}>
        <header className={styles.title}>
          <AmbientBackdrop density="low" className={styles.titleAmbient} />
          <p lang="en">GALLERY</p>
          <h1>ギャラリー</h1>
          <p className={styles.intro}>イベントCG、キービジュアル、4人の立ち絵。選ぶと拡大し、← → キーで前後にめくれます。</p>
        </header>
        <Gallery artwork={items} />
      </main>
    </SiteFrame>
  );
}
