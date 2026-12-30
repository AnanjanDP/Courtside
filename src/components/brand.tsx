import Link from "next/link";
import { Basketball } from "lucide-react";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Courtside home">
      <span className="brand-mark"><Basketball size={25} strokeWidth={1.8} aria-hidden="true" /></span>
      <span>Courtside<span className="brand-period">.</span></span>
    </Link>
  );
}
