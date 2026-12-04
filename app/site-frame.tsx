import Link from "next/link";
import type { ReactNode } from "react";
import { places } from "./content/places";
import { fictionNotice, siteTitle, siteTitleEn, type Href } from "./content/site";
import styles from "./frame.module.scss";

const links = [
  { href: "/", ja: "トップ", en: "TOP" },
  { href: "/story/", ja: "ものがたり", en: "STORY" },
  { href: "/starmap/", ja: "星図", en: "STAR MAP" },
  { href: "/characters/", ja: "登場人物", en: "CHARACTER" },
  { href: "/gallery/", ja: "ギャラリー", en: "GALLERY" },
  { href: "/special/", ja: "製品・特典", en: "SPECIAL" },
] as const satisfies readonly { href: Href; ja: string; en: string }[];

function StarMark() {
  return (
    <svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34" className={styles.mark}>
      <circle cx="17" cy="17" r="16" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <g fill="currentColor">
        <circle cx="11" cy="12" r="1.8" /><circle cx="17" cy="9" r="1.4" /><circle cx="22" cy="13" r="2" />
        <circle cx="14" cy="18" r="1.3" /><circle cx="20" cy="20" r="1.6" /><circle cx="16" cy="25" r="1.2" />
      </g>
      <path d="M11 12 L17 9 L22 13 L20 20 L16 25 M22 13 L14 18" fill="none" stroke="currentColor" strokeWidth=".6" opacity=".7" />
    </svg>
  );
}

export function Sparkle({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 10 10" className={className}>
      <path d="M5 0 L6.2 3.8 L10 5 L6.2 6.2 L5 10 L3.8 6.2 L0 5 L3.8 3.8 Z" fill="currentColor" />
    </svg>
  );
}

export default function SiteFrame({ children, current }: { children: ReactNode; current?: Href }) {
  return (
    <>
      <header className={styles.header} id="top">
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand}>
            <StarMark />
            <span className={styles.brandText}>
              <span className={styles.brandName}>{siteTitle}</span>
              <span className={styles.brandEn} lang="en">{siteTitleEn}</span>
            </span>
          </Link>
          <nav aria-label="サイト内メニュー" className={styles.nav}>
            <ul>
              {links.map(({ href, ja, en }) => (
                <li key={href}>
                  <Link href={href} aria-current={current === href ? "page" : undefined}>
                    {current === href && <Sparkle className={styles.current} />}
                    <span className={styles.ja}>{ja}</span>
                    <span className={styles.en} lang="en" aria-hidden="true">{en}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      {children}
      <footer className={styles.footer}>
        <svg aria-hidden="true" viewBox="0 0 1440 60" preserveAspectRatio="none" className={styles.treeline}>
          <path d="M0 60 L0 34 L40 22 L70 34 L110 10 L150 30 L190 18 L230 36 L270 14 L320 32 L360 20 L410 38 L450 12 L500 30 L540 24 L590 40 L630 16 L680 34 L720 22 L770 38 L810 8 L860 30 L900 20 L950 36 L990 14 L1040 32 L1080 22 L1130 40 L1170 12 L1220 30 L1260 18 L1310 36 L1350 20 L1400 34 L1440 24 L1440 60 Z" />
        </svg>
        <div className={styles.footerInner}>
          <div className={styles.footerTop}>
            <div className={styles.footerBrand}>
              <span className={styles.footerName}>{siteTitle}</span>
              <span className={styles.footerPlaces}>{places.map((place) => place.name.replace("村はずれの", "")).join(" ・ ")}</span>
            </div>
            <div className={styles.banners}>
              <span>リンクバナー</span>
              <div>
                <span className={styles.banner200}>banner-200x40.png</span>
                <span className={styles.banner88}>88x31</span>
              </div>
            </div>
          </div>
          <div className={styles.footerBottom}>
            <span>{fictionNotice}</span>
            <a href="#top">ページトップへ <span aria-hidden="true">↑</span></a>
            <span>© [サークル名]</span>
          </div>
        </div>
      </footer>
    </>
  );
}
