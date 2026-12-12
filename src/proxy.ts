import { NextResponse, type NextRequest } from "next/server";

/**
 * Proxy (ex middleware, Next.js 16):
 *  1. Content-Security-Policy con nonce crittografico per ogni richiesta
 *     → blocca script iniettati (XSS) anche se un bug lasciasse passare markup.
 *  2. Guardia ottimistica del backoffice: senza cookie di sessione si viene
 *     reindirizzati al login. La verifica reale della sessione avviene lato
 *     server in ogni pagina/azione (requireAdmin), non solo qui.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const hasSession = request.cookies.has("__Host-cn_admin") || request.cookies.has("cn_admin");
    if (!hasSession) {
      const url = request.nextUrl.clone();
      const dest = pathname + request.nextUrl.search;
      url.pathname = "/admin/login";
      url.search = dest !== "/admin" && dest.length <= 200 ? `?da=${encodeURIComponent(dest)}` : "";
      return NextResponse.redirect(url);
    }
  }

  const nonce = btoa(crypto.randomUUID());
  const isDev = process.env.NODE_ENV === "development";

  const csp = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://challenges.cloudflare.com https://www.googletagmanager.com${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: https://images.unsplash.com https://www.googletagmanager.com https://*.google-analytics.com`,
    `font-src 'self' data:`,
    `connect-src 'self' https://challenges.cloudflare.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com${isDev ? " ws: wss:" : ""}`,
    `frame-src https://challenges.cloudflare.com`,
    `worker-src 'self' blob:`,
    `media-src 'self'`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self' https://checkout.stripe.com`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  if (pathname.startsWith("/admin")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|images|brand|icons|favicon.ico|icon.svg|apple-icon.png|.*\\.(?:png|jpg|svg|xml|txt|webmanifest)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
