import { NextResponse, type NextRequest } from "next/server";

interface SessionResponse {
  success?: boolean;
  data?: {
    user?: {
      id?: string;
      role?: "officer" | "verifier";
    } | null;
  };
}

const backendUrl = (
  process.env.BACKEND_INTERNAL_URL || "http://localhost:4000"
).replace(/\/+$/, "");

async function getSessionStatus(
  request: NextRequest
): Promise<{ authenticated: boolean; unavailable: boolean }> {
  const cookie = request.headers.get("cookie");
  if (!cookie) return { authenticated: false, unavailable: false };

  try {
    const response = await fetch(`${backendUrl}/api/auth/login`, {
      headers: { cookie },
      cache: "no-store",
    });
    if (!response.ok) return { authenticated: false, unavailable: true };

    const result = (await response.json()) as SessionResponse;
    const user = result.data?.user;
    return {
      authenticated:
        result.success === true &&
        typeof user?.id === "string" &&
        (user.role === "officer" || user.role === "verifier"),
      unavailable: false,
    };
  } catch {
    return { authenticated: false, unavailable: true };
  }
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/") return NextResponse.next();

  const { authenticated, unavailable } = await getSessionStatus(request);
  if (pathname === "/login") {
    return authenticated
      ? NextResponse.redirect(new URL("/dashboard", request.url))
      : NextResponse.next();
  }

  if (authenticated) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  if (unavailable) loginUrl.searchParams.set("authError", "unavailable");
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    "/login",
    "/dashboard/:path*",
    "/dispatch/:path*",
    "/map/:path*",
    "/georoute/:path*",
    "/geotrust/:path*",
    "/infrastructure/:path*",
    "/settings/:path*",
    "/hazards/:path*",
    "/verification/:path*",
  ],
};
