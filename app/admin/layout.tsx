import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminSubjectProvider } from "@/app/admin/AdminSubjectProvider";
import { auth } from "@/lib/auth";
import { prisma } from "@/db/prisma";
import { isAdminRole } from "@/lib/userRole";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?redirect=/admin");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true },
  });

  if (!isAdminRole(user?.role)) {
    redirect("/");
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center bg-zinc-50 text-sm text-zinc-500">
          Loading admin…
        </div>
      }
    >
      <AdminSubjectProvider>{children}</AdminSubjectProvider>
    </Suspense>
  );
}
