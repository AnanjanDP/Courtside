import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { workspaceModules } from "@/lib/workspace";
import { Button } from "@/components/ui/button";

export function generateStaticParams() {
  return workspaceModules.map(({ slug }) => ({ section: slug }));
}

export default async function ModulePage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  const productArea = workspaceModules.find((item) => item.slug === section);
  if (!productArea) notFound();
  const Icon = productArea.icon;
  return (
    <div className="page-container">
      <div className="page-kicker"><Link href="/">Workspace</Link><span className="kicker-divider">/</span><strong>{productArea.title}</strong></div>
      <section className="detail-panel">
        <span className={`module-icon tone-${productArea.tone}`}><Icon size={24} /></span>
        <div className="section-eyebrow">PRODUCT AREA</div>
        <h1>{productArea.title}</h1>
        <p>{productArea.description}</p>
        <div className="detail-note"><span className="planned-badge">Planned</span> This module is reserved for a later phase. The shared application layout is ready.</div>
        <Button asChild variant="outline"><Link href="/"><ArrowLeft size={16} /> Back to overview</Link></Button>
      </section>
    </div>
  );
}
