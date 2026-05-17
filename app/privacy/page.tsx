import { BackLink } from "@/app/components/navigation/BackLink";

export const metadata = {
  title: "Privacy | UPSC Practice Portal",
  description: "Privacy information for UPSC Practice Portal",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Privacy</h1>
      <p className="mt-4 text-slate-600 leading-relaxed">
        When you create an account, we store your credentials and practice-related
        activity to show progress and performance. We use standard session cookies
        for sign-in. Review your deployment&apos;s data handling to meet any
        compliance needs for your region.
      </p>
      <p className="mt-6">
        <BackLink href="/" label="Back to home" block />
      </p>
    </div>
  );
}
