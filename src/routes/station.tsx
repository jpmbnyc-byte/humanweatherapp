import { createFileRoute } from '@tanstack/react-router'
import { useEffect } from "react";
import App from "@/App";
import { dismissBootSplash } from "@/components/BootSplashFallback";

function StationPage() {
  useEffect(() => {
    dismissBootSplash();
  }, []);

  return <App />;
}

export const Route = createFileRoute("/station")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Human Weather, the earlier rooms" },
      {
        name: "description",
        content:
          "What is your weather right now? Mark what you notice, read it back, and find somewhere quiet to go with it.",
      },
      { property: "og:title", content: "Human Weather" },
      {
        property: "og:description",
        content:
          "What is your weather right now?",
      },
    ],
  }),
  component: StationPage,
});
