import { heroines, outfitLabels, standImage, type Outfit } from "./heroines.ts";

export const siteTitle = "星降る森の七夜";
export const siteTitleEn = "SEVEN NIGHTS IN THE STARLIT FOREST";
export const siteDescription =
  "山奥の灯森村、夜の森の奥に眠るプラネタリウム「星見館」。夏祭りの七夜をめぐる、星と森の恋愛アドベンチャー（架空の作品の公式サイト風ページ）。";
export const catchCopy = ["七つの夜が明けるまでに、", "きみとの約束を思い出す。"] as const;
export const fictionNotice = "この作品はフィクションです。登場する村・森・人物は架空のものです。";

export const intro = {
  heading: ["夜の森の奥で、", "閉じたはずのドームに", "星が灯る。"],
  body: "山奥の灯森村。夏祭りの七日間の夜だけ、森の奥へ続く鳥居の道が開くという。その先には、何十年も前に閉館したプラネタリウム「星見館」が眠っている。一夜目、ぼくはそのドームの下で、星の光をまとった少女に出会った。",
} as const;

export const release = {
  date: "[発売日] 発売予定",
  platform: "[対応機種] ／ 夏の夜の森と星の恋愛アドベンチャー",
} as const;

export const marquee = ["灯森村 夏祭り 七夜", "今宵、星見館の灯がともる", "夜の森に、入ってはいけない"] as const;

export type Href = "/" | "/story/" | "/starmap/" | "/characters/" | "/gallery/" | "/special/";

export const news = [
  { date: "12.05", tag: "サイト", tone: "star", title: "公式サイトを公開しました。", href: "/" },
  { date: "12.05", tag: "星図", tone: "firefly", title: "森の七つの場所を紹介する「星図」ページを公開しました。", href: "/starmap/" },
  { date: "[MM.DD]", tag: "特典", tone: "lantern", title: "店舗特典の絵柄を公開しました。", href: "/special/" },
  { date: "[MM.DD]", tag: "体験版", tone: "mist", title: "体験版の配信日が決まりました。", href: "/special/" },
] as const satisfies readonly { date: string; tag: string; tone: "star" | "firefly" | "lantern" | "mist"; title: string; href: Href }[];

export const banners = [
  { title: "体験版", text: "一夜目から三夜目まで遊べます", image: "/art/cg/cg-01.png", href: "/special/" },
  { title: "店舗特典", text: "描き下ろしの絵柄を公開中", image: "/art/cg/cg-05.png", href: "/special/" },
  { title: "壁紙ダウンロード", text: "森の七つの場所をPCとスマホ用に", image: "/art/place/7-hoshimikan.png", href: "/special/" },
  { title: "OPムービー", text: "[公開日] 公開予定", image: null, href: "/gallery/" },
] as const satisfies readonly { title: string; text: string; image: `/art/${string}` | null; href: Href }[];

export const synopsis = {
  heading: ["祭りの七夜だけ、", "森の奥の道が開く。"],
  body: [
    "夏休み、ぼくは山奥の灯森村にある祖母の家へ、一人で泊まりに来た。村の裏には「夜に入ってはいけない」と言われる森がある。夏祭りの七日間の夜だけ、その奥へ続く鳥居の道が開き、迷い込んだ者は帰ってこない――そんな古い言い伝えとともに。",
    "祭りの一夜目。提灯の灯りを追って鳥居をくぐったぼくは、森の最奥で、何十年も前に閉館したプラネタリウム「星見館」を見つける。誰もいないはずのドームには、満天の星が投影されていた。",
    "星空の下にいたのは、白銀の髪の少女、雫。覚えているのは自分の名前だけだという彼女は、ぼくを見て、なつかしそうに微笑んだ。",
  ],
  promise: "――七夜目の祭りが終わるまでに、約束を思い出して。",
} as const;

export const scenes = [
  { night: 1, place: "星見館", title: "ドームの下の少女", image: "/art/cg/cg-01.png", alt: "投影された星空の下で振り返る雫",
    text: "閉館したはずのドームに、満天の星が映っていた。古い投影機の前で振り返った少女は、ぼくの名前を知っていた。「やっと来てくれた。……でも、どうしてだったか思い出せないの」" },
  { night: 4, place: "月見の池", title: "足りない星", image: "/art/cg/cg-02.png", alt: "月見の池のほとりで星を指すノア",
    text: "天文部のノアは、星見館の閉館した年の星図を持っていた。「この夏の空と、何十年も前の空。並べると、ひとつだけ星が足りないの」" },
  { night: 6, place: "古い祠", title: "手のひらの星", image: "/art/cg/cg-03.png", alt: "祠の前で星の光をすくう雫",
    text: "杉の根元の祠の前で、雫は小さな光を両手ですくった。「あと一夜で、わたしはここにいられなくなる。その前に、あなたと見たい星があるの」" },
] as const;

export type Artwork = {
  image: `/art/${string}`;
  title: string;
  alt: string;
  kind: "cg" | "key" | "portrait";
};

const cgs: readonly Artwork[] = [
  ...scenes.map(({ image, title, alt }) => ({ image, title, alt, kind: "cg" as const })),
  { image: "/art/cg/cg-04.png", title: "光の川", alt: "蛍の沢で蛍を両手で包む光", kind: "cg" },
  { image: "/art/cg/cg-05.png", title: "提灯の灯りを追って", alt: "鳥居の下で提灯を手に手招きする織歌", kind: "cg" },
  { image: "/art/cg/cg-06.png", title: "霧の上の天の川", alt: "霧の吊り橋で流れ星を見上げる4人", kind: "cg" },
];

export const keyVisual: Artwork = {
  image: "/art/key-visual.png", title: "キービジュアル", alt: "森の丘と星見館のドーム、浴衣姿の4人", kind: "key",
};

const outfits: readonly Outfit[] = ["yukata", "casual"];

export const artwork: readonly Artwork[] = [
  ...cgs,
  keyVisual,
  ...heroines.flatMap((heroine) => outfits.map((outfit) => ({
    image: standImage(heroine.id, outfit),
    title: `${heroine.short}（${outfitLabels[outfit]}）`,
    alt: `${outfitLabels[outfit]}姿の${heroine.name}の立ち絵`,
    kind: "portrait" as const,
  }))),
];

export const wallpapers = [
  { title: "キービジュアル", image: "/art/key-visual.png" },
  { title: "月見の池", image: "/art/place/4-tsukimi.png" },
  { title: "星見館のドーム", image: "/art/place/7-hoshimikan.png" },
] as const;
export const wallpaperSizes = ["PC 1920×1080", "PC 2560×1440", "スマホ 1170×2532"] as const;

export const products = [
  { edition: "初回限定版", price: "[限定版の価格]", image: "/art/package-limited.png", featured: true,
    items: ["本編ディスク", "星見館 星座早見盤（灯森村の夏の空）", "サウンドトラック", "[その他の同梱物]"] },
  { edition: "通常版", price: "[通常版の価格]", image: "/art/package-regular.png", featured: false,
    items: ["本編ディスク", "[ダウンロード版の有無]"] },
] as const;

export const shopBonuses = [
  { shop: "[店舗名 A]", item: "B2タペストリー（雫）", image: "/art/shop-a.png" },
  { shop: "[店舗名 B]", item: "アクリルスタンド（織歌）", image: "/art/shop-b.png" },
  { shop: "[店舗名 C]", item: "星座ポストカード（ノア）", image: "/art/shop-c.png" },
  { shop: "[店舗名 D]", item: "描き下ろし色紙（光）", image: "/art/shop-d.png" },
] as const;

export const specRows = [
  ["タイトル", siteTitle],
  ["ジャンル", "夏の夜の森と星の恋愛アドベンチャー"],
  ["発売日", "[発売日]"],
  ["対応機種", "[対応機種・動作環境]"],
  ["原画", "[原画担当]"],
  ["シナリオ", "[シナリオ担当]"],
  ["音楽", "[音楽担当]"],
  ["レーティング", "全年齢"],
] as const;
