/**
 * "محتوى SEO" of a page: how much of the text is shown. Above `visible` characters nothing is shown
 * on screen; the text stays in the page's HTML.
 */
export const SEO_CONTENT_LIMITS = { desktop: 200, mobile: 150, visible: 1500 };

/** Paragraphs of the text (separated by an empty line). */
export const seoParagraphs = (body) =>
  String(body ?? '')
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

/** The text whose characters are counted (one character between paragraphs). */
export const seoContentText = (body) => seoParagraphs(body).join('\n');

/** Where to cut `text` so that at most `limit` characters show, never in the middle of a word. */
function cutAt(text, limit) {
  if (text.length <= limit) return text.length;
  if (/\s/.test(text[limit])) return limit;
  const space = Math.max(text.lastIndexOf(' ', limit), text.lastIndexOf('\n', limit));
  return space > 0 ? space : limit;
}

/**
 * Each paragraph split at the mobile and desktop limits: `lead` always shows, `mid` from the
 * desktop layout up, `rest` once expanded. `mobileEnd` / `desktopEnd` mark where the text is cut.
 */
export function splitSeoContent(body) {
  const text = seoContentText(body);
  const mobileCut = cutAt(text, SEO_CONTENT_LIMITS.mobile);
  const desktopCut = cutAt(text, SEO_CONTENT_LIMITS.desktop);
  let start = 0;
  const paragraphs = seoParagraphs(body).map((paragraph) => {
    const from = start;
    const end = from + paragraph.length;
    start = end + 1;
    const part = (a, b) => paragraph.slice(Math.max(a - from, 0), Math.max(b - from, 0));
    const endsHere = (cut) => cut < text.length && cut > from && cut <= end;
    return {
      lead: part(from, mobileCut),
      mid: part(mobileCut, desktopCut),
      rest: part(desktopCut, end),
      mobileEnd: endsHere(mobileCut),
      desktopEnd: endsHere(desktopCut),
    };
  });
  return { length: text.length, paragraphs };
}
