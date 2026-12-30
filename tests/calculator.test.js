'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const { ROOT, loadData } = require('../scripts/lib/data');

const calc = require('../calculator/calculator-core.js');
const data = loadData();

function findPlant(id) {
  return data.plants.find((p) => p.id === id);
}

function baseInput(overrides = {}) {
  return Object.assign({
    plantId: 'carrot',
    variantId: 'none',
    ripenessMultiplier: 2,
    weight: findPlant('carrot').base_weight,
    mutationIds: []
  }, overrides);
}

test('every plant has base value, base weight, seed cost, and Community Reported status', () => {
  assert.equal(data.plants.length, 52);
  for (const plant of data.plants) {
    assert.equal(typeof plant.base_value, 'number', `${plant.id} base_value`);
    assert.equal(typeof plant.base_weight, 'number', `${plant.id} base_weight`);
    assert.ok(plant.base_weight > 0, `${plant.id} base_weight > 0`);
    assert.equal(plant.verification_status, 'community_reported', `${plant.id} status`);
  }
});

test('default weight for every plant produces a weight factor of 1 and the base formula value', () => {
  for (const plant of data.plants) {
    const result = calc.calculate(data, {
      plantId: plant.id,
      variantId: 'none',
      ripenessMultiplier: 2,
      weight: plant.base_weight,
      mutationIds: []
    });
    assert.equal(result.weightFactor, 1, `${plant.id} weight factor`);
    assert.equal(result.finalValue, Math.round(plant.base_value * 2), `${plant.id} default value`);
  }
});

test('weight factor follows (weight ÷ base weight)² for different weight inputs', () => {
  const carrot = findPlant('carrot');
  const doubleWeight = calc.calculate(data, baseInput({ weight: carrot.base_weight * 2, ripenessMultiplier: 1 }));
  assert.equal(doubleWeight.weightFactor, 4);
  assert.equal(doubleWeight.finalValue, Math.round(carrot.base_value * 4));

  const halfWeight = calc.calculate(data, baseInput({ weight: carrot.base_weight / 2, ripenessMultiplier: 1 }));
  assert.equal(halfWeight.weightFactor, 0.25);
  assert.equal(halfWeight.finalValue, Math.round(carrot.base_value * 0.25));
});

test('decimal weight inputs are supported and rounded only at the final step', () => {
  const carrot = findPlant('carrot');
  const result = calc.calculate(data, baseInput({ weight: 0.07, ripenessMultiplier: 1.5, variantId: 'silver', mutationIds: ['foggy'] }));
  const expectedRaw = carrot.base_value * 2 * 1.5 * 1.25 * 1;
  assert.equal(result.rawValue, expectedRaw);
  assert.equal(result.finalValue, Math.round(expectedRaw));
});

test('Unripe, Ripened, and Lush multipliers', () => {
  const carrot = findPlant('carrot');
  const values = [1, 2, 3].map((ripeness) => calc.calculate(data, baseInput({ ripenessMultiplier: ripeness })));
  assert.equal(values[0].stage.id, 'unripe');
  assert.equal(values[1].stage.id, 'ripened');
  assert.equal(values[2].stage.id, 'lush');
  assert.deepEqual(values.map((v) => v.finalValue), [carrot.base_value, carrot.base_value * 2, carrot.base_value * 3]);
});

test('Silver and Gold color variant multipliers', () => {
  const carrot = findPlant('carrot');
  const none = calc.calculate(data, baseInput({ ripenessMultiplier: 1, variantId: 'none' }));
  const silver = calc.calculate(data, baseInput({ ripenessMultiplier: 1, variantId: 'silver' }));
  const gold = calc.calculate(data, baseInput({ ripenessMultiplier: 1, variantId: 'gold' }));
  assert.equal(none.finalValue, carrot.base_value);
  assert.equal(silver.finalValue, carrot.base_value * 2);
  assert.equal(gold.finalValue, carrot.base_value * 5);
});

test('single mutation applies its own multiplier and is not flagged as stacked', () => {
  const foggy = data.mutations.find((m) => m.id === 'foggy');
  const result = calc.calculate(data, baseInput({ ripenessMultiplier: 1, mutationIds: ['foggy'] }));
  assert.equal(result.mutationMultiplier, foggy.multiplier);
  assert.equal(result.stackedMutations, false);
  assert.equal(result.finalValue, Math.round(findPlant('carrot').base_value * foggy.multiplier));
});

test('multiple mutations use the additive assumption and are labelled as unverified', () => {
  const foggy = data.mutations.find((m) => m.id === 'foggy');
  const soaked = data.mutations.find((m) => m.id === 'soaked');
  const result = calc.calculate(data, baseInput({ ripenessMultiplier: 1, mutationIds: ['foggy', 'soaked'] }));
  assert.equal(result.mutationMultiplier, foggy.multiplier + soaked.multiplier);
  assert.equal(result.stackedMutations, true);
  assert.equal(result.stacking.status, 'conflicting');
  assert.ok(result.warnings.some((w) => w.includes('Mutation stacking')));
  assert.equal(result.mutationCalculation, `${foggy.name} ${foggy.multiplier} + ${soaked.name} ${soaked.multiplier} = ${foggy.multiplier + soaked.multiplier}`);
});

test('combo mutations are available as documented selectable mutations with their own multipliers', () => {
  for (const combo of data.mutationCombinations.filter((c) => c.type === 'combine')) {
    const mutation = data.mutations.find((m) => m.id === combo.result_mutation_id);
    assert.ok(mutation, `${combo.id} mutation exists`);
    const result = calc.calculate(data, baseInput({ ripenessMultiplier: 1, mutationIds: [mutation.id] }));
    assert.equal(result.mutationMultiplier, mutation.multiplier);
  }
});

test('incompatible mutation pairs throw a clear error', () => {
  assert.throws(() => calc.calculate(data, baseInput({ mutationIds: ['soaked', 'flooded'] })), /Incompatible mutations/);
  assert.throws(() => calc.calculate(data, baseInput({ mutationIds: ['flooded', 'soaked'] })), /Incompatible mutations/);
  assert.throws(() => calc.calculate(data, baseInput({ mutationIds: ['chilled', 'snowy'] })), /Incompatible mutations/);
});

test('minimum and maximum valid inputs calculate without error', () => {
  const min = calc.calculate(data, baseInput({ weight: 0.01, ripenessMultiplier: 1 }));
  assert.equal(min.weightFactor, Math.pow(0.01 / findPlant('carrot').base_weight, 2));
  const max = calc.calculate(data, baseInput({ weight: 10, ripenessMultiplier: 3, variantId: 'gold', mutationIds: ['starstruck'] }));
  assert.ok(max.finalValue > 0);
});

test('invalid and empty inputs throw', () => {
  assert.throws(() => calc.calculate(data, null), /input is required/);
  assert.throws(() => calc.calculate(data, baseInput({ weight: 0 })), /greater than 0/);
  assert.throws(() => calc.calculate(data, baseInput({ weight: -1 })), /greater than 0/);
  assert.throws(() => calc.calculate(data, baseInput({ weight: NaN })), /finite number/);
  assert.throws(() => calc.calculate(data, baseInput({ weight: '1' })), /finite number/);
  assert.throws(() => calc.calculate(data, baseInput({ ripenessMultiplier: 0.5 })), /between 1 and 3/);
  assert.throws(() => calc.calculate(data, baseInput({ ripenessMultiplier: 3.5 })), /between 1 and 3/);
  assert.throws(() => calc.calculate(data, baseInput({ ripenessMultiplier: NaN })), /finite number/);
  assert.throws(() => calc.calculate(data, baseInput({ plantId: 'unknown' })), /Unknown plant/);
  assert.throws(() => calc.calculate(data, baseInput({ variantId: 'unknown' })), /Unknown color variant/);
  assert.throws(() => calc.calculate(data, baseInput({ mutationIds: ['unknown'] })), /Unknown mutation/);
  assert.throws(() => calc.calculate(data, baseInput({ mutationIds: ['foggy', 'foggy'] })), /Duplicate mutation/);
  assert.throws(() => calc.calculate(data, baseInput({ mutationIds: 'foggy' })), /must be an array/);
});

test('generated calculator-data.js stays in sync with data/*.json', () => {
  const code = fs.readFileSync(path.join(ROOT, 'calculator/calculator-data.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(code, sandbox);
  assert.deepEqual(JSON.parse(JSON.stringify(sandbox.window.GH_DATA)), JSON.parse(JSON.stringify(data)));
});

test('calculator page contains the required Direct Answer, metadata, formula, coverage, and methodology', () => {
  const html = fs.readFileSync(path.join(ROOT, 'calculator/index.html'), 'utf8');
  assert.match(html, /<title>Garden Horizons Crop Value Calculator – Plants, Weight &amp; Mutations<\/title>/);
  assert.match(html, /<meta name="description" content="Calculate Garden Horizons crop selling values with plant, weight, ripeness, color variants, and mutations\. Explore the formula, compare crop values, and check verified game data\.">/);
  assert.match(html, /<h1>Garden Horizons Crop Value Calculator<\/h1>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/gardenhorizons\.org\/calculator\/">/);
  assert.match(html, /id="direct-answer"[\s\S]*The Garden Horizons Crop Value Calculator estimates crop selling value using the plant(?:&#39;|')s base value, crop weight, ripeness, color variant, and applicable mutations\./);
  assert.match(html, /id="data-coverage"/);
  assert.match(html, /Plants<\/th><td>0 verified \/ 52 total known/);
  assert.match(html, /id="formula"/);
  assert.match(html, /\(Weight ÷ Base Weight\)²/);
  assert.ok(html.indexOf('id="direct-answer"') < html.indexOf('id="calculator"'), 'Direct Answer appears before the calculator');
});

test('calculator page does not claim 100% accuracy or unverified "official" accuracy claims', () => {
  const html = fs.readFileSync(path.join(ROOT, 'calculator/index.html'), 'utf8');
  assert.doesNotMatch(html, /100% accurate/i);
  assert.doesNotMatch(html, /most accurate/i);
});
