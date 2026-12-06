import type { Metadata } from "next";
import ArtFrame from "../art-frame";
import { heroines, standImage } from "../content/heroines";
import { places } from "../content/places";
import SiteFrame from "../site-frame";
import StarMap from "./star-map";
import styles from "./starmap.module.scss";

export const metadata: Metadata = {
  title: "星図",
  description: "鳥居から星見館まで、夏祭りの七夜に訪れる森の七つの場所。",
};

export default function StarMapPage() {
  const arts = places.map((place) => (
    <ArtFrame key={place.id} src={place.image} alt={place.scene} ratio="3 / 2" label={place.scene} sizes="(max-width: 900px) 100vw, 720px" />
  ));

  const avatars = Object.fromEntries(heroines.map((heroine) => [
    heroine.id,
    <ArtFrame key={heroine.id} src={standImage(heroine.id, "uniform")} alt="" ratio="1 / 1" round top sizes="52px" />,
  ]));

  return (
    <SiteFrame current="/starmap/">
      <main>
        <header className={styles.head}>
          <div className={styles.title}>
            <p lang="en">STAR MAP</p>
            <h1>星図</h1>
          </div>
          <p className={styles.lead}>鳥居から星見館まで、一夜ごとに森の奥へ。七つの場所を星座のように結びました。星を選ぶと、その夜の場所と出来事が見られます。</p>
        </header>
        <StarMap arts={arts} avatars={avatars} />
      </main>
    </SiteFrame>
  );
}
