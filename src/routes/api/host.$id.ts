import { createFileRoute } from "@tanstack/react-router";
import { hostLine } from "@/lib/host.server";

/**
 * The host's voice. The address changes whenever the words do, so each reading can be kept for
 * good. A question mark or a request for part of a file would get past the copy that is kept and
 * be paid for again, so neither is answered.
 */
export const Route = createFileRoute("/api/host/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const no = (status: number) =>
          new Response(null, { status, headers: { "cache-control": "no-store" } });
        if (new URL(request.url).search || request.headers.has("range")) return no(400);
        const audio = await hostLine(params.id);
        if (!audio) return no(404);
        return new Response(audio, {
          headers: {
            "content-type": "audio/mpeg",
            "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
          },
        });
      },
    },
  },
});
