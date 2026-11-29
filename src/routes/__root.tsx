import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { NoticeDialog } from "@/components/portal/NoticeDialog";
import { PortalRuntime } from "@/components/portal/PortalRuntime";
import { portalConfig } from "@/config/portal";
import { themeBootScript } from "@/lib/portal/theme";
import { TanstackPortalNav } from "@/lib/portal/nav";
import appCss from "../styles.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: portalConfig.appName },
      {
        name: "description",
        content: "MT Portal for tasks, attendance, and proof of work.",
      },
      { name: "theme-color", content: portalConfig.themeColor.light },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: RootComponent,
});

function RootComponent() {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootScript() }} />
        <HeadContent />
      </head>
      <body className="bg-bg font-sans text-fg antialiased" suppressHydrationWarning>
        <PreviewHostBridge />
        <AuthProvider>
          <TanstackPortalNav>
            <PortalRuntime />
            <Outlet />
            <NoticeDialog />
          </TanstackPortalNav>
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
