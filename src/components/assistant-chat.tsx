"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowUp, Bot, MessageSquareText, RotateCcw } from "lucide-react";
import type { AssistantAnswer, ChatMessage, Source } from "@/lib/assistant/contracts";

type Entry = ChatMessage & { sources?: Source[] };
const examples = [
  "Compare Luka Doncic and Shai Gilgeous-Alexander over their last five games.",
  "Summarise the live NBA games right now.",
  "How are the Boston Celtics performing this season?",
];

export function AssistantChat() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const messagesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = messagesRef.current;
    if (panel) panel.scrollTop = panel.scrollHeight;
  }, [entries, pending, error]);

  async function ask(question: string) {
    const content = question.trim();
    if (!content || pending) return;
    const next: Entry[] = [...entries, { role: "user", content }];
    setEntries(next);
    setDraft("");
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-11).map(({ role, content }) => ({ role, content: content.slice(0, 6000) })) }),
      });
      const result = await response.json() as AssistantAnswer & { error?: string };
      if (!response.ok) throw new Error(result.error || "The assistant is unavailable.");
      setEntries([...next, { role: "assistant", content: result.answer, sources: result.sources }]);
    } catch (failure) {
      setEntries(entries);
      setDraft(content);
      setError(failure instanceof Error ? failure.message : "The assistant is unavailable.");
    } finally { setPending(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void ask(draft);
  }

  return (
    <div className="page-container assistant-page">
      <header className="assistant-heading">
        <div className="assistant-icon"><Bot size={25} aria-hidden /></div>
        <div><p className="assistant-eyebrow">COURTSIDE INTELLIGENCE</p><h1>Basketball assistant</h1>
          <p>Ask about games, players and team performance using Courtside data.</p></div>
      </header>
      <section className="assistant-panel" aria-label="Basketball assistant conversation">
        <div className="assistant-panel-header"><span><MessageSquareText size={18} aria-hidden /> Analyst chat</span>
          {entries.length > 0 && <button type="button" disabled={pending} onClick={() => { setEntries([]); setError(""); }}><RotateCcw size={15} aria-hidden /> New chat</button>}
        </div>
        <div className="assistant-messages" ref={messagesRef} aria-live="polite" aria-busy={pending}>
          {!entries.length && <div className="assistant-welcome"><h2>What would you like to explore?</h2>
            <p>Try a question to get started.</p>
            <div className="assistant-examples">{examples.map((example) =>
              <button type="button" key={example} onClick={() => void ask(example)}>{example}</button>)}</div>
          </div>}
          {entries.map((entry, index) => <article className={"assistant-message " + entry.role} key={index}>
            <strong>{entry.role === "user" ? "You" : "Courtside assistant"}</strong>
            <p>{entry.content}</p>
            {!!entry.sources?.length && <div className="assistant-sources"><span>Data sources</span>
              {entry.sources.map((source) => <a key={source.href} href={source.href}>{source.label}</a>)}</div>}
          </article>)}
          {pending && <p className="assistant-working">Retrieving and analysing Courtside data…</p>}
          {error && <p className="assistant-error" role="alert">{error}</p>}
        </div>
        <form className="assistant-form" onSubmit={submit}>
          <label className="sr-only" htmlFor="assistant-question">Your basketball question</label>
          <textarea id="assistant-question" value={draft} onChange={(event) => setDraft(event.target.value)}
            maxLength={6000} rows={2} placeholder="Ask a basketball question…" disabled={pending} />
          <button type="submit" disabled={pending || !draft.trim()} aria-label="Send question"><ArrowUp size={20} /></button>
        </form>
        <p className="assistant-note">Questions and retrieved data are sent to the configured Ollama instance. Verify important statistics against the linked sources.</p>
      </section>
    </div>
  );
}
