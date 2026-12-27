/* ざいりょう・ふしぎなもの・おきゃくさん・ひみつのレシピ */

const ing = (id, name, emoji, cat, color, taste, onoma) => ({ id, name, emoji, cat, color, taste, onoma });

/* cat: veg やさい / fruit くだもの / food たまご・さかな / mid ちーず・ぎゅうにゅう */
export const INGREDIENTS = [
  ing("kabocha",  "かぼちゃ",     "🎃", "veg",   [245,150,40],  "ほくほくして あまい",   "ごろん！"),
  ing("ninjin",   "にんじん",     "🥕", "veg",   [250,130,50],  "あまくて やさしい",     "ぽりっ！"),
  ing("tomato",   "とまと",       "🍅", "veg",   [240,80,70],   "すっぱくて さっぱりした", "ぷちゅっ！"),
  ing("corn",     "とうもろこし", "🌽", "veg",   [250,205,60],  "ぷちぷち あまい",       "ぷちぷち！"),
  ing("broccoli", "ぶろっこりー", "🥦", "veg",   [90,180,90],   "もりもり げんきな",     "もりもり！"),
  ing("potato",   "じゃがいも",   "🥔", "veg",   [215,180,120], "ほくほく ほっこりした", "ごろごろ！"),
  ing("onion",    "たまねぎ",     "🧅", "veg",   [235,205,170], "とろとろ あまい",       "つるん！"),
  ing("kinoko",   "きのこ",       "🍄", "veg",   [200,110,90],  "ぷりぷりした",          "にょき！"),
  ing("ringo",    "りんご",       "🍎", "fruit", [235,70,70],   "しゃきしゃき あまい",   "しゃきっ！"),
  ing("banana",   "ばなな",       "🍌", "fruit", [250,220,80],  "とろっと あまい",       "むきむき！"),
  ing("ichigo",   "いちご",       "🍓", "fruit", [245,90,120],  "あまずっぱい",          "きゅん！"),
  ing("budou",    "ぶどう",       "🍇", "fruit", [150,100,200], "じゅーしーで あまい",   "ころころ！"),
  ing("tamago",   "たまご",       "🥚", "food",  [250,230,180], "ふわふわ やさしい",     "ぱかっ！"),
  ing("cheese",   "ちーず",       "🧀", "mid",   [250,190,60],  "とろーり こくのある",   "とろーん！"),
  ing("milk",     "ぎゅうにゅう", "🥛", "mid",   [245,240,230], "まろやかで やさしい",   "とくとく！"),
  ing("sakana",   "さかな",       "🐟", "food",  [120,180,220], "ふっくら うまみのある", "ぴちぴち！")
];

/* プレゼントばこから出てくる、たべものじゃないもの */
export const MAGIC = [
  ing("hoshi",   "おほしさま",   "🌟", "magic", [255,225,90],  "きらきらの",     "きらりん！"),
  ing("tougarashi","とうがらし", "🌶️", "magic", [235,50,40],   "からーい",       "ぴりぴり！"),
  ing("fuusen",  "ふうせん",     "🎈", "magic", [240,90,110],  "ふわふわの",     "ぷかぷか！"),
  ing("kutsushita","くつした",   "🧦", "magic", [140,150,110], "くさーい",       "くんくん…"),
  ing("obake",   "おばけ",       "👻", "magic", [225,220,245], "ひゅーどろの",   "ひゅーどろ！"),
  ing("robot",   "ろぼっと",     "🤖", "magic", [160,175,190], "かちかちの",     "うぃーん！"),
  ing("koori",   "こおり",       "🧊", "magic", [170,220,245], "つめたーい",     "ひんやり！"),
  ing("kyouryu", "きょうりゅう", "🦖", "magic", [110,180,80],  "つよそうな",     "がおー！"),
  ing("rocket",  "ろけっと",     "🚀", "magic", [200,205,220], "びゅーんと はやい", "ごごごご！"),
  ing("kaminari","かみなり",     "⚡", "magic", [255,215,40],  "びりびりの",     "ごろごろ！"),
  ing("tane",    "ひまわり",     "🌻", "magic", [250,200,40],  "おひさまの",     "にょきにょき！"),
  ing("onpu",    "おんぷ",       "🎵", "magic", [130,140,240], "るんるんの",     "らららん！"),
  ing("unchi",   "うんち",       "💩", "magic", [140,100,60],  "うんちの",       "ぷりっ！"),
  ing("ari",     "ありさん",     "🐜", "magic", [120,85,75],   "ちっちゃな",     "ちょこちょこ！"),
  ing("niji",    "にじ",         "🌈", "magic", [190,150,240], "なないろの",     "きらきら！"),
  ing("tako",    "たこさん",     "🐙", "magic", [225,90,100],  "くねくねの",     "にゅるん！")
];

/* おきゃくさん。likes は「たべたい！」の候補、cry は鳴き声 */
export const FRIENDS = [
  { id:"kuma",    name:"くまさん",     pitch:0.7, cry:"がおー！",       likes:["ringo","sakana","kabocha"] },
  { id:"usagi",   name:"うさぎさん",   pitch:1.6, cry:"ぴょんぴょん！", likes:["ninjin","ichigo","broccoli"] },
  { id:"neko",    name:"ねこさん",     pitch:1.5, cry:"にゃーん！",     likes:["sakana","milk","tamago"] },
  { id:"buta",    name:"ぶたさん",     pitch:1.0, cry:"ぶうぶう！",     likes:["potato","corn","kinoko"] },
  { id:"kaeru",   name:"かえるさん",   pitch:1.2, cry:"けろけろ！",     likes:["budou","tomato","onion"] },
  { id:"zou",     name:"ぞうさん",     pitch:0.6, cry:"ぱおーん！",     likes:["banana","ringo","kabocha"] },
  { id:"lion",    name:"らいおんさん", pitch:0.6, cry:"がおーっ！",     likes:["tamago","sakana","tomato"] },
  { id:"panda",   name:"ぱんださん",   pitch:1.1, cry:"もぐもぐ！",     likes:["ringo","broccoli","budou"] },
  { id:"hiyoko",  name:"ひよこさん",   pitch:1.9, cry:"ぴよぴよ！",     likes:["corn","ichigo","budou"] },
  { id:"kyouryu", name:"かいじゅうさん", pitch:0.5, cry:"がおがおー！", likes:["tomato","broccoli","tamago"] },
  { id:"robot",   name:"ろぼっとさん", pitch:0.4, cry:"ぴぴぴぴ！",     likes:["cheese","milk","corn"] },
  { id:"obake",   name:"おばけさん",   pitch:0.5, cry:"ばあ！",         likes:["milk","kabocha","onion"] },
  { id:"uchujin", name:"うちゅうじんさん", pitch:1.9, cry:"ぴろぴろぴー！", likes:["kinoko","banana","cheese"] },
  { id:"tako",    name:"たこさん",     pitch:1.3, cry:"にゅるにゅる！", likes:["ichigo","tamago","potato"] },
  { id:"ousama",  name:"おうさま",     pitch:0.7, cry:"えっへん！",     likes:["cheese","budou","onion"] },
  { id:"akachan", name:"あかちゃん",   pitch:1.8, cry:"ばぶばぶ！",     likes:["banana","ninjin","milk"] }
];

/* ひみつのレシピ。needs がぜんぶ入っていて、ほかの種類が入っていなければ完成。
   count があるレシピは、その数以上入れた時だけ。上にあるものほど優先 */
export const RECIPES = [
  { needs:["tamago","milk","ichigo"],   name:"いちごの けーき",     emoji:"🍰" },
  { needs:["tamago","milk","banana"],   name:"ふわふわ ぱんけーき", emoji:"🥞" },
  { needs:["tamago","milk","kabocha"],  name:"かぼちゃ ぷりん",     emoji:"🍮" },
  { needs:["tomato","cheese","kinoko"], name:"きのこの ぴざ",       emoji:"🍕" },
  { needs:["tomato","onion","cheese"],  name:"おおきな はんばーがー", emoji:"🍔" },
  { needs:["ninjin","potato","onion"],  name:"かれーらいす",        emoji:"🍛" },
  { needs:["tomato","cheese"],          name:"とろとろ ぴざ",       emoji:"🍕" },
  { needs:["tamago","milk"],            name:"ぷるぷる ぷりん",     emoji:"🍮" },
  { needs:["tamago","sakana"],          name:"おすし",              emoji:"🍣" },
  { needs:["sakana","potato"],          name:"さくさく ふらい",     emoji:"🍤" },
  { needs:["tomato","tamago"],          name:"つるつる すぱげってぃ", emoji:"🍝" },
  { needs:["ichigo","milk"],            name:"いちごの あいす",     emoji:"🍦" },
  { needs:["ringo","cheese"],           name:"あっぷるぱい",        emoji:"🥧" },
  { needs:["ringo","ichigo","budou"],   name:"くだものの かきごおり", emoji:"🍧" },
  { needs:["corn"],     count:3,        name:"ぽんぽん ぽっぷこーん", emoji:"🍿" },
  { needs:["potato"],   count:3,        name:"あつあつ ぽてと",     emoji:"🍟" },
  { needs:["tamago"],   count:3,        name:"おおきな めだまやき", emoji:"🍳" },
  { needs:["budou"],    count:3,        name:"ぶどうの きゃんでぃ", emoji:"🍭" },
  { needs:["sakana"],   count:3,        name:"ぴちぴち おすし",     emoji:"🍣" },
  { needs:["milk"],     count:3,        name:"もこもこ そふとくりーむ", emoji:"🍦" }
];
