"use client";

import { useState } from "react";
import { ArrowLeftRight, BarChart3, Coins, Gauge, Layers3, Percent, Plus, Sigma, X } from "lucide-react";
import {
  calculateExpectedValue, calculateMargin, calculateParlay, calculatePayout, convertOdds,
  decimalToAmerican, impliedProbability, toDecimal,
} from "@/lib/odds/calculations";
import {
  american, CalculatorPanel, formatNumber, money, NumberField, OddsField, parseNumber, parseOdds, percent,
  type OddsFieldValue,
} from "@/components/odds/calculator-ui";

const tools = [
  { id: "converter", label: "Converter", icon: ArrowLeftRight },
  { id: "probability", label: "Probability", icon: Percent },
  { id: "parlay", label: "Parlay", icon: Layers3 },
  { id: "ev", label: "Expected value", icon: Sigma },
  { id: "payout", label: "Payout", icon: Coins },
  { id: "margin", label: "Margin", icon: BarChart3 },
] as const;
type Tool = typeof tools[number]["id"];
const initialOdds: OddsFieldValue = { format: "american", value: "-110" };

function Converter() {
  const [odds, setOdds] = useState(initialOdds);
  return (
    <CalculatorPanel title="Odds converter" description="Convert a price between the three common odds formats."
      onReset={() => setOdds(initialOdds)} calculate={() => {
        const result = convertOdds(parseOdds(odds));
        return {
          label: "Decimal odds", value: formatNumber(result.decimal, 4),
          metrics: [
            { label: "American", value: american(result.american) },
            { label: "Fractional", value: `${result.fractional.numerator}/${result.fractional.denominator}` },
            { label: "Implied probability", value: percent(result.probability) },
          ],
          formula: "Decimal = 1 + profit per unit stake",
          explanation: "Positive American odds divide by 100. Negative odds use 100 divided by their absolute value. Fractions are shown with a denominator up to 1,000.",
        };
      }}>
      <OddsField id="convert" value={odds} onChange={setOdds} />
    </CalculatorPanel>
  );
}

function Probability() {
  const [odds, setOdds] = useState<OddsFieldValue>({ format: "decimal", value: "2.50" });
  return (
    <CalculatorPanel title="Implied probability" description="Find the break-even probability represented by an odds price."
      onReset={() => setOdds({ format: "decimal", value: "2.50" })} calculate={() => {
        const decimal = toDecimal(parseOdds(odds));
        const probability = impliedProbability(decimal);
        return {
          label: "Implied probability", value: percent(probability),
          metrics: [{ label: "Complement", value: percent(1 - probability) }, { label: "Decimal odds", value: formatNumber(decimal, 4) }, { label: "American odds", value: american(decimalToAmerican(decimal)) }],
          formula: "Implied probability = 1 ÷ decimal odds",
          explanation: "This is the break-even rate for the quoted price. A bookmaker’s margin can make implied probabilities across outcomes sum to more than 100%.",
        };
      }}>
      <OddsField id="probability" value={odds} onChange={setOdds} />
    </CalculatorPanel>
  );
}

function OddsList({ values, onChange, kind }: { values: string[]; onChange: (values: string[]) => void; kind: "Leg" | "Outcome" }) {
  return (
    <div className="odds-list">
      {values.map((value, index) => (
        <div className="odds-list-row" key={index}>
          <NumberField id={`${kind}-${index}`} label={`${kind} ${index + 1} · decimal odds`} value={value}
            onChange={(next) => onChange(values.map((item, i) => i === index ? next : item))} />
          {values.length > 2 && <button type="button" className="remove-field" aria-label={`Remove ${kind.toLowerCase()} ${index + 1}`} onClick={() => onChange(values.filter((_, i) => i !== index))}><X size={17} /></button>}
        </div>
      ))}
      <button type="button" className="add-field" disabled={values.length >= 10} onClick={() => onChange([...values, "2.00"])}>
        <Plus size={16} /> Add {kind.toLowerCase()}
      </button>
    </div>
  );
}

function decimalList(values: string[]) {
  return values.map((value, index) => parseNumber(value, `Price ${index + 1}`));
}

function Parlay() {
  const [legs, setLegs] = useState(["1.80", "2.10"]);
  const [stake, setStake] = useState("50");
  return (
    <CalculatorPanel title="Parlay calculator" description="Combine decimal prices for independent legs and calculate a potential return."
      onReset={() => { setLegs(["1.80", "2.10"]); setStake("50"); }} calculate={() => {
        const result = calculateParlay(parseNumber(stake, "Stake"), decimalList(legs));
        return {
          label: "Combined decimal odds", value: formatNumber(result.combinedOdds, 4),
          metrics: [{ label: "Potential return", value: money(result.totalReturn) }, { label: "Potential profit", value: money(result.profit) }, { label: "Implied probability", value: percent(result.probability) }],
          formula: "Combined odds = leg 1 × leg 2 × …",
          explanation: "Return equals stake multiplied by combined odds. The simple product assumes independent outcomes and does not account for correlated legs or special settlement rules.",
        };
      }}>
      <OddsList kind="Leg" values={legs} onChange={setLegs} />
      <NumberField id="parlay-stake" label="Stake" value={stake} onChange={setStake} prefix="$" suffix="USD" />
    </CalculatorPanel>
  );
}

function ExpectedValue() {
  const [odds, setOdds] = useState<OddsFieldValue>({ format: "decimal", value: "1.91" });
  const [stake, setStake] = useState("100");
  const [probability, setProbability] = useState("55");
  return (
    <CalculatorPanel title="Expected value" description="Estimate the long-run net value using your own probability estimate."
      onReset={() => { setOdds({ format: "decimal", value: "1.91" }); setStake("100"); setProbability("55"); }} calculate={() => {
        const result = calculateExpectedValue(parseNumber(stake, "Stake"), toDecimal(parseOdds(odds)), parseNumber(probability, "Estimated probability") / 100);
        return {
          label: "Expected net value", value: money(result.expectedValue),
          metrics: [{ label: "Expected ROI", value: percent(result.expectedRoi) }, { label: "Break-even probability", value: percent(result.breakEvenProbability) }],
          formula: "EV = stake × (estimated probability × decimal odds − 1)",
          explanation: "Expected value is an average across repeated comparable outcomes. It depends on the probability estimate entered and does not predict an individual result.",
        };
      }}>
      <OddsField id="ev-odds" value={odds} onChange={setOdds} />
      <NumberField id="ev-stake" label="Stake" value={stake} onChange={setStake} prefix="$" suffix="USD" />
      <NumberField id="ev-probability" label="Estimated probability" value={probability} onChange={setProbability} suffix="%" hint="Enter a value from 0 to 100." />
    </CalculatorPanel>
  );
}

function Payout() {
  const [odds, setOdds] = useState(initialOdds);
  const [stake, setStake] = useState("100");
  return (
    <CalculatorPanel title="Payout calculator" description="Separate the original stake, potential profit, and total return."
      onReset={() => { setOdds(initialOdds); setStake("100"); }} calculate={() => {
        const result = calculatePayout(parseNumber(stake, "Stake"), toDecimal(parseOdds(odds)));
        return {
          label: "Potential total return", value: money(result.totalReturn),
          metrics: [{ label: "Stake", value: money(result.stake) }, { label: "Potential profit", value: money(result.profit) }],
          formula: "Return = stake × decimal odds",
          explanation: "Potential profit is the total return less the original stake. The return assumes the selection wins and excludes fees or adjustments.",
        };
      }}>
      <OddsField id="payout-odds" value={odds} onChange={setOdds} />
      <NumberField id="payout-stake" label="Stake" value={stake} onChange={setStake} prefix="$" suffix="USD" />
    </CalculatorPanel>
  );
}

function Margin() {
  const [outcomes, setOutcomes] = useState(["1.91", "1.91"]);
  return (
    <CalculatorPanel title="Bookmaker margin" description="Measure the overround across all mutually exclusive market outcomes."
      onReset={() => setOutcomes(["1.91", "1.91"])} calculate={() => {
        const result = calculateMargin(decimalList(outcomes));
        return {
          label: "Overround", value: percent(result.overround),
          metrics: [{ label: "Total implied probability", value: percent(result.totalProbability) }, ...result.noVigProbabilities.map((value, index) => ({ label: `Outcome ${index + 1} · no-vig`, value: percent(value) }))],
          formula: "Overround = sum of implied probabilities − 1",
          explanation: "Each no-vig probability is its implied probability divided by the total. A negative overround indicates an underround. Include every mutually exclusive outcome for the market.",
        };
      }}>
      <OddsList kind="Outcome" values={outcomes} onChange={setOutcomes} />
    </CalculatorPanel>
  );
}

export function Calculators() {
  const [tool, setTool] = useState<Tool>("converter");
  return (
    <div className="calculator-workspace">
      <div className="calculator-tabs" role="group" aria-label="Calculator tools">
        {tools.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" aria-pressed={tool === id} className={tool === id ? "active" : ""} onClick={() => setTool(id)}>
            <Icon size={17} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      <div hidden={tool !== "converter"}><Converter /></div>
      <div hidden={tool !== "probability"}><Probability /></div>
      <div hidden={tool !== "parlay"}><Parlay /></div>
      <div hidden={tool !== "ev"}><ExpectedValue /></div>
      <div hidden={tool !== "payout"}><Payout /></div>
      <div hidden={tool !== "margin"}><Margin /></div>
      <div className="calculator-disclaimer"><Gauge size={15} /> Calculations are informational. Results use the inputs you provide.</div>
    </div>
  );
}
