// app/unauthorized/page.tsx
import Link from "next/link";

export default function UnauthorizedPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl bg-white shadow-sm border border-neutral-200 p-6">
        <h1 className="text-xl font-semibold text-neutral-900">No autorizado</h1>
        <p className="mt-2 text-sm text-neutral-600">
          No tienes permisos para acceder a esta sección.
        </p>

        <div className="mt-6 flex gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
          >
            Volver al dashboard
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50"
          >
            Ir a login
          </Link>
        </div>
      </div>
    </main>
  );
}
