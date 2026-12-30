import Link from "next/link";
import { Brand } from "@/components/brand";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand"><Brand /><span>NBA analytics workspace</span></div>
        <div className="footer-links">
          <Link href="/design-system">Design system</Link>
          <Link href="/developers">Developers</Link>
          <span>Demo workspace</span>
        </div>
      </div>
    </footer>
  );
}
