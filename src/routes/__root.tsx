import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";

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
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Shaadi Invite — Beautiful Wedding Websites in Minutes" },
      { name: "description", content: "Create a stunning wedding invitation website with events, photo gallery, and a shareable link. No signup required." },
      { property: "og:title", content: "Shaadi Invite — Beautiful Wedding Websites in Minutes" },
      { name: "twitter:title", content: "Shaadi Invite — Beautiful Wedding Websites in Minutes" },
      { property: "og:description", content: "Create a stunning wedding invitation website with events, photo gallery, and a shareable link. No signup required." },
      { name: "twitter:description", content: "Create a stunning wedding invitation website with events, photo gallery, and a shareable link. No signup required." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/185b35f8-c5a2-4ff6-8cef-ad6ccc4ee71d/id-preview-db2b4155--60a01d01-82d7-4605-99e1-deb02ba4daa2.lovable.app-1777799149974.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/185b35f8-c5a2-4ff6-8cef-ad6ccc4ee71d/id-preview-db2b4155--60a01d01-82d7-4605-99e1-deb02ba4daa2.lovable.app-1777799149974.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600;700&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Geist+Mono:wght@400;500;600&family=Allura&family=Cinzel:wght@400;500;600&family=Marcellus&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <>
      <Outlet />
      <Toaster />
    </>
  );
}
