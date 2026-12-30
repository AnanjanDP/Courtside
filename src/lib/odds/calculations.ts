export type OddsFormat = "american" | "decimal" | "fractional";
export type Fraction = { numerator: number; denominator: number };
export type OddsInput =
  | { format: "american" | "decimal"; value: number }
  | ({ format: "fractional" } & Fraction);

function finite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new RangeError(`${label} must be a finite number.`);
  return value;
}

function positive(value: number, label: string): number {
  if (finite(value, label) <= 0) throw new RangeError(`${label} must be greater than zero.`);
  return value;
}

export function validateDecimalOdds(value: number): number {
  if (finite(value, "Decimal odds") <= 1) throw new RangeError("Decimal odds must be greater than 1.");
  return value;
}

export function americanToDecimal(value: number): number {
  if (Math.abs(finite(value, "American odds")) < 100) {
    throw new RangeError("American odds must be +100 or higher, or -100 or lower.");
  }
  return validateDecimalOdds(value > 0 ? 1 + value / 100 : 1 + 100 / Math.abs(value));
}

export function fractionalToDecimal({ numerator, denominator }: Fraction): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(denominator) || numerator <= 0 || denominator <= 0) {
    throw new RangeError("Fractional odds need a positive whole-number numerator and denominator.");
  }
  return validateDecimalOdds(1 + numerator / denominator);
}

export function toDecimal(odds: OddsInput): number {
  if (odds.format === "fractional") return fractionalToDecimal(odds);
  return odds.format === "american" ? americanToDecimal(odds.value) : validateDecimalOdds(odds.value);
}

export function decimalToAmerican(value: number): number {
  const decimal = validateDecimalOdds(value);
  return finite(decimal >= 2 ? (decimal - 1) * 100 : -100 / (decimal - 1), "American odds");
}

// Find a reduced, bounded-denominator approximation of the profit ratio.
export function decimalToFractional(value: number, maxDenominator = 1000): Fraction {
  const ratio = validateDecimalOdds(value) - 1;
  if (!Number.isSafeInteger(maxDenominator) || maxDenominator < 1) throw new RangeError("Maximum denominator must be a positive whole number.");
  let x = ratio;
  let previousNumerator = 0, numerator = 1;
  let previousDenominator = 1, denominator = 0;
  for (let i = 0; i < 100; i++) {
    const whole = Math.floor(x);
    const nextNumerator = whole * numerator + previousNumerator;
    const nextDenominator = whole * denominator + previousDenominator;
    if (!Number.isSafeInteger(nextNumerator) || nextDenominator > maxDenominator) break;
    previousNumerator = numerator;
    numerator = nextNumerator;
    previousDenominator = denominator;
    denominator = nextDenominator;
    const remainder = x - whole;
    if (remainder < 1e-12) break;
    x = 1 / remainder;
  }
  if (numerator <= 0 || denominator <= 0) {
    throw new RangeError("These odds are too close to 1 for the fractional precision limit.");
  }
  return { numerator, denominator };
}

export function impliedProbability(decimalOdds: number): number {
  return 1 / validateDecimalOdds(decimalOdds);
}

export function convertOdds(odds: OddsInput) {
  const decimal = toDecimal(odds);
  return {
    decimal,
    american: decimalToAmerican(decimal),
    fractional: decimalToFractional(decimal),
    probability: impliedProbability(decimal),
  };
}

export function calculatePayout(stake: number, decimalOdds: number) {
  positive(stake, "Stake");
  const totalReturn = finite(stake * validateDecimalOdds(decimalOdds), "Total return");
  return { stake, profit: totalReturn - stake, totalReturn };
}

export function calculateParlay(stake: number, decimalLegs: number[]) {
  if (decimalLegs.length < 2) throw new RangeError("A parlay needs at least two legs.");
  const combinedOdds = decimalLegs.reduce((product, leg) => finite(product * validateDecimalOdds(leg), "Combined odds"), 1);
  return { combinedOdds, probability: impliedProbability(combinedOdds), ...calculatePayout(stake, combinedOdds) };
}

export function calculateExpectedValue(stake: number, decimalOdds: number, estimatedProbability: number) {
  positive(stake, "Stake");
  validateDecimalOdds(decimalOdds);
  if (finite(estimatedProbability, "Estimated probability") < 0 || estimatedProbability > 1) {
    throw new RangeError("Estimated probability must be between 0% and 100%.");
  }
  const expectedValue = finite(stake * (estimatedProbability * decimalOdds - 1), "Expected value");
  return { expectedValue, expectedRoi: expectedValue / stake, breakEvenProbability: impliedProbability(decimalOdds) };
}

export function calculateMargin(decimalOdds: number[]) {
  if (decimalOdds.length < 2) throw new RangeError("A market needs at least two outcomes.");
  const probabilities = decimalOdds.map(impliedProbability);
  const totalProbability = finite(probabilities.reduce((sum, probability) => sum + probability, 0), "Total probability");
  return {
    probabilities,
    totalProbability,
    overround: totalProbability - 1,
    noVigProbabilities: probabilities.map((probability) => probability / totalProbability),
  };
}
