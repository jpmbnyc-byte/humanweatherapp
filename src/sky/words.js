/**
 * Fifty words for how it is in here, each with a plain meaning.
 *
 * x runs from hard (-1) to easy (1). y runs from quiet (-1) to a lot going on (1).
 * Those two questions come from James A. Russell's circumplex model of affect (1980).
 * The words, the meanings and where each one sits are Human Weather's own: a judgment,
 * not a measurement. Move one if it reads wrong.
 */
export const WORDS = [
  // hard, with a lot going on
  ["furious", -0.92, 0.95, "It has a target, and it wants to move."],
  ["panicked", -0.68, 0.94, "Everything in you says now."],
  ["frantic", -0.42, 0.9, "Too many things, and all of them first."],
  ["overwhelmed", -0.72, 0.68, "More is coming in than you can put down."],
  ["angry", -0.95, 0.62, "Something crossed a line."],
  ["tense", -0.46, 0.6, "Held tight, waiting for something."],
  ["jumpy", -0.2, 0.76, "Every sound seems to be for you."],
  ["scared", -0.95, 0.32, "Something could go wrong, and you can picture how."],
  ["worried", -0.7, 0.36, "You are living in a day that has not happened yet."],
  ["irritated", -0.46, 0.3, "Small things are landing like big ones."],
  ["restless", -0.2, 0.46, "You cannot find the chair you want to sit in."],
  ["uneasy", -0.24, 0.16, "Something is off, and it has not said what."],
  ["embarrassed", -0.56, 0.06, "You keep seeing it the way they saw it."],
  ["guilty", -0.82, 0.04, "You did something, or you think you did."],
  // hard, and quiet
  ["ashamed", -0.95, -0.24, "You would rather not be looked at."],
  ["hurt", -0.72, -0.24, "Someone got close enough to do that."],
  ["disappointed", -0.46, -0.2, "You had hoped, and it went the other way."],
  ["grieving", -0.92, -0.54, "Love, with nowhere to put it down."],
  ["lonely", -0.68, -0.5, "There is a chair where someone should be."],
  ["sad", -0.6, -0.72, "It is low, and it is not in a hurry."],
  ["heavy", -0.42, -0.5, "Everything weighs a little more than it did."],
  ["hopeless", -0.92, -0.84, "It looks as though this is all there is."],
  ["drained", -0.52, -0.94, "You gave it all out, and nothing has come back in yet."],
  ["numb", -0.28, -0.9, "You know it is there. You cannot feel it."],
  ["tired", -0.24, -0.68, "You have been awake longer than you have been ready."],
  ["bored", -0.22, -0.4, "Nothing here is asking for you."],
  ["foggy", -0.02, -0.56, "It is all there, behind glass."],
  // near the middle
  ["in between", 0, 0, "Nothing to report. Or nothing yet."],
  ["wistful", 0.08, -0.28, "You miss it, and you are glad it happened."],
  // easy, with a lot going on
  ["surprised", 0.08, 0.95, "It was not on the list."],
  ["brave", 0.16, 0.7, "Scared, and going anyway."],
  ["curious", 0.14, 0.34, "You want to see what is around the corner."],
  ["eager", 0.4, 0.6, "You are already halfway out the door."],
  ["excited", 0.5, 0.88, "It is almost here."],
  ["thrilled", 0.86, 0.95, "You want to tell somebody right now."],
  ["joyful", 0.94, 0.68, "It is bigger than you, and it is in you."],
  ["playful", 0.68, 0.66, "You could turn this into a game."],
  ["hopeful", 0.42, 0.28, "It could go well. You are letting yourself think so."],
  ["proud", 0.7, 0.36, "You did that."],
  ["loved", 0.95, 0.3, "Somebody knows you, and stayed."],
  // easy, and quiet
  ["grateful", 0.86, 0, "You did not have to be given this."],
  ["tender", 0.58, 0.02, "You are soft to the touch today."],
  ["steady", 0.3, -0.06, "Nothing is pushing you."],
  ["content", 0.8, -0.32, "This is enough."],
  ["relieved", 0.48, -0.32, "It was going to be worse."],
  ["safe", 0.68, -0.6, "You can put your back to the door."],
  ["peaceful", 0.94, -0.66, "It is quiet all the way down."],
  ["quiet", 0.3, -0.62, "The noise stopped, and you noticed."],
  ["rested", 0.62, -0.92, "You slept, and it worked."],
  ["still", 0.24, -0.94, "Nothing is moving, and nothing needs to."],
].map(([w, x, y, means]) => ({ w, x, y, means }));

/** The closest words to a point, nearest first. */
export function nearest(x, y, n = 5) {
  return [...WORDS]
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .slice(0, n);
}
export const find = (w) => WORDS.find((k) => k.w === w);

/** Which music and which line of Faith go with a point. */
export const groupOf = (x, y) => (x >= -0.05 ? "clear" : y >= 0.1 ? "restless" : "heavy");

/** The point said as weather. */
export const windOf = (y) =>
  y > 0.6 ? "strong wind" : y > 0.2 ? "a steady wind" : y > -0.35 ? "light air" : "no wind";
export const pressureOf = (x) =>
  x < -0.3 ? "low pressure" : x > 0.3 ? "high pressure" : "pressure near the middle";

/** Words that get one quiet line about talking to a person. */
export const LEAN = ["hopeless", "numb"];
