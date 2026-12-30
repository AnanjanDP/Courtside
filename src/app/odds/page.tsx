import type { Metadata } from "next";
import { Calculators } from "@/components/odds/calculators";
import Link from "next/link";

export const metadata: Metadata = { title: "Odds calculator" };

export default function OddsPage() {
  return (
    <div className="page-container dashboard odds-page">
      <div className="dashboard-heading">
        <div>
          <div className="section-eyebrow"><span className="eyebrow-line" /> ANALYTICS TOOLS</div>
          <h1>Odds calculator</h1>
          <p>Convert prices and explore probability, returns, and market margins.</p>
        </div>
        <span className="local-badge"><span className="status-dot" /> Local calculations</span>
      </div>
      <Link href="/markets" className="all-scores-link">Explore NBA market odds →</Link>
      <Calculators />
    </div>
  );
}
