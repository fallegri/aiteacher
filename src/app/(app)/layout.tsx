import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { Spinner } from "@/components/spinner";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Nav />
      <div className="mx-auto max-w-5xl px-4 py-8">
        <Suspense fallback={<Spinner />}>{children}</Suspense>
      </div>
    </div>
  );
}
