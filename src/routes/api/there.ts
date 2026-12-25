import { createFileRoute } from "@tanstack/react-router";
import { weatherThere } from "@/lib/there.server";

/** Only the ten named places can be asked for. Nothing about the person is sent. */
export const Route = createFileRoute("/api/there")({
  server: {
    handlers: {
      GET: async ({ request }) =>
        Response.json(
          { now: await weatherThere(new URL(request.url).searchParams.get("at") ?? "") },
          { headers: { "cache-control": "public, max-age=900" } },
        ),
    },
  },
});
