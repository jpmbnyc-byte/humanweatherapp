import { getAllMementos, forgetMementos } from "../lib/forming/genesis";
import { drawSketchMark, exportMarkDrawOptions } from "../lib/forming/sketchMark";

/** Daymarks made on the earlier map, still on this phone. Newest first. */
export async function oldMarks() {
  const all = await getAllMementos();
  return all.reverse().map((m) => ({
    date: new Date(`${m.date}T12:00:00`),
    name: m.weatherName,
    draw(cv: HTMLCanvasElement, w = cv.clientWidth * 2, h = cv.clientHeight * 2) {
      const c = cv.getContext("2d");
      if (!c || !w || !h) return;
      cv.width = w;
      cv.height = h;
      c.fillStyle = "#f6efe2";
      c.fillRect(0, 0, w, h);
      drawSketchMark(c, m.formSeed, w, h, exportMarkDrawOptions(m.formSeed, w, h));
    },
  }));
}
export { forgetMementos };
