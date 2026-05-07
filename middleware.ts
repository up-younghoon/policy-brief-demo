import { NextRequest, NextResponse } from "next/server";

/**
 * 사이트 전체 비밀번호 게이트.
 * - ACCESS_PASSWORD 환경변수와 일치하는 ax_session 쿠키가 있어야 통과
 * - /login, /api/login 은 항상 통과
 * - ACCESS_PASSWORD 미설정 시 게이트 비활성 (개발 편의)
 */
export function middleware(req: NextRequest) {
  const password = process.env.ACCESS_PASSWORD;
  if (!password) return NextResponse.next();

  const { pathname } = req.nextUrl;

  // 로그인 페이지·로그인 API·정적 자원은 통과
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/api/login") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico"
  ) {
    return NextResponse.next();
  }

  const session = req.cookies.get("ax_session")?.value;
  if (session && session === hash(password)) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("from", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

/** 쿠키에 raw 비밀번호 대신 해시값을 저장 (Edge 호환 단순 해시) */
function hash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}
