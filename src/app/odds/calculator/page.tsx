import type { Metadata } from "next";
import { Calculators } from "@/components/odds/calculators";
import Link from "next/link";

export const metadata: Metadata = { title: "Odds calculator" };

export default function OddsCalculatorPage() {
  return (
    <div className="page-container dashboard odds-page">
      <Link href="/odds" className="back-link">← NBA odds analysis</Link>
      <div className="dashboard-heading">
        <div>
          <div className="section-eyebrow"><span className="eyebrow-line" /> ANALYTICS TOOLS</div>
          <h1>Odds calculator</h1>
          <p>Convert prices and explore probability, returns, and market margins.</p>
        </div>
        <span className="local-badge"><span className="status-dot" /> Local calculations</span>
      </div>
      <Calculators />
    </div>
  );
}
