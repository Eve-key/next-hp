import Link from "next/link";
import SiteFrame from "./site-frame";
import styles from "./not-found.module.scss";

export default function NotFound() {
  return (
    <SiteFrame>
      <main className={styles.page}>
        <p lang="en">404 NOT FOUND</p>
        <h1>この先は森の外です</h1>
        <p className={styles.lead}>提灯の灯りが届かない場所に迷い込んだようです。鳥居まで戻って、もう一度森をたずねてください。</p>
        <div className={styles.actions}>
          <Link className={styles.primary} href="/">トップへ戻る</Link>
          <Link className={styles.ghost} href="/starmap/">星図を見る</Link>
        </div>
      </main>
    </SiteFrame>
  );
}
