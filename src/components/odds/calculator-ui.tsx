"use client";

import type { ReactNode } from "react";
import { BookOpen, CircleAlert, RotateCcw } from "lucide-react";
import { type OddsFormat, type OddsInput } from "@/lib/odds/calculations";

export type OddsFieldValue = { format: OddsFormat; value: string };
export type CalculatorResult = {
  label: string;
  value: string;
  metrics: { label: string; value: string }[];
  formula: string;
  explanation: string;
};

export const formatNumber = (value: number, digits = 2) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(value);
export const percent = (value: number) => `${formatNumber(value * 100)}%`;
export const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
export const american = (value: number) => `${value > 0 ? "+" : ""}${formatNumber(value)}`;

export function parseNumber(value: string, label: string) {
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value.trim())) throw new RangeError(`${label} must be a number.`);
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) throw new RangeError(`${label} must be finite.`);
  return parsed;
}

export function parseOdds(field: OddsFieldValue): OddsInput {
  if (field.format === "fractional") {
    const match = field.value.trim().match(/^(\d+)\s*\/\s*(\d+)$/);
    if (!match) throw new RangeError("Enter fractional odds as two whole numbers, such as 5/2.");
    return { format: "fractional", numerator: Number(match[1]), denominator: Number(match[2]) };
  }
  return { format: field.format, value: parseNumber(field.value, "Odds") };
}

export function NumberField({ id, label, value, onChange, suffix, prefix, hint }: {
  id: string; label: string; value: string; onChange: (value: string) => void; suffix?: string; prefix?: string; hint?: string;
}) {
  return (
    <div className="calc-field">
      <label htmlFor={id}>{label}</label>
      <div className="calc-input-wrap">
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} type="text" inputMode="decimal" value={value} onChange={(event) => onChange(event.target.value)}
          autoComplete="off" aria-describedby={hint ? `${id}-hint` : undefined} />
        {suffix && <span aria-hidden="true">{suffix}</span>}
      </div>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}

export function OddsField({ id, value, onChange, label = "Odds" }: {
  id: string; value: OddsFieldValue; onChange: (value: OddsFieldValue) => void; label?: string;
}) {
  const defaults: Record<OddsFormat, string> = { american: "-110", decimal: "1.91", fractional: "5/6" };
  return (
    <div className="odds-field">
      <div className="calc-field">
        <label htmlFor={`${id}-format`}>{label} format</label>
        <select id={`${id}-format`} value={value.format} onChange={(event) => {
          const format = event.target.value as OddsFormat;
          onChange({ format, value: defaults[format] });
        }}>
          <option value="american">American</option>
          <option value="decimal">Decimal</option>
          <option value="fractional">Fractional</option>
        </select>
      </div>
      <div className="calc-field">
        <label htmlFor={`${id}-value`}>{label}</label>
        <div className="calc-input-wrap">
          <input id={`${id}-value`} type="text" inputMode={value.format === "fractional" ? "text" : "decimal"}
            value={value.value} onChange={(event) => onChange({ ...value, value: event.target.value })} autoComplete="off" />
        </div>
      </div>
    </div>
  );
}

export function CalculatorPanel({ title, description, children, calculate, onReset }: {
  title: string; description: string; children: ReactNode; calculate: () => CalculatorResult; onReset: () => void;
}) {
  let result: CalculatorResult | undefined;
  let error: string | undefined;
  try {
    result = calculate();
  } catch (cause) {
    error = cause instanceof Error ? cause.message : "Check the inputs and try again.";
  }
  return (
    <>
      <div className="calculator-grid">
        <section className="calculator-inputs">
          <div className="calc-panel-heading">
            <div><div className="section-eyebrow">INPUTS</div><h2>{title}</h2></div>
            <button type="button" className="reset-button" onClick={onReset}><RotateCcw size={15} /> Reset</button>
          </div>
          <p className="calc-description">{description}</p>
          <div className="calc-fields">{children}</div>
        </section>
        <section className="calculator-output" aria-label="Calculation results" aria-live="polite">
          <div className="output-eyebrow"><span /> CALCULATION RESULT</div>
          {result ? (
            <>
              <div className="output-main"><span>{result.label}</span><strong>{result.value}</strong></div>
              <div className="output-metrics">
                {result.metrics.map((metric) => <div key={metric.label}><span>{metric.label}</span><b>{metric.value}</b></div>)}
              </div>
            </>
          ) : (
            <div className="calc-error" role="alert"><CircleAlert size={20} /><span>{error}</span></div>
          )}
        </section>
      </div>
      {result && (
        <section className="formula-panel">
          <span className="formula-icon"><BookOpen size={21} /></span>
          <div><h3>How it’s calculated</h3><code>{result.formula}</code><p>{result.explanation}</p></div>
        </section>
      )}
    </>
  );
}
