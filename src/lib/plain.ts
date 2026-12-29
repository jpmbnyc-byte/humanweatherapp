const LETTERS: Record<string, string> = {
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ı: "i",
  ə: "a",
};
const SHORT: Record<string, string> = { saint: "st", sainte: "ste", fort: "ft", mount: "mt" };

/** Lower case, no accents, single spaces: "São Paulo" and "sao paulo" are the same place. */
export const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .replace(/[øłđðþßæœıə]/g, (c) => LETTERS[c])
    .replace(/['’‘ʻʼ`´.]/g, "")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .replace(/\b(saint|sainte|fort|mount)\b/g, (w) => SHORT[w])
    .trim();
