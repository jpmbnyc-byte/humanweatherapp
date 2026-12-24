import { createFileRoute, redirect } from "@tanstack/react-router";

/** The earlier app lived here. Its rooms are in the new one now, so old links lead there. */
export const Route = createFileRoute("/station")({
  beforeLoad: () => {
    throw redirect({ to: "/", hash: "rooms" });
  },
});
