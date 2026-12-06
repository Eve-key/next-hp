import type { HeroineId } from "./heroines.ts";

const numerals = ["一", "二", "三", "四", "五", "六", "七"] as const;

/** 1 → 「一夜目」 */
export function nightLabel(night: number): string {
  return `${numerals[night - 1] ?? night}夜目`;
}

export const places = [
  {
    night: 1, id: "torii", name: "村はずれの鳥居", kana: "むらはずれのとりい", who: "orika",
    scene: "森の入口の朱の鳥居と二つの提灯", title: "提灯の灯りを追って",
    text: "祭りの夜、村はずれの鳥居に提灯が灯る。灯籠守の娘の織歌は「夜の森に入ってはだめ」と言いながら、鳥居の向こうを見つめていた。その奥から、かすかに星の光がこぼれている。",
    image: "/art/place/1-torii.png", x: 8, y: 78, mx: 24, my: 93,
  },
  {
    night: 2, id: "hotaru", name: "蛍の沢", kana: "ほたるのさわ", who: "mia",
    scene: "苔むした岩と浅い沢、無数の蛍", title: "光の川",
    text: "ミアに手を引かれて入った沢は、蛍で埋めつくされていた。「小さいころ、ここで一緒に数えたよね。でも今年は、多すぎる気がする」。ミアの手のひらで、一匹がいつまでも消えずに光っている。",
    image: "/art/place/2-hotaru.png", x: 22, y: 58, mx: 70, my: 80,
  },
  {
    night: 3, id: "sando", name: "苔の参道", kana: "こけのさんどう", who: "orika",
    scene: "石灯籠の並ぶ苔むした石段、月光の筋", title: "灯籠守の言い伝え",
    text: "石灯籠の並ぶ参道で、織歌が古い言い伝えを話してくれた。七夜のあいだ、森は星の国とつながる。そして、星に呼ばれた者は、星と一緒に帰ってしまう。",
    image: "/art/place/3-sando.png", x: 34, y: 74, mx: 34, my: 66,
  },
  {
    night: 4, id: "tsukimi", name: "月見の池", kana: "つきみのいけ", who: "noa",
    scene: "満月と星空を映す鏡のような池", title: "足りない星",
    text: "ノアが広げたのは、星見館が閉館した年の星図だった。池に映る夏の空と見比べると、ひとつだけ、ある星が足りない。「消えた星の名前、知ってる？」",
    image: "/art/place/4-tsukimi.png", x: 48, y: 48, mx: 68, my: 52,
  },
  {
    night: 5, id: "tsuribashi", name: "霧の吊り橋", kana: "きりのつりばし", who: "all",
    scene: "霧に満たされた谷と古い木の吊り橋、天の川", title: "霧の上の天の川",
    text: "みんなで渡った吊り橋の下は、白い霧の海だった。霧の上には天の川。織姫星と彦星のあいだで、流れ星がひとつ、雫の髪と同じ色に光って落ちた。",
    image: "/art/place/5-tsuribashi.png", x: 62, y: 64, mx: 30, my: 38,
  },
  {
    night: 6, id: "hokora", name: "古い祠", kana: "ふるいほこら", who: "shizuku",
    scene: "杉の根元の祠、しめ縄、漂う光の粒", title: "星の落ちた場所",
    text: "大きな杉の根元の祠で、雫は手のひらに小さな光をすくった。ここは、何十年も前の夏に星が落ちた場所。雫は少しずつ、自分が何だったのかを思い出しはじめる。",
    image: "/art/place/6-hokora.png", x: 76, y: 36, mx: 66, my: 24,
  },
  {
    night: 7, id: "hoshimikan", name: "星見館", kana: "ほしみかん", who: "all",
    scene: "閉館したプラネタリウムの内部、古い投影機と満天の星", title: "最後の投影",
    text: "祭りの最後の夜。星見館の古い投影機が、最後の星空を映し出す。ドームの中で雫が待っている。約束の答えを、ぼくはまだ言えていない。",
    image: "/art/place/7-hoshimikan.png", x: 91, y: 20, mx: 44, my: 8,
  },
] as const satisfies readonly {
  night: number; id: string; name: string; kana: string; who: HeroineId | "all";
  scene: string; title: string; text: string; image: `/art/place/${string}.png`;
  /** 星図上の位置（%）。x,y はPC、mx,my はスマホ */
  x: number; y: number; mx: number; my: number;
}[];

export type Place = (typeof places)[number];
