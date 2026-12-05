import Link from "next/link";

export default function PendientePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl shadow-black/40 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 ring-1 ring-amber-500/30">
          <svg className="h-6 w-6 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <h1 className="text-lg font-bold text-white">Cuenta pendiente de aprobación</h1>
        <p className="mt-2 text-sm text-slate-400">
          Tu registro está en revisión. Según tu rol, la aprobación corresponde a:
        </p>

        <ul className="mt-5 space-y-2 text-left">
          {[
            { rol: "Estudiante", quien: "el docente de la materia" },
            { rol: "Docente", quien: "el admin de tu institución" },
            { rol: "Admin", quien: "el super admin de la plataforma" },
          ].map((item) => (
            <li key={item.rol}
              className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5">
              <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-indigo-400" />
              <span className="text-sm text-slate-300">
                <span className="font-medium text-white">{item.rol}</span>
                {" "}— {item.quien}
              </span>
            </li>
          ))}
        </ul>

        <p className="mt-5 text-xs text-slate-500">
          Vuelve a intentar iniciar sesión cuando tu aprobador haya revisado la solicitud.
        </p>

        <Link href="/login"
          className="mt-6 inline-block text-sm font-medium text-indigo-400 hover:text-indigo-300 transition">
          ← Volver al login
        </Link>
      </div>
    </main>
  );
}
