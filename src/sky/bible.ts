import type { FetchCollection } from "@gracious.tech/fetch-client";

export type BiblePlace = { lang: string; text: string; book: string; chap: number };

/** Opens the whole Bible library, only when someone asks for it. */
export async function openBible() {
  const { FetchClient } = await import("@gracious.tech/fetch-client");
  await import("@gracious.tech/fetch-client/client.css");
  const all: FetchCollection = await new FetchClient().fetch_collection();
  const B = all.bibles;
  const languages = B.get_languages({ exclude_old: true, sort_by: "population" }).map(
    (l) => [l.code, l.name_local || l.name_english || l.code] as [string, string],
  );
  return async (at: BiblePlace) => {
    const lang = B.has_language(at.lang) ? at.lang : "eng";
    const found = B.get_resources({
      language: lang,
      exclude_obsolete: true,
      exclude_incomplete: true,
    });
    // some languages have only part of the Bible so far, which is better than nothing
    const list = found.length ? found : B.get_resources({ language: lang });
    const plain = list.find((r) => /king james/i.test(r.name_english || r.name_local || ""));
    const text = list.some((r) => r.id === at.text) ? at.text : (plain ?? list[0]).id;
    const extras = await B.fetch_translation_extras(text);
    const books = B.get_books(text).filter((b) => b.available);
    const book = books.some((b) => b.id === at.book) ? at.book : books[0].id;
    const chapters = extras.get_chapters(book);
    const chap = Math.min(Math.max(book === at.book ? at.chap : 1, 1), chapters.length || 1);
    const pages = await B.fetch_book(text, book);
    return {
      at: { lang, text, book, chap },
      languages,
      texts: list.map((r) => [r.id, r.name_local || r.name_english || r.id] as [string, string]),
      books: books.map((b) => [b.id, b.name || b.id] as [string, string]),
      chapters: chapters.length || 1,
      html: `<div class="fetch-bible fb-plain no-notes no-red-letter">${pages.get_chapter(chap, { attribute: false })}</div>`,
      credit: pages.get_attribution(),
    };
  };
}
