import { NextRequest, NextResponse } from "next/server";
import { requireAuth, hasRoleInInstitucion, forbidden, notFound } from "@/lib/session";
import { getInstitucion, suspenderInstitucion } from "@/services/institucion.service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const { id } = await params;

  // super_admin or admin of this institution
  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  const esAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "admin", id);
  if (!esSuperAdmin && !esAdmin) return forbidden();

  const inst = await getInstitucion(id);
  if (!inst) return notFound("Institución");

  return NextResponse.json({ institucion: inst });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req);
  if (!auth.ok) return auth.response;

  const esSuperAdmin = await hasRoleInInstitucion(auth.ctx.usuarioId, "super_admin");
  if (!esSuperAdmin) return forbidden();

  const { id } = await params;
  const inst = await suspenderInstitucion(id, auth.ctx.usuarioId);
  if (!inst) return notFound("Institución");

  return NextResponse.json({ ok: true, institucion: inst });
}
