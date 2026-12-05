import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-10 bg-slate-950 p-8">
      {/* Logo / nombre */}
      <div className="text-center">
        <div className="mb-4 inline-flex items-center justify-center rounded-2xl bg-indigo-600/20 p-4 ring-1 ring-indigo-500/30">
          <svg className="h-10 w-10 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
          </svg>
        </div>
        <h1 className="text-5xl font-bold tracking-tight text-white">
          AITeacher
        </h1>
        <p className="mt-3 text-lg text-slate-400">
          Revisión formativa de proyectos académicos
        </p>
      </div>

      {/* Descripción */}
      <p className="max-w-sm text-center text-sm text-slate-500">
        Presenta tu proyecto, recibe retroalimentación socrática y itera hasta alcanzar el umbral.
        Sin límite de intentos.
      </p>

      {/* CTAs */}
      <div className="flex w-full max-w-xs flex-col gap-3">
        <Link
          href="/login"
          className="w-full rounded-xl bg-indigo-600 px-6 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-indigo-900/40 transition hover:bg-indigo-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
        >
          Iniciar sesión
        </Link>
        <Link
          href="/registro"
          className="w-full rounded-xl border border-slate-700 bg-slate-800/60 px-6 py-3 text-center text-sm font-semibold text-slate-300 backdrop-blur transition hover:bg-slate-700 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500"
        >
          Crear cuenta
        </Link>
      </div>

      {/* Features mínimas */}
      <div className="grid grid-cols-3 gap-4 text-center">
        {[
          { icon: "🎯", label: "Rúbrica explícita" },
          { icon: "🔄", label: "Iteraciones sin límite" },
          { icon: "🤖", label: "6 proveedores IA" },
        ].map((f) => (
          <div key={f.label} className="rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-4">
            <div className="text-2xl">{f.icon}</div>
            <p className="mt-1 text-xs text-slate-500">{f.label}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
