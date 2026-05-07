import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Upstage AX | 접속 인증",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center justify-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-upstage-500 text-sm font-bold text-white">
            U
          </div>
          <div className="text-base font-semibold text-navy-900">
            Upstage AX Live Demo
          </div>
        </div>

        <div className="rounded-2xl border border-navy-100 bg-white p-7 shadow-[0_2px_12px_rgba(26,33,56,0.06)]">
          <h1 className="text-lg font-bold text-navy-900">접속 인증</h1>
          <p className="mt-1 text-xs text-navy-500">
            본 데모는 사전 승인된 분께만 공개됩니다. 비밀번호를 입력하세요.
          </p>

          <Suspense fallback={<div className="mt-5 text-xs text-navy-400">로딩…</div>}>
            <LoginForm />
          </Suspense>
        </div>

        <div className="mt-5 text-center text-[11px] text-navy-400">
          © Upstage AX Academy
        </div>
      </div>
    </main>
  );
}
