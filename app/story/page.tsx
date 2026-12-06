import type { Metadata } from "next";
import Link from "next/link";
import ArtFrame from "../art-frame";
import { nightLabel } from "../content/places";
import { scenes, synopsis } from "../content/site";
import SiteFrame, { Sparkle } from "../site-frame";
import StoryDome from "./story-dome";
import styles from "./story.module.scss";

export const metadata: Metadata = {
  title: "ものがたり",
  description: "夏祭りの七夜だけ開く森の道と、閉館したプラネタリウム「星見館」で出会う少女の物語。",
};

const domeStars = [
  [420, 260, 1.4], [520, 160, 1.1], [640, 110, 1.6], [780, 90, 1.2], [900, 150, 1.4], [1000, 240, 1],
  [700, 220, 1], [860, 300, 1.3], [560, 320, 1.2], [330, 350, 1], [1100, 340, 1.1], [760, 180, 1],
] as const;

export default function Story() {
  return (
    <SiteFrame current="/story/">
      <main>
        <section className={styles.hero}>
          <svg aria-hidden="true" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" className={styles.dome}>
            <path d="M120 420 A600 600 0 0 1 1320 420" fill="#101c3b" stroke="rgba(232,200,114,.3)" strokeWidth="1.5" />
            <g className={styles.sky} fill="#f2eee0">
              {domeStars.map(([cx, cy, r], index) => (
                <circle key={`${cx}-${cy}`} className={styles.twinkle} cx={cx} cy={cy} r={r} style={{ animationDelay: `${-index * 0.3}s` }} />
              ))}
              <g fill="#e8c872">
                <circle cx="600" cy="200" r="3" /><circle cx="660" cy="170" r="2.4" /><circle cx="720" cy="186" r="3.4" />
                <circle cx="770" cy="160" r="2.6" /><circle cx="820" cy="196" r="3" />
              </g>
              <path d="M600 200 L660 170 L720 186 L770 160 L820 196" fill="none" stroke="#e8c872" strokeWidth="1" opacity=".6" />
            </g>
            <g transform="translate(720 412)">
              <rect x="-5" y="-4" width="10" height="16" fill="#3a4466" />
              <ellipse cx="0" cy="-12" rx="20" ry="12" fill="#4a5578" stroke="#e8c872" strokeWidth="1" />
            </g>
          </svg>
          <StoryDome />
          <header className={styles.heroInner}>
            <p lang="en">STORY</p>
            <h1>ものがたり</h1>
          </header>
        </section>

        <section className={styles.synopsis} aria-labelledby="synopsis">
          <h2 id="synopsis">{synopsis.heading.map((line) => <span key={line}>{line}</span>)}</h2>
          <div className={styles.synopsisBody}>
            {synopsis.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            <p className={styles.promise}>{synopsis.promise}</p>
          </div>
        </section>

        <section className={styles.scenes} aria-labelledby="scenes">
          <div className={styles.scenesInner}>
            <h2 id="scenes">七夜の場面 <span lang="en">SCENES</span></h2>
            <ol className={styles.sceneList}>
              {scenes.map((scene) => (
                <li key={scene.title} className={styles.scene}>
                  <Sparkle className={styles.node} />
                  <ArtFrame src={scene.image} alt={scene.alt} ratio="3 / 2" label={scene.alt} sizes="(max-width: 900px) 100vw, 680px" className={styles.sceneArt} />
                  <div className={styles.sceneText}>
                    <p className={styles.sceneMeta}>
                      <span>{nightLabel(scene.night)}</span>
                      <span>{scene.place}</span>
                    </p>
                    <h3>{scene.title}</h3>
                    <p>{scene.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/starmap/" className={styles.toMap}>
              七つの場所を星図で見る
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </Link>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
