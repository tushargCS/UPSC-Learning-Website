import Link from "next/link";
import { BACK_BUTTON_BLOCK_CLASS, BACK_BUTTON_CLASS } from "@/app/components/auth/AuthBackButton";

type Props = {
  href: string;
  label?: string;
  block?: boolean;
};

/** Server-friendly back link matching `AuthBackButton` styles. */
export function BackLink({ href, label = "Back", block = false }: Props) {
  return (
    <Link href={href} className={block ? BACK_BUTTON_BLOCK_CLASS : BACK_BUTTON_CLASS}>
      {label}
    </Link>
  );
}
