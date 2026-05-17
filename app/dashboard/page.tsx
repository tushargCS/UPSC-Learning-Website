import Link from "next/link";
import { auth } from "@/lib/auth";

export const metadata = {
  title: "Dashboard · UPSC Practice Portal",
};

export default async function DashboardPage() {
  const session = await auth();
  const label = session?.user?.name?.trim() || session?.user?.email || "Learner";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold text-slate-900">Dashboard</h1>
      <p className="mt-3 text-slate-600">
        Signed in as <span className="font-medium text-slate-800">{label}</span>
        {session?.user?.email ? (
          <span className="text-slate-500"> ({session.user.email})</span>
        ) : null}
      </p>
      <p className="mt-6 text-sm text-slate-600">
        Your practice and test attempts are stored for progress tracking. Open the home page to
        continue learning.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
      >
        Go to home
      </Link>
    </div>
  );
}
