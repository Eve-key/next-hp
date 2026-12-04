export const heroines = [
  {
    id: "shizuku", short: "雫", name: "六連 雫", kana: "むつら しずく", star: "六連星（昴）",
    catch: "やっと来てくれた。……でも、どうしてだったか思い出せないの。",
    role: "星見館に夜だけ現れる少女",
    grade: "不明", birthday: "不明", height: "152cm", likes: "星を数えること、ラムネのびん",
    description: "森の奥の星見館に、祭りの夜にだけ現れる少女。覚えているのは自分の名前だけで、どこから来たのかは本人にもわからない。白銀の髪は、星明かりの下でほのかに光る。主人公を見て、なつかしそうに微笑んだ。",
    lines: [
      "ねえ、あの星の名前、知ってる？ わたし、知っていた気がするの。",
      "夜が明けるとね、ここから先には行けないの。",
      "七夜目が終わるまでに、約束を思い出して。",
    ],
  },
  {
    id: "orika", short: "織歌", name: "琴吹 織歌", kana: "ことぶき おりか", star: "織姫星 ベガ（こと座）",
    catch: "夜の森は、星の国とつながっているのよ。",
    role: "星の言い伝えに詳しい巫女見習い",
    grade: "高校三年", birthday: "7月7日", height: "160cm", likes: "古い書物、組紐づくり、琴",
    description: "灯森神社の巫女見習いで、祭りの灯籠守を務める家の娘。森と星にまつわる言い伝えに誰よりも詳しく、主人公に「夜の森に入ってはだめ」と忠告する。その言葉の裏に、昔なくした誰かの面影がある。",
    lines: [
      "提灯の灯りから、決して離れないでくださいね。",
      "言い伝えでは、星に呼ばれた人は、星と一緒に帰ってしまうの。",
      "……あなたが帰ってこなかったら、わたし、困ります。",
    ],
  },
  {
    id: "noa", short: "ノア", name: "天川 ノア", kana: "あまかわ のあ", star: "天の川・デネブ（はくちょう座）",
    catch: "星は嘘をつかない。消えた理由が、どこかにあるはず。",
    role: "ひとりだけの天文部員",
    grade: "高校二年（転校生）", birthday: "9月14日", height: "157cm", likes: "星座早見盤、観測ノート、炭酸水",
    description: "春に都会から越してきた転校生で、ひとりだけの天文部員。神隠しの言い伝えを「科学で説明できる」と言って調べている。星見館が閉館した年の星図を持っていて、そこにはこの夏の空にない星が描かれている。",
    lines: [
      "今夜は晴れ。シーイング良好。……つまり、星がよく見えるってこと。",
      "この星図と今の空、ひとつだけ星が足りないの。",
      "説明できないことがあるの、ちょっとだけ悔しい。",
    ],
  },
  {
    id: "hikari", short: "光", name: "鷲宮 光", kana: "わしみや ひかり", star: "彦星 アルタイル（わし座）",
    catch: "今年もちゃんと来たね！ 蛍の沢、行こ！",
    role: "夏だけ会う村の幼なじみ",
    grade: "高校二年", birthday: "8月8日", height: "156cm", likes: "川遊び、虫取り、かき氷（いちご）",
    description: "主人公が毎年夏だけ会う、村の幼なじみ。虫取りと川遊びの名人で、森の浅いところなら目をつぶっても歩ける。明るくまっすぐだが、主人公が夏の終わりに帰ってしまうことを、毎年少しだけ寂しく思っている。",
    lines: [
      "遅い！ 蛍、もう出てきちゃってるよ！",
      "ほら、手のひら。……ね、消えないでしょ、この子。",
      "来年も、ちゃんと来てくれるよね？",
    ],
  },
] as const satisfies readonly {
  id: string; short: string; name: string; kana: string; star: string; catch: string; role: string;
  grade: string; birthday: string; height: string; likes: string; description: string;
  lines: readonly [string, string, string];
}[];

export type Heroine = (typeof heroines)[number];
export type HeroineId = Heroine["id"];
export type Outfit = "yukata" | "casual";
export type Face = 1 | 2 | 3 | 4;

export const faceLabels = ["通常", "笑顔", "照れ", "驚き"] as const;
export const outfitLabels = { yukata: "浴衣", casual: "私服" } as const satisfies Record<Outfit, string>;

export function findHeroine(id: string): Heroine | undefined {
  return heroines.find((heroine) => heroine.id === id);
}

export function heroineNeighbors(id: string) {
  const index = heroines.findIndex((heroine) => heroine.id === id);
  if (index === -1) return undefined;
  const count = heroines.length;
  return { previous: heroines[(index + count - 1) % count], next: heroines[(index + 1) % count] };
}

export function standImage(id: HeroineId, outfit: Outfit): `/art/chara/${string}.png` {
  return `/art/chara/${id}-${outfit}.png`;
}

export function faceImage(id: HeroineId, face: Face): `/art/chara/${string}.png` {
  return `/art/chara/${id}-face-${face}.png`;
}
