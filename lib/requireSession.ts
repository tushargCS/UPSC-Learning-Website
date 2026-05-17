import "server-only";
import { auth } from "@/lib/auth";
import { prisma } from "@/db/prisma";
import { forbidden, unauthorized } from "@/lib/errors";
import { isAdminRole } from "@/lib/userRole";

/** Requires a signed-in user; throws AppError if missing. */
export async function requireSession(): Promise<{ userId: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    throw unauthorized();
  }
  return { userId: session.user.id };
}

/** Requires an admin user (session + DB role); throws AppError if not allowed. */
export async function requireLearnAdmin(): Promise<{ userId: string }> {
  const { userId } = await requireSession();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!isAdminRole(user?.role)) {
    throw forbidden();
  }
  return { userId };
}
