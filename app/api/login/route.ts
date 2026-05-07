import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  const { password } = await req.json().catch(() => ({ password: "" }));
  const expected = process.env.ACCESS_PASSWORD;

  if (!expected) {
    return NextResponse.json(
      { ok: false, error: "ACCESS_PASSWORD 미설정 (서버 환경변수 확인)" },
      { status: 500 },
    );
  }

  if (typeof password !== "string" || password !== expected) {
    return NextResponse.json(
      { ok: false, error: "비밀번호가 일치하지 않습니다." },
      { status: 401 },
    );
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("ax_session", hashPassword(expected), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 24h
  });
  return res;
}
