import test from "node:test";
import assert from "node:assert/strict";
import {
  americanToDecimal, fractionalToDecimal, decimalToAmerican, decimalToFractional,
  convertOdds, impliedProbability, calculatePayout, calculateParlay,
  calculateExpectedValue, calculateMargin,
} from "../src/lib/odds/calculations.ts";

function close(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} differs from ${expected}`);
}

test("converts American and fractional odds to decimal", () => {
  close(americanToDecimal(150), 2.5);
  close(americanToDecimal(-110), 1 + 100 / 110);
  close(americanToDecimal(-100), 2);
  close(fractionalToDecimal({ numerator: 5, denominator: 2 }), 3.5);
});

test("converts decimal odds back to familiar formats", () => {
  close(decimalToAmerican(2.5), 150);
  close(decimalToAmerican(1 + 100 / 110), -110);
  assert.equal(decimalToAmerican(2), 100);
  assert.deepEqual(decimalToFractional(1.91), { numerator: 91, denominator: 100 });
  assert.deepEqual(decimalToFractional(1 + 5 / 6), { numerator: 5, denominator: 6 });
  assert.deepEqual(decimalToFractional(3.5), { numerator: 5, denominator: 2 });
  const converted = convertOdds({ format: "american", value: -110 });
  close(converted.probability, 110 / 210);
});

test("payout separates stake, profit and total return", () => {
  assert.deepEqual(calculatePayout(100, 2.5), { stake: 100, profit: 150, totalReturn: 250 });
});

test("parlay multiplies decimal legs and calculates returns", () => {
  const result = calculateParlay(50, [1.8, 2.1]);
  close(result.combinedOdds, 3.78);
  close(result.totalReturn, 189);
  close(result.profit, 139);
  close(result.probability, 1 / 3.78);
});

test("expected value supports positive, negative and boundary probabilities", () => {
  close(calculateExpectedValue(100, 2, 0.6).expectedValue, 20);
  close(calculateExpectedValue(100, 2, 0.4).expectedRoi, -0.2);
  close(calculateExpectedValue(100, 2, 0).expectedValue, -100);
  close(calculateExpectedValue(100, 2, 1).expectedValue, 100);
  close(calculateExpectedValue(100, 2, 0.5).expectedValue, 0);
});

test("margin handles overround, fair markets and underround", () => {
  const result = calculateMargin([1.91, 1.91]);
  close(result.overround, 2 / 1.91 - 1);
  close(result.noVigProbabilities[0], 0.5);
  close(calculateMargin([2, 2]).overround, 0);
  assert.ok(calculateMargin([2.2, 2.2]).overround < 0);
  close(impliedProbability(4), 0.25);
});

test("rejects invalid inputs and overflow", () => {
  for (const value of [0, 1, -2, NaN, Infinity]) assert.throws(() => impliedProbability(value), RangeError);
  for (const value of [0, 99, -99, NaN, Infinity]) assert.throws(() => americanToDecimal(value), RangeError);
  assert.throws(() => fractionalToDecimal({ numerator: 1, denominator: 0 }), RangeError);
  assert.throws(() => fractionalToDecimal({ numerator: 1.5, denominator: 2 }), RangeError);
  assert.throws(() => decimalToFractional(2, 0), RangeError);
  assert.throws(() => calculatePayout(0, 2), RangeError);
  assert.throws(() => calculatePayout(1e308, 2), RangeError);
  assert.throws(() => calculateParlay(10, [2]), RangeError);
  assert.throws(() => calculateParlay(10, [1e200, 1e200]), RangeError);
  assert.throws(() => calculateExpectedValue(10, 2, 1.01), RangeError);
  assert.throws(() => calculateExpectedValue(10, 2, -0.01), RangeError);
  assert.throws(() => calculateMargin([2]), RangeError);
  assert.throws(() => calculateMargin([2, 1]), RangeError);
});
