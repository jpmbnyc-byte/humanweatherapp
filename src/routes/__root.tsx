import {
  Outlet,
  Link,
  createRootRoute,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import SiteTouchGestures from "../components/SiteTouchGestures";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

const BOOT_SPLASH_CSS = `
#hw-boot{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:#faf8f5;color:#2c2824;font-family:Georgia,"Times New Roman",serif}
#hw-boot-inner{text-align:center;padding:1.5rem}
#hw-boot-logo{width:5.5rem;height:5.5rem;border-radius:1.25rem;margin:0 auto 1rem;display:block;box-shadow:0 4px 24px rgba(0,0,0,0.12)}
#hw-boot-name{margin:0;font-size:1.6rem}#hw-boot-name b{font:500 1rem Archivo,Arial,sans-serif;letter-spacing:0.2em}#hw-boot-name i{margin-left:2px}#hw-boot-name i+b{letter-spacing:0}
#hw-boot-sub{font-size:1rem;font-style:italic;opacity:0.65;margin:1rem 0 0}
@media (prefers-color-scheme:dark){#hw-boot{background:#10192e;color:#f5f0e8}}
`;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
    document.getElementById("hw-boot")?.remove();
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-input bg-background px-6 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content: "width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=5, user-scalable=yes, viewport-fit=cover",
      },
      { name: "theme-color", content: "#10192e" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Human Weather" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { title: "Human Weather" },
      {
        name: "description",
        content: "What is your weather right now?",
      },
      { name: "author", content: "Human Weather" },
      { property: "og:title", content: "Introducing HW Social v2" },
      {
        property: "og:description",
        content: "What is your weather right now?",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Introducing HW Social v2" },
      {
        name: "twitter:description",
        content: "What is your weather right now?",
      },
      { property: "og:image", content: "https://humanweather.social/hw-social-v2.png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Introducing HW Social Version 2. What is your weather right now?" },
      { name: "twitter:image", content: "https://humanweather.social/hw-social-v2.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", type: "image/png", href: "/apple-touch-icon.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <style dangerouslySetInnerHTML={{ __html: BOOT_SPLASH_CSS }} />
      </head>
      <body>
        <div id="hw-boot" aria-live="polite" aria-busy="true">
          <div id="hw-boot-inner">
            <img
              id="hw-boot-logo"
              src="/apple-touch-icon.png"
              alt=""
              width={88}
              height={88}
              decoding="async"
            />
            <p id="hw-boot-name">
              <b>HUMAN</b>
              <i>Weather</i>
              <b>.</b>
            </p>
            <p id="hw-boot-sub">Opening the sky…</p>
          </div>
        </div>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  // Mount above every route so touch behavior remains consistent site-wide.
  return (
    <SiteTouchGestures>
      <Outlet />
    </SiteTouchGestures>
  );
}
