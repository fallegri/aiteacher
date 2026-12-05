import Link from "next/link";

export default function PendientePage() {
  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
          <svg className="h-6 w-6 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <h1 className="text-xl font-bold text-slate-900">
          Cuenta pendiente de aprobación
        </h1>

        <p className="mt-3 text-slate-600">
          Tu registro está en revisión. Según tu rol, la aprobación corresponde a:
        </p>

        <ul className="mt-4 space-y-2 text-left text-sm text-slate-700">
          <li className="rounded-lg bg-slate-100 px-4 py-2">
            <strong>Estudiante</strong> — el docente de la materia aprueba
          </li>
          <li className="rounded-lg bg-slate-100 px-4 py-2">
            <strong>Docente</strong> — el admin de tu institución aprueba
          </li>
          <li className="rounded-lg bg-slate-100 px-4 py-2">
            <strong>Admin</strong> — el super admin de la plataforma aprueba
          </li>
        </ul>

        <p className="mt-4 text-sm text-slate-500">
          Recibirás acceso en cuanto tu aprobador revise la solicitud. Vuelve a
          intentar más tarde.
        </p>

        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-medium text-slate-900 underline"
        >
          Volver a iniciar sesión
        </Link>
      </div>
    </main>
  );
}
