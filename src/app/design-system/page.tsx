import Link from "next/link";
import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export const metadata: Metadata = { title: "Design system" };

const colors = [
  { name: "Ink", value: "#142436" },
  { name: "Orange", value: "#f47a3d" },
  { name: "Canvas", value: "#f5f4ef" },
  { name: "Surface", value: "#ffffff" },
  { name: "Muted text", value: "#536476" },
];

export default function DesignSystem() {
  return (
    <div className="page-container">
      <div className="page-kicker"><Link href="/">Workspace</Link><span className="kicker-divider">/</span><strong>Design system</strong></div>
      <section className="system-panel">
        <div className="section-eyebrow">FOUNDATION</div>
        <h1>Design system</h1>
        <p>Shared visual rules and reusable components for a consistent Courtside experience.</p>
      </section>
      <div className="system-grid">
        <Card>
          <CardHeader><h2 className="text-xl font-bold">Colour palette</h2></CardHeader>
          <CardContent>
            <div className="swatches">{colors.map((color) => <span key={color.name} style={{ background: color.value }} title={`${color.name} ${color.value}`} />)}</div>
            <ul className="space-y-1 text-sm text-muted-foreground">
              {colors.map((color) => <li key={color.name}>{color.name} · {color.value}</li>)}
            </ul>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><h2 className="text-xl font-bold">Typography</h2></CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tracking-tight">Courtside</div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Segoe UI with Arial and system fallbacks. Bold headings use tight tracking. Body text stays readable at smaller sizes.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><h2 className="text-xl font-bold">Components</h2></CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild size="sm"><Link href="/">Overview</Link></Button>
              <Button asChild variant="outline" size="sm"><Link href="/scores">Scores</Link></Button>
              <Badge variant="secondary">Planned</Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Buttons, badges, and cards share semantic tokens and keyboard focus styles.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
