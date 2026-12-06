import Link from "next/link";
import type { CSSProperties } from "react";
import ArtFrame from "./art-frame";
import Entrance from "./entrance/entrance";
import { heroines, standImage } from "./content/heroines";
import { banners, catchCopy, intro, keyVisual, marquee, news, release } from "./content/site";
import SiteFrame from "./site-frame";
import TopSkyStage from "./top-sky-stage";
import styles from "./page.module.scss";

const stars = [
  [90, 80, 1.4], [210, 150, 1], [330, 60, 1.6], [470, 120, 1], [620, 40, 1.2], [760, 100, 1.5],
  [900, 50, 1], [1040, 130, 1.3], [1180, 70, 1], [1320, 160, 1.6], [1400, 40, 1.1], [150, 260, 1.2],
] as const;

const fireflies = [
  { left: "6%", top: "82%", delay: "0s", duration: "8s" },
  { left: "18%", top: "90%", delay: "-2.5s", duration: "10s" },
  { left: "47%", top: "86%", delay: "-5s", duration: "8s" },
  { left: "71%", top: "92%", delay: "-1.2s", duration: "11s" },
  { left: "90%", top: "80%", delay: "-6.5s", duration: "8s" },
];

const treeline = "M0 90 L0 50 L40 24 L70 52 L110 14 L150 46 L190 30 L230 58 L270 18 L320 50 L360 34 L410 60 L450 16 L500 48 L540 36 L590 62 L630 22 L680 52 L720 34 L770 60 L810 12 L860 48 L900 32 L950 58 L990 20 L1040 50 L1080 34 L1130 62 L1170 16 L1220 48 L1260 30 L1310 58 L1350 32 L1400 52 L1440 36 L1440 90 Z";

function Arrow() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function Lantern() {
  return (
    <svg aria-hidden="true" className={styles.lantern} width="44" height="100" viewBox="0 0 44 100">
      <line x1="22" y1="0" x2="22" y2="18" stroke="#a9b3c8" strokeWidth="1.2" />
      <rect x="14" y="18" width="16" height="6" rx="1" fill="#2a2a2a" />
      <ellipse className={styles.lanternGlow} cx="22" cy="48" rx="18" ry="24" fill="#e2754f" />
      <g stroke="#b5502f" strokeWidth="1" fill="none">
        <path d="M5 40 Q22 44 39 40" /><path d="M4 48 Q22 52 40 48" /><path d="M5 56 Q22 60 39 56" />
      </g>
      <rect x="14" y="72" width="16" height="6" rx="1" fill="#2a2a2a" />
      <line x1="22" y1="78" x2="22" y2="96" stroke="#e2754f" strokeWidth="1.6" />
    </svg>
  );
}

export default function Home() {
  return (
    <SiteFrame current="/">
      <Entrance />
      <main>
        <section className={styles.hero} aria-labelledby="title">
          <TopSkyStage className={styles.stage} />
          <svg aria-hidden="true" viewBox="0 0 1440 760" preserveAspectRatio="xMidYMid slice" className={styles.sky}>
            <g fill="#f2eee0">
              {stars.map(([cx, cy, r], index) => (
                <circle key={`${cx}-${cy}`} className={styles.twinkle} cx={cx} cy={cy} r={r} style={{ animationDelay: `${-index * 0.37}s` }} />
              ))}
            </g>
            <g className={styles.shoot}><line x1="1300" y1="60" x2="1380" y2="14" stroke="#f2eee0" strokeWidth="1.6" strokeLinecap="round" /></g>
          </svg>
          <div aria-hidden="true" className={styles.fireflies}>
            {fireflies.map((fly) => (
              <span key={fly.left} style={{ left: fly.left, top: fly.top, animationDelay: fly.delay, animationDuration: fly.duration } as CSSProperties} />
            ))}
          </div>

          <div className={styles.heroInner}>
            <div className={styles.titleBlock}>
              <h1 id="title" className={styles.title} tabIndex={-1}>
                <span>星降る</span>
                <span className={styles.titleAccent}>森の七夜</span>
              </h1>
              <div className={styles.catchBlock}>
                <p className={styles.catch}>{catchCopy.map((line) => <span key={line}>{line}</span>)}</p>
                <Lantern />
              </div>
            </div>
            <ArtFrame
              src={keyVisual.image}
              alt={keyVisual.alt}
              ratio="3 / 2"
              label="キービジュアル 1536×1024：森の丘と星見館のドーム、制服の4人"
              sizes="(max-width: 900px) 100vw, 860px"
              priority
              className={styles.keyVisual}
            />
          </div>

          <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className={styles.treeline}>
            <path d={treeline} />
          </svg>

          <div className={styles.release}>
            <div className={styles.releaseInner}>
              <p className={styles.releaseText}>
                <strong>{release.date}</strong>
                <span>{release.platform}</span>
              </p>
              <div className={styles.actions}>
                <Link href="/story/" className={styles.primary}>ものがたりを読む</Link>
                <Link href="/characters/" className={styles.ghost}>登場人物を見る</Link>
              </div>
            </div>
          </div>
        </section>

        <div aria-hidden="true" className={styles.marquee}>
          <div className={styles.marqueeTrack}>
            {[0, 1].flatMap((copy) => marquee.flatMap((text) => [
              <span key={`${copy}-${text}`}>{text}</span>,
              <span key={`${copy}-${text}-mark`}>✧</span>,
            ]))}
          </div>
        </div>

        <section className={styles.intro} aria-labelledby="intro">
          <h2 id="intro">{intro.heading.map((line) => <span key={line}>{line}</span>)}</h2>
          <div className={styles.introBody}>
            <p>{intro.body}</p>
            <Link href="/story/" className={styles.more}>ものがたりを読む <Arrow /></Link>
          </div>
        </section>

        <section className={styles.news} aria-labelledby="news">
          <div className={styles.newsHead}>
            <h2 id="news">お知らせ</h2>
            <span lang="en">NEWS</span>
          </div>
          <ul>
            {news.map((item) => (
              <li key={`${item.date}-${item.title}`}>
                <time>{item.date}</time>
                <span className={styles.tag} data-tone={item.tone}>{item.tag}</span>
                <Link href={item.href}>{item.title}</Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.cast} aria-labelledby="cast">
          <div className={styles.castHead}>
            <h2 id="cast">登場人物 <span lang="en">CHARACTER</span></h2>
            <Link href="/characters/" className={styles.more}>4人を詳しく見る</Link>
          </div>
          <ul className={styles.castList}>
            {heroines.map((heroine) => (
              <li key={heroine.id}>
                <Link href={`/characters/${heroine.id}/`} className={styles.castCard}>
                  <ArtFrame src={standImage(heroine.id, "uniform")} alt="" ratio="1 / 1" round top sizes="240px" />
                  <span className={styles.castStar}>{heroine.star}</span>
                  <span className={styles.castName}>{heroine.name}</span>
                  <span className={styles.castRole}>{heroine.role}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.banners} aria-label="バナー">
          <ul>
            {banners.map((banner) => (
              <li key={banner.title}>
                <Link href={banner.href} className={styles.banner}>
                  {banner.image
                    ? <ArtFrame src={banner.image} alt="" ratio="3 / 2" sizes="120px" top={banner.image.includes("/chara/")} className={styles.bannerArt} />
                    : <span className={styles.bannerPlay} aria-hidden="true"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M10 8.5l5 3.5-5 3.5z" /></svg></span>}
                  <span className={styles.bannerText}>
                    <strong>{banner.title}</strong>
                    <span>{banner.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </SiteFrame>
  );
}
