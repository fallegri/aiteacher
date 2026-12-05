import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 p-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          AITeacher
        </h1>
        <p className="mt-3 text-lg text-slate-600">
          Sistema de revisión formativa de proyectos académicos
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <Link
          href="/login"
          className="rounded-lg bg-slate-900 px-6 py-3 text-center font-medium text-white transition hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          Iniciar sesión
        </Link>
        <Link
          href="/registro"
          className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-center font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
        >
          Crear cuenta
        </Link>
      </div>

      <p className="max-w-md text-center text-sm text-slate-500">
        Presenta tu proyecto, recibe retroalimentación socrática del revisor de
        IA y itera hasta alcanzar el umbral. Sin límite de intentos.
      </p>
    </main>
  );
}
