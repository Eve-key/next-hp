import type { Metadata } from "next";
import ArtFrame from "../art-frame";
import { products, shopBonuses, specRows, wallpaperSizes, wallpapers } from "../content/site";
import SiteFrame from "../site-frame";
import styles from "./special.module.scss";

export const metadata: Metadata = {
  title: "製品・特典",
  description: "壁紙のダウンロード、初回限定版と通常版、店舗特典、スペック。",
};

export default function Special() {
  return (
    <SiteFrame current="/special/">
      <main>
        <header className={styles.head}>
          <p lang="en">SPECIAL</p>
          <h1>製品・特典</h1>
        </header>

        <section className={styles.section} aria-labelledby="wallpapers">
          <h2 id="wallpapers">壁紙ダウンロード</h2>
          <ul className={styles.wallpapers}>
            {wallpapers.map((wallpaper) => (
              <li key={wallpaper.title} className={styles.card}>
                <ArtFrame src={wallpaper.image} alt="" ratio="3 / 2" sizes="(max-width: 760px) 100vw, 400px" />
                <h3>{wallpaper.title}</h3>
                <ul className={styles.sizes}>
                  {wallpaperSizes.map((size) => <li key={size}>{size}</li>)}
                </ul>
                <p className={styles.note}>配布ファイルは公開準備中です</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.products} aria-labelledby="products">
          <div className={styles.section}>
            <h2 id="products">製品情報</h2>
            <div className={styles.productGrid}>
              {products.map((product) => (
                <article key={product.edition} className={`${styles.product} ${product.featured ? styles.featured : ""}`}>
                  <ArtFrame src={product.image} alt="" ratio="3 / 4" sizes="160px" className={styles.package} />
                  <div className={styles.productText}>
                    <span className={styles.edition}>{product.edition}</span>
                    <p className={styles.price}>{product.price}<span> 税込</span></p>
                    <ul>{product.items.map((item) => <li key={item}>{item}</li>)}</ul>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="shops">
          <h2 id="shops">店舗特典</h2>
          <ul className={styles.shops}>
            {shopBonuses.map((bonus) => (
              <li key={bonus.shop} className={styles.card}>
                <ArtFrame src={bonus.image} alt="" ratio="1 / 1" sizes="(max-width: 760px) 50vw, 300px" />
                <p className={styles.shop}>{bonus.shop}</p>
                <h3>{bonus.item}</h3>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${styles.section} ${styles.specSection}`} aria-labelledby="spec">
          <h2 id="spec">スペック <span lang="en">SPEC</span></h2>
          <div className={styles.tableWrap}>
            <table>
              <tbody>
                {specRows.map(([key, value]) => (
                  <tr key={key}>
                    <th scope="row">{key}</th>
                    <td>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
