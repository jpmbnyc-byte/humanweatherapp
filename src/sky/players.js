/**
 * Who is playing. Four hours, each in three weathers: twelve places, and a person in every one.
 * The hour chooses who plays and the weather chooses the piece, so there is nothing to pick.
 *
 * All of it streams from Wikimedia Commons, which lists each file as public domain: recordings
 * made by United States military bands in the course of their work, or given away by Musopen, of
 * music old enough to be free as well. Before adding one, check three things: the song, the ARRANGEMENT, and the
 * recording. A free recording of a modern arrangement is not free.
 *
 * s is the length in seconds. host is what a person would tell you before putting it on. Keep it
 * to facts that can be looked up, and to words somebody would say out loud.
 */
const FILES = "https://upload.wikimedia.org/wikipedia/commons/";
const piece = (w, title, by, s, src, host) => ({ w, title, by, s, src: FILES + src, host });

export const PLAYERS = {
  first: [
    piece("heavy", "Lift Every Voice and Sing", "Navy Band Southwest, 2021", 132,
      "transcoded/6/6c/Lift_Every_Voice_and_Sing_-_U.S._Navy_Band_Southwest%2C_Jacksonville%2C_Fla.opus/Lift_Every_Voice_and_Sing_-_U.S._Navy_Band_Southwest%2C_Jacksonville%2C_Fla.opus.mp3",
      "James Weldon Johnson wrote the words, and his brother Rosamond wrote the tune. A small Navy band plays it here."),
    piece("restless", "The Gospel Train", "The Sea Chanters, 2011", 112,
      "9/92/Gospel_Train.mp3",
      "It’s an old spiritual. The train is coming, get on board, there’s room for many more. The Navy’s choir sings it."),
    piece("clear", "Go Tell It on the Mountain", "Paige Wroble and the Airmen of Note, 2005", 452,
      "7/77/Go_Tell_It_on_the_Mountain_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3",
      "It’s a spiritual about good news that won’t keep. Paige Wroble sings it, with a jazz band and strings."),
  ],
  high: [
    piece("heavy", "The Italian Symphony", "The Musopen Symphony, 2012", 463,
      "transcoded/f/fd/Mendelssohn_-_Symphony_No._4_in_A_major%2C_Op._90_%27Italian%27_-_I._Allegro_vivace_%28Musopen_Symphony%29.flac/Mendelssohn_-_Symphony_No._4_in_A_major%2C_Op._90_%27Italian%27_-_I._Allegro_vivace_%28Musopen_Symphony%29.flac.mp3",
      "Mendelssohn started it on a trip to Italy, in his early twenties. He wrote home that it would be the jolliest thing he’d ever done. This is how it opens."),
    piece("restless", "Arirang", "Paige Wroble and the Airmen of Note, 2018", 458,
      "d/d6/Arirang_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3",
      "It’s a Korean folk song about someone leaving over a mountain pass. Paige Wroble sings it with a jazz band."),
    piece("clear", "Sakura", "Paige Wroble and the Airmen of Note, 2018", 354,
      "2/22/Sakura_-_Airmen_of_Note_-_United_States_Air_Force_Band.mp3",
      "It’s a Japanese folk song about cherry blossoms in the spring. Paige Wroble sings it with a jazz band."),
  ],
  lamp: [
    piece("heavy", "Core ’ngrato", "The Singing Sergeants, 1995", 216,
      "a/ab/Core_%27ngrato_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3",
      "It’s a song from 1911, in the language of Naples. A man asks a woman why all her words to him are bitter. The title means ungrateful heart."),
    piece("restless", "Soave sia il vento", "The Singing Sergeants, 2011", 192,
      "9/91/%22Soave_Sia_Il_Vento%22_from_Cosi_Fan_Tutte_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3",
      "It’s from an opera by Mozart. Three people watch a boat leave, and they ask the wind to be gentle."),
    piece("clear", "Brindisi", "The Singing Sergeants, 2011", 182,
      "3/3a/%22Brindisi%22_from_La_Traviata_-_Singing_Sergeants_-_United_States_Air_Force_Band.mp3",
      "It’s the toast from Verdi’s La Traviata. Somebody raises a glass at a party, and the whole room joins in."),
  ],
  night: [
    piece("heavy", "Goin’ Home", "The Air Force Concert Band", 187,
      "4/4c/Goin%27_Home_-_Concert_Band_-_United_States_Air_Force_Band.mp3",
      "Dvořák wrote this melody in New York in 1893, a long way from home. Years later a student of his gave it words, and the name stuck."),
    piece("restless", "String Quartet, second part", "Players of the Army Band", 350,
      "transcoded/2/24/Ravel_-_String_Quartet%2C_mvt_2_-_US_Army_Band.ogg/Ravel_-_String_Quartet%2C_mvt_2_-_US_Army_Band.ogg.mp3",
      "Ravel wrote it when he was in his twenties. It’s two violins, a viola and a cello, and it opens with all of them plucking the strings."),
    piece("clear", "Serenade for Strings", "The Army Strings", 757,
      "transcoded/e/e5/Serenade_for_Strings_-mvt-1-_Elgar.ogg/Serenade_for_Strings_-mvt-1-_Elgar.ogg.mp3",
      "Elgar finished it in 1892. It comes in three parts, with the slow one in the middle, and it runs about twelve minutes."),
  ],
};

const DAY = ["first", "high", "lamp", "night"];

/** What the host says before a piece goes on. */
export const introduce = (q) => `This is ${q.title}. ${q.host}`;

/**
 * What plays, close to the length asked for. It starts with the weather a person named, stays
 * with the players of this hour, and goes on to the next hour's when there is time left. Night
 * stays night. Nothing is cut short, so the length is near, not exact.
 */
export function programme(room, w, minutes) {
  const others = ["clear", "restless", "heavy"].filter((x) => x !== w),
    rooms = [...DAY.slice(DAY.indexOf(room)), "night", "night"],
    want = minutes * 60;
  const run = (order) => {
    const out = [];
    let s = 0;
    for (const r of rooms)
      for (const x of order) {
        const q = PLAYERS[r].find((p) => p.w === x);
        if (out.length && Math.abs(s + q.s - want) >= Math.abs(s - want)) continue;
        if (out.length && out[out.length - 1].src === q.src) continue;
        out.push({ ...q, room: r });
        s += q.s;
      }
    return [Math.abs(s - want), out];
  };
  const [a, b] = [run([w, ...others]), run([w, ...others.reverse()])];
  return (b[0] < a[0] ? b : a)[1];
}
