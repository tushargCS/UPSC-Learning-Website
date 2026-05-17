import { BackLink } from "@/app/components/navigation/BackLink";

export const metadata = {
  title: "Contact | UPSC Practice Portal",
  description: "Contact UPSC Practice Portal",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Contact</h1>
      <p className="mt-4 text-slate-600 leading-relaxed">
        For questions or feedback about the portal, reach out through the channels
        you use to host this project (for example your repository or team inbox).
      </p>
      <p className="mt-6">
        <BackLink href="/" label="Back to home" block />
      </p>
    </div>
  );
}
