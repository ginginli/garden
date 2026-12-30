'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  parsePlantPage,
  parseMutationsPage,
  comparePlants,
  compareMutations,
  slugifyId,
  uniqueId,
  isCompletePlant,
  buildPlantEntry,
  buildMutationEntry
} = require('../scripts/sync-fandom');

const CARROT_WIKITEXT = `{{Seeds
| title1 = Carrot
| rarity = Common
| seed_cost = 
* {{Shillings|20}}
* {{Robux|5}}
| harvest_type? = Single-Harvest
| base_value={{Shillings|30}}|
base_kg={{Kg|0.07kg}}|
yield_amount=1}}
== Overview ==`;

const OLIVE_WIKITEXT = `{{Limited}}
{{Seeds
|rarity=Legendary
|seed_cost=
|base_value={{Shillings|9,000}}|base_kg={{Kg|0.06 kg}}}}`;

const MUTATIONS_WIKITEXT = `==Mutations==
<tabber>
Variant =
{| class="fandom-table"
!Mutation
!Image
!Value Multiplier
!Obtainment
!Description
|-
|{{MutationColor|Gold}}
|[[File:Gold.png|thumb]]
|(5.0x)
|Random chance while growing.
|Turns gold.
|-
|Bronze
|[[File:Placeholder.png|thumb]]
|N/A
|Unobtainable
|N/A
|}
|-| Weather =
{| class="fandom-table"
!Mutation
!Image
!Value Multiplier
!Obtainment
!Description
|-
|{{MutationColor|Foggy}}
|[[File:Foggy.gif|thumb]]
|(1.25x)
|When there is a Fog event.
|Wind gusts.
|-
|{{MutationColor|Strange}}
|[[File:Strange.jpg|thumb]]
|(2.0x)
|When there is a Strange Weather event.
|Green flames.
|}
|-| Fusion/Combinations =
{| class="fandom-table"
!Mutation
!Image
!Value Multiplier
!Obtainment
!Description
|-
|{{MutationColor|Mossy}}
|[[File:Mossy.png|thumb]]
|(3.5x)
|Obtained by mixing the 'Foggy' and 'Chilled' mutations.
|Mossy look.
|}
</tabber>
== Trivia ==`;

test('parses multi-line and inline {{Seeds}} infobox fields', () => {
  const carrot = parsePlantPage({ content: CARROT_WIKITEXT });
  assert.equal(carrot.error, null);
  assert.deepEqual(carrot.fields, { rarity: 'Common', base_value: 30, base_weight: 0.07, seed_cost: 20 });

  const olive = parsePlantPage({ content: OLIVE_WIKITEXT });
  assert.equal(olive.error, null);
  assert.deepEqual(olive.fields, { rarity: 'Legendary', base_value: 9000, base_weight: 0.06 });
});

test('parses mutation tables with categories and skips N/A rows', () => {
  const parsed = parseMutationsPage({ content: MUTATIONS_WIKITEXT });
  assert.equal(parsed.error, null);
  assert.deepEqual(
    parsed.mutations.map((m) => [m.name, m.multiplier, m.type]),
    [
      ['Gold', 5, 'variant'],
      ['Foggy', 1.25, 'weather'],
      ['Strange', 2, 'weather'],
      ['Mossy', 3.5, 'combo']
    ]
  );
});

test('diff detects changed tracked values and reports untracked wiki entries', () => {
  const localPlants = [
    { id: 'carrot', name: 'Carrot', rarity: 'Common', base_value: 30, base_weight: 0.07, seed_cost: 20, verification_status: 'community_reported' },
    { id: 'tomato', name: 'Tomato', rarity: 'Rare', base_value: 60, base_weight: 0.15, seed_cost: 4000, verification_status: 'community_reported' }
  ];
  const wikiPlants = [
    { title: 'Carrot', missing: false, content: CARROT_WIKITEXT },
    { title: 'Olive', missing: false, content: OLIVE_WIKITEXT }
  ];
  const plantDiff = comparePlants(localPlants, wikiPlants);
  assert.deepEqual(plantDiff.changes, []);
  assert.deepEqual(plantDiff.newPlants.map((p) => p.wiki_title), ['Olive']);
  assert.deepEqual(plantDiff.skipped.map((s) => s.plant_id), ['tomato']);

  const localMutations = [
    { id: 'foggy', name: 'Foggy', multiplier: 1.25, verification_status: 'community_reported' },
    { id: 'salad', name: 'Salad', multiplier: 20, verification_status: 'community_reported' }
  ];
  const wikiMutations = parseMutationsPage({ content: MUTATIONS_WIKITEXT }).mutations;
  const mutationDiff = compareMutations(localMutations, wikiMutations);
  assert.deepEqual(mutationDiff.changes, []);
  assert.deepEqual(mutationDiff.skipped.map((s) => s.mutation_id), ['salad']);
});

test('verified entries are never overwritten automatically', () => {
  const localPlants = [
    { id: 'carrot', name: 'Carrot', rarity: 'Common', base_value: 99, base_weight: 0.07, seed_cost: 20, verification_status: 'verified' }
  ];
  const plantDiff = comparePlants(localPlants, [{ title: 'Carrot', missing: false, content: CARROT_WIKITEXT }]);
  assert.equal(plantDiff.changes.length, 0);
  assert.equal(plantDiff.skipped[0].field, 'base_value');
});

test('builds complete new plant entries and rejects incomplete wiki fields', () => {
  assert.equal(isCompletePlant({ rarity: 'Rare', base_value: 280, base_weight: 0.1 }), true);
  assert.equal(isCompletePlant({ rarity: 'Rare', base_value: 280 }), false);
  assert.equal(isCompletePlant({ rarity: 'Rare', base_weight: 0.1 }), false);
  assert.equal(isCompletePlant({ base_value: 280, base_weight: 0.1 }), false);

  assert.equal(slugifyId('Inferno Pepper'), 'inferno-pepper');
  assert.equal(uniqueId('mango', new Set(['mango'])), 'mango-2');
  assert.equal(uniqueId('mango', new Set(['mango', 'mango-2'])), 'mango-3');

  const entry = buildPlantEntry({
    id: 'inferno-pepper',
    title: 'Inferno Pepper',
    fields: { rarity: 'Rare', base_value: 280, base_weight: 0.1, seed_cost: 60 },
    image: '/calculator/images/plants/inferno-pepper.png'
  });
  assert.equal(entry.id, 'inferno-pepper');
  assert.equal(entry.name, 'Inferno Pepper');
  assert.equal(entry.emoji, '');
  assert.equal(entry.rarity, 'Rare');
  assert.equal(entry.base_value, 280);
  assert.equal(entry.base_weight, 0.1);
  assert.equal(entry.seed_cost, 60);
  assert.equal(entry.harvest_type, null);
  assert.equal(entry.grow_time_seconds, null);
  assert.deepEqual(entry.growth_stages, ['unripe', 'ripened', 'lush']);
  assert.deepEqual(entry.supported_variants, ['none', 'silver', 'gold']);
  assert.equal(entry.verification_status, 'community_reported');
  assert.equal(entry.last_verified, null);
  assert.deepEqual(entry.source_ids, ['fandom-wiki']);
});

test('builds new mutation entries from non-variant wiki rows', () => {
  const parsed = parseMutationsPage({ content: MUTATIONS_WIKITEXT }).mutations;
  const diff = compareMutations([], parsed);
  assert.deepEqual(diff.newMutations.map((m) => [m.name, m.type]), [['Foggy', 'weather'], ['Strange', 'weather'], ['Mossy', 'combo']]);
  const entry = buildMutationEntry({
    id: 'strange',
    name: 'Strange',
    multiplier: 2,
    type: 'weather',
    obtainment: 'When there is a Strange Weather event.'
  });
  assert.equal(entry.id, 'strange');
  assert.equal(entry.multiplier, 2);
  assert.equal(entry.mutation_type, 'weather');
  assert.equal(entry.source_weather, null);
  assert.equal(entry.trigger, 'When there is a Strange Weather event.');
  assert.equal(entry.stacking_rule, 'unknown');
  assert.deepEqual(entry.compatible_mutations, []);
  assert.deepEqual(entry.incompatible_mutations, []);
  assert.equal(entry.verification_status, 'community_reported');
  assert.equal(entry.last_verified, null);
  assert.deepEqual(entry.source_ids, ['fandom-wiki']);
});
