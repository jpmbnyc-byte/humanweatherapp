/**
 * The voices. Each room but the last has a singer or a choir, played straight from the
 * Internet Archive, which hosts these files for anyone to use.
 *
 * Every recording here came out in the United States in 1925 or earlier, so it is in the public
 * domain, and so are the songs. Before adding one, check the year it was RELEASED. Recordings
 * from 1926 join on January 1, 2027, and one more year joins every January after that.
 *
 * w is the weather a song belongs to and s is its length in seconds, as the Archive lists it.
 */
const ARCHIVE = "https://archive.org/download/";
const disc = (id, slug) => `${ARCHIVE}loc-jukebox-${id}-${slug}/jukebox-${id}_${slug}.mp3`;
const harris = (name) => `${ARCHIVE}MarionHarris/MarionHarris-${name}.mp3`;
const song = (by, year, w, s, src, title, en = "") => ({ by, year, w, s, src, title, en });

const CARUSO = "Enrico Caruso",
  MCCORMACK = "John McCormack",
  HARRIS = "Marion Harris",
  ANDERSON = "Marian Anderson",
  FISK = "Fisk Jubilee Singers",
  TUSKEGEE = "Tuskegee Institute Singers";

export const VOICES = {
  first: {
    name: "Soul",
    line: "Before soul music had a name, it was these songs.",
    about:
      "The Fisk Jubilee Singers carried the spirituals out into the world in the 1870s. Marian Anderson was still in her twenties when she recorded hers.",
    songs: [
      song(ANDERSON, 1924, "heavy", 163, disc(71990, "nobody-knows-de-trouble-i-ve-seen"), "Nobody Knows the Trouble I’ve Seen"),
      song(ANDERSON, 1923, "heavy", 184, disc(68748, "deep-river"), "Deep River"),
      song(TUSKEGEE, 1916, "heavy", 204, disc(187640, "steal-away"), "Steal Away"),
      song(FISK, 1909, "heavy", 170, disc(128142, "i-couldn-t-hear-nobody-pray"), "I Couldn’t Hear Nobody Pray"),
      song(FISK, 1920, "heavy", 153, disc(665185, "were-you-there"), "Were You There?"),
      song(ANDERSON, 1924, "restless", 166, disc(69931, "go-down-moses"), "Go Down, Moses"),
      song(ANDERSON, 1923, "restless", 171, disc(68749, "my-way-s-cloudy"), "My Way’s Cloudy"),
      song(FISK, 1920, "restless", 198, disc(665209, "i-ain-t-goin-to-study-war-no-more"), "I Ain’t Going to Study War No More"),
      song(ANDERSON, 1924, "clear", 184, disc(71993, "my-lord-what-a-mornin"), "My Lord, What a Morning"),
      song(FISK, 1909, "clear", 144, disc(128181, "there-is-a-balm-in-gilead"), "There Is a Balm in Gilead"),
      song(FISK, 1909, "clear", 180, disc(128141, "swing-low-sweet-chariot"), "Swing Low, Sweet Chariot"),
      song(FISK, 1909, "clear", 164, disc(128182, "roll-jordan-roll"), "Roll, Jordan, Roll"),
      song(ANDERSON, 1924, "clear", 162, disc(69928, "heav-n-heav-n"), "Heaven, Heaven"),
      song(FISK, 1916, "clear", 152, disc(652464, "in-the-great-gettin-up-mawnin"), "In the Great Getting Up Morning"),
    ],
  },
  high: {
    name: "Jazz soprano",
    line: "Marion Harris, singing jazz while it was still new.",
    about:
      "She was putting the blues on record by 1916. The songs of W. C. Handy, Jerome Kern and George Gershwin all passed through her voice.",
    songs: [
      song(HARRIS, 1918, "heavy", 199, harris("AfterYouveGone"), "After You’ve Gone"),
      song(HARRIS, 1923, "heavy", 199, harris("WhosSorryNow"), "Who’s Sorry Now?"),
      song(HARRIS, 1921, "heavy", 203, harris("IAintGotNobody"), "I Ain’t Got Nobody"),
      song(HARRIS, 1921, "restless", 171, harris("BealeStreetBlues"), "Beale Street Blues"),
      song(HARRIS, 1924, "restless", 188, harris("TherellBeSomeChangesMade"), "There’ll Be Some Changes Made"),
      song(HARRIS, 1924, "restless", 190, harris("Jealous"), "Jealous"),
      song(HARRIS, 1920, "restless", 181, harris("LeftAllAloneAgainBlues"), "Left All Alone Again Blues"),
      song(HARRIS, 1921, "clear", 182, harris("LookFortheSilverLining"), "Look for the Silver Lining"),
      song(HARRIS, 1924, "clear", 196, harris("ItHadtoBeYou"), "It Had to Be You"),
      song(HARRIS, 1925, "clear", 187, harris("TeaforTwo1925a"), "Tea for Two"),
      song(HARRIS, 1925, "clear", 186, harris("SomebodyLovesMe"), "Somebody Loves Me"),
      song(HARRIS, 1921, "clear", 198, harris("ImNobodysBaby"), "I’m Nobody’s Baby"),
      song(HARRIS, 1922, "clear", 190, harris("ImJustWildAboutHarry"), "I’m Just Wild About Harry"),
    ],
  },
  lamp: {
    name: "Operatic tenor",
    line: "Two tenors, for the end of the day.",
    about:
      "Enrico Caruso came from Naples, and John McCormack from Athlone, in Ireland. They were two of the best known voices of their time.",
    songs: [
      song(CARUSO, 1911, "heavy", 251, disc(296220, "una-furtiva-lagrima"), "Una furtiva lagrima", "A hidden tear"),
      song(CARUSO, 1909, "heavy", 171, disc(128039, "e-lucevan-le-stelle"), "E lucevan le stelle", "And the stars were shining"),
      song(CARUSO, 1910, "heavy", 253, disc(129699, "good-bye"), "Good-bye"),
      song(CARUSO, 1916, "heavy", 237, disc(16379, "o-souverain-juge-pere"), "Ô souverain, ô juge, ô père", "O sovereign, O judge, O father"),
      song(CARUSO, 1918, "restless", 226, disc(30305, "campane-a-sera"), "Campane a sera", "Bells at evening"),
      song(MCCORMACK, 1916, "restless", 144, disc(17672, "barcarolle"), "Barcarolle", "The boat song"),
      song(CARUSO, 1913, "restless", 202, disc(133054, "guardann-a-luna"), "Guardann’ ’a luna", "Looking at the moon"),
      song(MCCORMACK, 1916, "restless", 243, disc(17646, "il-mio-tesoro"), "Il mio tesoro", "My treasure"),
      song(CARUSO, 1920, "clear", 245, disc(35545, "largo"), "Largo", "In the shade of a tree"),
      song(MCCORMACK, 1914, "clear", 269, disc(134827, "ave-maria"), "Ave Maria"),
      song(CARUSO, 1916, "clear", 193, disc(16387, "o-sole-mio"), "’O sole mio", "My own sun"),
      song(MCCORMACK, 1913, "clear", 193, disc(133256, "nearer-my-god-to-thee"), "Nearer, My God, to Thee"),
      song(MCCORMACK, 1915, "clear", 133, disc(13591, "calm-as-the-night"), "Calm as the Night"),
      song(CARUSO, 1916, "clear", 253, disc(16375, "la-procession"), "La procession", "The procession"),
    ],
  },
};

const RANK = { heavy: 0, restless: 1, clear: 2 };

/**
 * A run of songs about as long as was asked for. It opens in the weather a person named and
 * finishes in the clear. Nothing is ever cut short, so the length is near, not exact.
 */
export function session(room, w, minutes) {
  const all = VOICES[room].songs,
    of = (x) => all.filter((q) => q.w === x),
    want = minutes * 60 - 90,
    out = [];
  let s = 0;
  for (const q of [...of(w), ...["clear", "restless", "heavy"].filter((x) => x !== w).flatMap(of)]) {
    if (s >= want) break;
    out.push(q);
    s += q.s;
  }
  // a short run would be all one weather, so keep its last place for something clear
  if (out.every((q) => q.w === w) && w !== "clear") out.splice(-1, 1, of("clear")[0]);
  out.sort((a, b) => (b.w === w) - (a.w === w) || RANK[a.w] - RANK[b.w]);
  if (w === "clear" && out[out.length - 1].w !== "clear") out.push(out.shift());
  return out;
}

/** One song a person chose, then the ones after it. */
export function from(room, i, minutes) {
  const all = VOICES[room].songs,
    out = [];
  for (let k = 0, s = 0; k < all.length && (!k || s < minutes * 60 - 90); k++) {
    const q = all[(i + k) % all.length];
    out.push(q);
    s += q.s;
  }
  return out;
}
