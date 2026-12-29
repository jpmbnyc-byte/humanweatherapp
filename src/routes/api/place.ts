import { createFileRoute } from "@tanstack/react-router";
import { findElsewhere, guess, nearest, suggest } from "@/lib/places.server";

const kept = { headers: { "cache-control": "public, max-age=86400" } };
const mine = { headers: { "cache-control": "private, no-store" } };

/**
 * Looks places up: ?q= what somebody typed (&more=1 to ask OpenStreetMap when our list has nothing,
 * &more=2 to ask it anyway),
 * ?near=lat,lon the town at a point the browser has already rounded, ?guess=zone where they may be.
 */
export const Route = createFileRoute("/api/place")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const p = new URL(request.url).searchParams;
        try {
          const q = p.get("q")?.slice(0, 80);
          if (q) {
            const more = p.get("more"),
              { places, close } = await suggest(q);
            if (places.length && !close && more !== "2") return Response.json({ places }, kept);
            // OpenStreetMap is only for someone who has stopped typing and asked
            const wide = more ? await findElsewhere(q).catch(() => []) : [];
            if (wide.length) return Response.json({ places: wide, osm: true }, mine);
            return Response.json({ places, close }, more ? mine : kept);
          }
          const at = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(p.get("near") ?? "");
          if (at && Math.abs(+at[1]) <= 90 && Math.abs(+at[2]) <= 180)
            return Response.json({ place: await nearest(+at[1], +at[2]) }, mine);
          if (p.has("guess"))
            return Response.json(
              { place: await guess(request.headers, p.get("guess") ?? "") },
              mine,
            );
          return Response.json({ error: "Nothing to look up" }, { status: 400, ...mine });
        } catch (err) {
          console.error("[place]", err instanceof Error ? err.message : err);
          return Response.json({ error: "Could not look that up" }, { status: 502, ...mine });
        }
      },
    },
  },
});
