import { BackLink } from "@/app/components/navigation/BackLink";

export const metadata = {
  title: "About | UPSC Practice Portal",
  description: "About the UPSC Practice Portal",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">About</h1>
      <p className="mt-4 text-slate-600 leading-relaxed">
        UPSC Practice Portal helps you prepare with structured learning paths,
        topic-wise practice, and timed mock tests. Progress is available when
        you sign in.
      </p>
      <p className="mt-6">
        <BackLink href="/" label="Back to home" block />
      </p>
    </div>
  );
}
