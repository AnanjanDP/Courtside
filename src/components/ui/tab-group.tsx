"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";

type TabItem = { id: string; label: string; content: ReactNode };

export function TabGroup({ label, items }: { label: string; items: TabItem[] }) {
  const prefix = useId();
  const [selected, setSelected] = useState(items[0]?.id);
  const active = items.some((item) => item.id === selected) ? selected : items[0]?.id;
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = event.key === "ArrowRight" ? (index + 1) % items.length
      : event.key === "ArrowLeft" ? (index + items.length - 1) % items.length
      : event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : -1;
    if (next < 0) return;
    event.preventDefault();
    setSelected(items[next].id);
    document.getElementById(`${prefix}-tab-${items[next].id}`)?.focus();
  }
  return <div className="detail-tabs">
    <div className="detail-tab-list" role="tablist" aria-label={label}>
      {items.map((item, index) => <button key={item.id} type="button" role="tab" id={`${prefix}-tab-${item.id}`}
        aria-selected={active === item.id} aria-controls={`${prefix}-panel-${item.id}`} tabIndex={active === item.id ? 0 : -1}
        onClick={() => setSelected(item.id)} onKeyDown={(event) => handleKey(event, index)}>{item.label}</button>)}
    </div>
    {items.map((item) => <div key={item.id} role="tabpanel" id={`${prefix}-panel-${item.id}`}
      aria-labelledby={`${prefix}-tab-${item.id}`} hidden={active !== item.id} tabIndex={0}>{item.content}</div>)}
  </div>;
}
