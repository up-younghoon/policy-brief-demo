import { Suspense } from "react";
import { DemoClient } from "./DemoClient";

export default function DemoPage() {
  return (
    <Suspense fallback={<div className="p-10 text-sm text-navy-500">로딩…</div>}>
      <DemoClient />
    </Suspense>
  );
}
