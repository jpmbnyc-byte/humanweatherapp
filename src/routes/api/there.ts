import { skyFeeds } from "@/lib/skyFeeds.server";
import { createFileRoute } from "@tanstack/react-router";
import { weatherThere } from "@/lib/there.server";

/** Only named places are forwarded to weather providers. Nothing about the person is sent. */
export const Route = createFileRoute("/api/there")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const sky = new URL(request.url).searchParams.get("sky");
        if (sky !== null)
          return Response.json(await skyFeeds(sky), {
            headers: { "cache-control": "public, max-age=300" },
          });
        return Response.json(
          {
            now: await weatherThere(
              new URL(request.url).searchParams.get("at") ?? "",
            ),
          },
          { headers: { "cache-control": "public, max-age=900" } },
        );
      },
    },
  },
});
