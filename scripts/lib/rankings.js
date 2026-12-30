'use strict';

const { calculate } = require('../../calculator/calculator-core');
const { formatDate } = require('./data');

const RANKING_CONDITION_DEFAULTS = {
  weight: 'Base weight (weight factor ×1)',
  ripeness: 'Ripened (×2.0)',
  variant: 'None (×1.0)',
  mutation: 'None',
  seedCost: 'Included only for plants with a documented seed cost',
  harvestType: 'Not documented for any plant yet',
  weightType: 'Base weight'
};

function roundValue(n) {
  return Math.round(n);
}

function fmtNumber(n) {
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function fmtMoney(n) {
  return `${fmtNumber(n)} coins`;
}

function fmtRatio(n) {
  return `${Number(n).toFixed(2)}×`;
}

function isSeedShopPlant(plant) {
  return typeof plant.seed_cost === 'number' && plant.seed_cost > 0;
}

function cropValue(data, plant, opts = {}) {
  const ripenessMultiplier = opts.ripenessMultiplier == null ? 2 : opts.ripenessMultiplier;
  const variantId = opts.variantId || 'none';
  const mutationIds = opts.mutationIds || [];
  const weight = opts.weight == null ? plant.base_weight : opts.weight;
  return calculate(data, {
    plantId: plant.id,
    variantId,
    ripenessMultiplier,
    weight,
    mutationIds
  }).finalValue;
}

function stageMultiplier(data, stageId) {
  const stage = data.growthStages.find((s) => s.id === stageId);
  if (!stage) throw new Error(`Unknown growth stage: ${stageId}`);
  return stage.value_multiplier;
}

function variantMultiplier(data, variantId) {
  const variant = data.colorVariants.find((v) => v.id === variantId);
  if (!variant) throw new Error(`Unknown color variant: ${variantId}`);
  return variant.value_multiplier;
}

function highestWeatherMutation(data) {
  const weatherMutations = data.mutations.filter((m) => m.mutation_type === 'weather');
  return weatherMutations.reduce((best, m) => (!best || m.multiplier > best.multiplier ? m : best), null);
}

function cropMetrics(data) {
  const ripened = stageMultiplier(data, 'ripened');
  const lush = stageMultiplier(data, 'lush');
  const bestMutation = highestWeatherMutation(data);
  return data.plants.map((plant) => {
    const ripenedValue = cropValue(data, plant, { ripenessMultiplier: ripened });
    const seedCost = isSeedShopPlant(plant) ? plant.seed_cost : null;
    const profitPerHarvest = seedCost == null ? null : ripenedValue - seedCost;
    const paybackRatio = seedCost == null ? null : ripenedValue / seedCost;
    const seedPaybackHarvests = seedCost == null ? null : Math.ceil(seedCost / ripenedValue);
    const bestMutationValue = cropValue(data, plant, {
      ripenessMultiplier: lush,
      variantId: 'gold',
      mutationIds: [bestMutation.id]
    });
    return {
      plant,
      ripenedValue,
      lushGoldValue: cropValue(data, plant, { ripenessMultiplier: lush, variantId: 'gold' }),
      bestMutationValue,
      bestMutationName: bestMutation.name,
      seedCost,
      profitPerHarvest,
      paybackRatio,
      seedPaybackHarvests,
      isSeedShop: seedCost != null,
      harvestType: plant.harvest_type
    };
  });
}

function sortBy(metrics, valueFn, direction = 'desc') {
  return [...metrics].sort((a, b) => {
    const diff = direction === 'desc' ? valueFn(b) - valueFn(a) : valueFn(a) - valueFn(b);
    return diff !== 0 ? diff : a.plant.name.localeCompare(b.plant.name);
  });
}

function bySellValue(metrics) {
  return sortBy(metrics, (m) => m.ripenedValue, 'desc');
}

function bySeedPayback(metrics) {
  return sortBy(metrics.filter((m) => m.isSeedShop), (m) => m.paybackRatio, 'desc');
}

function byProfitPerHarvest(metrics) {
  return sortBy(metrics.filter((m) => m.isSeedShop), (m) => m.profitPerHarvest, 'desc');
}

function byBeginner(metrics) {
  const profitable = metrics.filter((m) => m.isSeedShop && m.profitPerHarvest > 0);
  return sortBy(profitable, (m) => m.seedCost, 'asc');
}

function byFreeOrPack(metrics) {
  return sortBy(metrics.filter((m) => !m.isSeedShop), (m) => m.ripenedValue, 'desc');
}

function byBestMutation(metrics) {
  return sortBy(metrics, (m) => m.bestMutationValue, 'desc');
}

function bestForBudget(metrics, budget) {
  const options = metrics.filter((m) => m.isSeedShop && m.seedCost <= budget && m.profitPerHarvest > 0);
  if (options.length === 0) return null;
  return sortBy(options, (m) => m.profitPerHarvest, 'desc')[0];
}

function rankingMeta(ctx, overrides = {}) {
  const c = Object.assign({}, RANKING_CONDITION_DEFAULTS, overrides);
  const rows = [
    ['Ranking Formula', c.formula],
    ['Weight', c.weight],
    ['Ripeness', c.ripeness],
    ['Color Variant', c.variant],
    ['Mutation Condition', c.mutation],
    ['Seed Cost', c.seedCost],
    ['Harvest Type', c.harvestType],
    ['Game Version', c.gameVersion || ctx.data.meta.game_version || 'Not recorded'],
    ['Data Verification Date', formatDate(ctx.data.meta.last_verification)],
    ['Data Status', c.dataStatus || ctx.data.meta.data_status]
  ];
  return `<table class="data-table key-facts-table ranking-meta"><tbody>
                ${rows.map(([label, value]) => `<tr><th scope="row">${label}</th><td>${value}</td></tr>`).join('\n                ')}
            </tbody></table>`;
}

function rankCell(index) {
  return `#${index + 1}`;
}

function plantCell(plant) {
  return { html: `<a href="/plants/#plant-${plant.id}">${plant.emoji ? plant.emoji + ' ' : ''}${plant.name}</a>` };
}

function calculatorCell(plant) {
  return { html: `<a href="/calculator/?plant=${plant.id}">Open in Calculator</a>` };
}

module.exports = {
  RANKING_CONDITION_DEFAULTS,
  fmtNumber,
  fmtMoney,
  fmtRatio,
  isSeedShopPlant,
  cropValue,
  stageMultiplier,
  variantMultiplier,
  highestWeatherMutation,
  cropMetrics,
  bySellValue,
  bySeedPayback,
  byProfitPerHarvest,
  byBeginner,
  byFreeOrPack,
  byBestMutation,
  bestForBudget,
  rankingMeta,
  rankCell,
  plantCell,
  calculatorCell,
  roundValue
};
