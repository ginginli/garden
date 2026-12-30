// Garden Horizons calculator core.
// Pure calculation logic shared by the browser calculator and the Node test suite.
// Formula: sell value = base_value × ripeness factor × color variant factor × mutation factor × (weight ÷ base_weight)²

(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.GHCalculator = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    var RIPENESS_MIN = 1;
    var RIPENESS_MAX = 3;
    var ROUNDING_RULE = 'Math.round on the final value (half values round toward positive infinity)';

    function findById(list, id) {
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === id) return list[i];
        }
        return null;
    }

    function requirePlant(data, plantId) {
        var plant = findById(data.plants, plantId);
        if (!plant) throw new Error('Unknown plant: ' + plantId);
        return plant;
    }

    function requireVariant(data, variantId) {
        var variant = findById(data.colorVariants, variantId);
        if (!variant) throw new Error('Unknown color variant: ' + variantId);
        return variant;
    }

    function resolveMutations(data, mutationIds) {
        if (!Array.isArray(mutationIds)) throw new Error('mutationIds must be an array');
        var seen = {};
        var resolved = [];
        for (var i = 0; i < mutationIds.length; i++) {
            var id = mutationIds[i];
            var mutation = findById(data.mutations, id);
            if (!mutation) throw new Error('Unknown mutation: ' + id);
            if (seen[id]) throw new Error('Duplicate mutation: ' + id);
            seen[id] = true;
            resolved.push(mutation);
        }
        for (var a = 0; a < resolved.length; a++) {
            for (var b = a + 1; b < resolved.length; b++) {
                var first = resolved[a];
                var second = resolved[b];
                var incompatible = (first.incompatible_mutations || []).indexOf(second.id) !== -1 ||
                    (second.incompatible_mutations || []).indexOf(first.id) !== -1;
                if (incompatible) {
                    throw new Error('Incompatible mutations: ' + first.name + ' and ' + second.name + ' cannot appear on the same crop');
                }
            }
        }
        return resolved;
    }

    function validateWeight(weight, baseWeight) {
        if (typeof weight !== 'number' || !isFinite(weight)) {
            throw new Error('Weight must be a finite number');
        }
        if (weight <= 0) {
            throw new Error('Weight must be greater than 0');
        }
        if (typeof baseWeight !== 'number' || !isFinite(baseWeight) || baseWeight <= 0) {
            throw new Error('Valid base weight is required');
        }
        return weight;
    }

    function validateRipeness(ripenessMultiplier) {
        if (typeof ripenessMultiplier !== 'number' || !isFinite(ripenessMultiplier)) {
            throw new Error('Ripeness multiplier must be a finite number');
        }
        if (ripenessMultiplier < RIPENESS_MIN || ripenessMultiplier > RIPENESS_MAX) {
            throw new Error('Ripeness multiplier must be between ' + RIPENESS_MIN + ' and ' + RIPENESS_MAX);
        }
        return ripenessMultiplier;
    }

    function ripenessStageId(ripenessMultiplier) {
        if (ripenessMultiplier < 2) return 'unripe';
        if (ripenessMultiplier < 3) return 'ripened';
        return 'lush';
    }

    function weightFactor(weight, baseWeight) {
        validateWeight(weight, baseWeight);
        return Math.pow(weight / baseWeight, 2);
    }

    function mutationMultiplier(mutationIds, resolvedMutations) {
        if (resolvedMutations.length === 0) return 1;
        if (resolvedMutations.length === 1) return resolvedMutations[0].multiplier;
        var total = 0;
        for (var i = 0; i < resolvedMutations.length; i++) {
            total += resolvedMutations[i].multiplier;
        }
        return total;
    }

    function calculate(data, input) {
        if (!input || typeof input !== 'object') throw new Error('Calculation input is required');
        var plant = requirePlant(data, input.plantId);
        var variant = requireVariant(data, input.variantId || 'none');
        var weight = validateWeight(input.weight, plant.base_weight);
        var ripeness = validateRipeness(input.ripenessMultiplier);
        var mutations = resolveMutations(data, input.mutationIds || []);
        var stackingRule = data.stackingRules || null;

        var stageId = ripenessStageId(ripeness);
        var stage = findById(data.growthStages, stageId);
        var wFactor = Math.pow(weight / plant.base_weight, 2);
        var mutationFactor = mutationMultiplier(input.mutationIds || [], mutations);
        var rawValue = plant.base_value * variant.value_multiplier * ripeness * mutationFactor * wFactor;
        var finalValue = Math.round(rawValue);
        var isStacked = mutations.length > 1;

        var warnings = [];
        var unverifiedStatuses = [];
        var inputs = [plant, variant].concat(mutations);
        if (stage) inputs.push(stage);
        for (var i = 0; i < inputs.length; i++) {
            if (inputs[i].verification_status !== 'verified' && unverifiedStatuses.indexOf(inputs[i].verification_status) === -1) {
                unverifiedStatuses.push(inputs[i].verification_status);
            }
        }
        if (unverifiedStatuses.length > 0) {
            warnings.push('Some inputs are not marked Verified (' + unverifiedStatuses.join(', ') + '); treat this result as an estimate.');
        }
        if (isStacked) {
            var stackingStatus = stackingRule ? stackingRule.verification_status : 'unverified';
            warnings.push('Mutation stacking is ' + stackingStatus + ': this total assumes ' +
                (stackingRule && stackingRule.calculation_basis === 'assumed_additive' ? 'additive' : 'the unverified legacy') +
                ' stacking of the selected multipliers and is not a verified game result.');
        }

        return {
            plant: { id: plant.id, name: plant.name, baseValue: plant.base_value, baseWeight: plant.base_weight },
            variant: { id: variant.id, name: variant.name, multiplier: variant.value_multiplier },
            stage: { id: stageId, name: stage ? stage.name : stageId },
            weight: weight,
            weightFactor: wFactor,
            ripenessMultiplier: ripeness,
            mutations: mutations.map(function (m) { return { id: m.id, name: m.name, multiplier: m.multiplier }; }),
            mutationMultiplier: mutationFactor,
            mutationCalculation: mutations.length === 0
                ? 'No mutation selected (×1)'
                : mutations.length === 1
                    ? mutations[0].name + ' ×' + mutations[0].multiplier
                    : mutations.map(function (m) { return m.name + ' ' + m.multiplier; }).join(' + ') + ' = ' + mutationFactor,
            rawValue: rawValue,
            finalValue: finalValue,
            roundingRule: ROUNDING_RULE,
            stackedMutations: isStacked,
            stacking: {
                assumedBasis: stackingRule ? stackingRule.calculation_basis : 'assumed_additive',
                status: stackingRule ? stackingRule.verification_status : 'unverified'
            },
            warnings: warnings
        };
    }

    return {
        RIPENESS_MIN: RIPENESS_MIN,
        RIPENESS_MAX: RIPENESS_MAX,
        ROUNDING_RULE: ROUNDING_RULE,
        ripenessStageId: ripenessStageId,
        weightFactor: weightFactor,
        calculate: calculate
    };
}));
