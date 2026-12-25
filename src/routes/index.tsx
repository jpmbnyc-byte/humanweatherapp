import { createFileRoute } from '@tanstack/react-router'
import SkyApp from "@/sky/SkyApp";

function IndexPage() {
  return <SkyApp />;
}

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Human Weather" },
      {
        name: "description",
        content:
          "What is your weather right now? Mark what you notice, read it back, and find somewhere quiet to go with it.",
      },
      { property: "og:title", content: "Introducing HW Social v2" },
      {
        property: "og:description",
        content:
          "What is your weather right now?",
      },
    ],
  }),
  component: IndexPage,
});
