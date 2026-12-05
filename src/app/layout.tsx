import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AITeacher — Revisión Formativa",
  description: "Sistema de revisión formativa de proyectos académicos",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
