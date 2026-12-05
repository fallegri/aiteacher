"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { Suspense } from "react";

const LINKS = [
  { href: "/panel", label: "Inicio" },
  { href: "/grupos", label: "Grupos" },
  { href: "/entregas", label: "Entregas" },
  { href: "/configuracion-ia", label: "IA" },
];

function NavInner() {
  const router = useRouter();
  const pathname = usePathname();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  }

  return (
    <nav className="border-b border-slate-200 bg-white px-4 py-3">
      <div className="mx-auto flex max-w-5xl items-center justify-between">
        <Link href="/panel" className="text-sm font-bold text-slate-900">
          AITeacher
        </Link>
        <div className="flex items-center gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                pathname.startsWith(l.href)
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <button
            onClick={logout}
            className="ml-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Salir
          </button>
        </div>
      </div>
    </nav>
  );
}

export function Nav() {
  return (
    <Suspense
      fallback={
        <nav className="border-b border-slate-200 bg-white px-4 py-3">
          <div className="mx-auto max-w-5xl">
            <span className="text-sm font-bold text-slate-900">AITeacher</span>
          </div>
        </nav>
      }
    >
      <NavInner />
    </Suspense>
  );
}
