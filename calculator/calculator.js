// Garden Horizons Calculator UI.
// All plant, mutation, stage, and variant data comes from window.GH_DATA (generated from /data/*.json).
// Calculation logic lives in calculator-core.js.

(function () {
    'use strict';

    var data = window.GH_DATA;
    var Calc = window.GHCalculator;
    var FACTOR_INFO = window.GH_FACTOR_INFO || {};

    var state = {
        selectedPlant: null,
        selectedVariant: 'none',
        selectedStage: 'ripened',
        ripenessMultiplier: 2.0,
        selectedMutations: [],
        customWeight: null
    };

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function findById(list, id) {
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === id) return list[i];
        }
        return null;
    }

    function statusLabel(status) {
        return ({ verified: 'Verified', community_reported: 'Community Reported', unverified: 'Unverified', conflicting: 'Conflicting' })[status] || status || 'Unverified';
    }

    function init() {
        if (!data || !Calc) {
            console.error('Calculator data failed to load');
            return;
        }
        renderPlantList();
        initializePlantSearch();
        initializeVariantButtons();
        initializeStageButtons();
        renderMutationList();
        initializeWeightInput();
        initializeClearButton();
        var requestedPlant = new URLSearchParams(window.location.search).get('plant');
        selectPlant(requestedPlant && findById(data.plants, requestedPlant) ? requestedPlant : 'carrot');
    }

    // ---------- Plants ----------

    function initializePlantSearch() {
        var searchInput = document.getElementById('plantSearch');
        var searchResults = document.getElementById('plantSearchResults');

        searchInput.addEventListener('input', function (e) {
            var query = e.target.value.toLowerCase().trim();
            if (query.length === 0) {
                searchResults.style.display = 'none';
                return;
            }
            var matches = data.plants.filter(function (plant) {
                return plant.name.toLowerCase().indexOf(query) !== -1 || plant.id.indexOf(query) !== -1;
            });
            if (matches.length === 0) {
                searchResults.style.display = 'none';
                return;
            }
            searchResults.innerHTML = matches.map(function (plant) {
                return '<div class="plant-search-item" data-plant-id="' + escapeHtml(plant.id) + '">' +
                    '<img src="' + escapeHtml(plant.image) + '" alt="' + escapeHtml(plant.name) + '" class="plant-search-item-image">' +
                    '<span class="plant-search-item-name">' + escapeHtml(plant.name) + '</span>' +
                    '</div>';
            }).join('');
            searchResults.style.display = 'block';
            searchResults.querySelectorAll('.plant-search-item').forEach(function (item) {
                item.addEventListener('click', function () {
                    selectPlant(item.dataset.plantId);
                    searchInput.value = '';
                    searchResults.style.display = 'none';
                });
            });
        });

        document.addEventListener('click', function (e) {
            if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
                searchResults.style.display = 'none';
            }
        });

        searchInput.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                searchInput.value = '';
                searchResults.style.display = 'none';
            }
        });
    }

    function renderPlantList() {
        var container = document.getElementById('plantList');
        container.innerHTML = '';
        data.plants.forEach(function (plant) {
            var item = document.createElement('div');
            item.className = 'plant-item';
            item.dataset.plantId = plant.id;
            if (state.selectedPlant && state.selectedPlant.id === plant.id) item.classList.add('selected');
            item.style.backgroundImage = "url('" + plant.image + "')";
            item.innerHTML = '<div class="plant-item-overlay"></div><span class="plant-item-name">' + escapeHtml(plant.name) + '</span>';
            item.addEventListener('click', function () { selectPlant(plant.id); });
            container.appendChild(item);
        });
    }

    function selectPlant(plantId) {
        state.selectedPlant = findById(data.plants, plantId);
        renderPlantList();
        updateWeightSlider();
        calculate();
    }

    // ---------- Variants ----------

    function initializeVariantButtons() {
        var buttons = document.querySelectorAll('[data-variant]');
        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                buttons.forEach(function (b) { b.classList.remove('active'); });
                btn.classList.add('active');
                state.selectedVariant = btn.dataset.variant;
                calculate();
            });
        });
    }

    // ---------- Ripeness ----------

    function stageMultiplier(stageId) {
        var stage = findById(data.growthStages, stageId);
        return stage ? stage.value_multiplier : 1;
    }

    function initializeStageButtons() {
        var buttons = document.querySelectorAll('[data-stage]');
        var ripenessSlider = document.getElementById('ripenessSlider');
        var currentEmoji = document.getElementById('ripenessCurrentEmoji');
        var currentName = document.getElementById('ripenessCurrentName');
        var currentMult = document.getElementById('ripenessCurrentMult');

        function updateRipenessDisplay(value) {
            state.ripenessMultiplier = value;
            var stageId = Calc.ripenessStageId(value);
            var stage = findById(data.growthStages, stageId);
            state.selectedStage = stageId;

            currentEmoji.textContent = stage ? stage.emoji : '';
            currentName.textContent = stage ? stage.name : stageId;
            currentMult.textContent = '×' + value.toFixed(1);

            buttons.forEach(function (btn) {
                btn.classList.toggle('active', btn.dataset.stage === stageId);
            });
        }

        function updateSliderFromStage(stageId) {
            var value = stageMultiplier(stageId);
            ripenessSlider.value = value;
            state.ripenessMultiplier = value;
        }

        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                state.selectedStage = btn.dataset.stage;
                updateSliderFromStage(state.selectedStage);
                updateRipenessDisplay(parseFloat(ripenessSlider.value));
                calculate();
            });
        });

        ripenessSlider.addEventListener('input', function (e) {
            updateRipenessDisplay(parseFloat(e.target.value));
            calculate();
        });

        updateSliderFromStage('ripened');
        updateRipenessDisplay(2);
    }

    // ---------- Mutations ----------

    function isMutationDisabled(mutation) {
        for (var i = 0; i < state.selectedMutations.length; i++) {
            var selected = findById(data.mutations, state.selectedMutations[i]);
            if (!selected) continue;
            if ((selected.incompatible_mutations || []).indexOf(mutation.id) !== -1) return true;
            if ((mutation.incompatible_mutations || []).indexOf(selected.id) !== -1) return true;
        }
        return false;
    }

    function renderMutationList() {
        var container = document.getElementById('mutationList');
        container.innerHTML = '';
        var blocked = [];

        data.mutations.forEach(function (mutation) {
            var item = document.createElement('div');
            item.className = 'mutation-item';
            item.dataset.mutationId = mutation.id;
            var isSelected = state.selectedMutations.indexOf(mutation.id) !== -1;
            var isDisabled = !isSelected && isMutationDisabled(mutation);
            if (isSelected) item.classList.add('selected');
            if (isDisabled) {
                item.classList.add('disabled');
                for (var i = 0; i < state.selectedMutations.length; i++) {
                    var selected = findById(data.mutations, state.selectedMutations[i]);
                    if (selected && (selected.incompatible_mutations || []).indexOf(mutation.id) !== -1) {
                        blocked.push({ disabled: mutation.name, blocker: selected.name });
                        break;
                    }
                }
            }
            item.title = statusLabel(mutation.verification_status) + ' data';
            item.innerHTML =
                '<span class="mutation-emoji">' + escapeHtml(mutation.emoji) + '</span>' +
                '<span class="mutation-name">' + escapeHtml(mutation.name) + '</span>' +
                '<span class="mutation-mult">×' + mutation.multiplier.toFixed(1) + '</span>';
            if (!isDisabled) {
                item.addEventListener('click', function () { toggleMutation(mutation.id); });
            }
            container.appendChild(item);
        });

        showIncompatibilityMessage(blocked);
        updateMutationCount();
    }

    function showIncompatibilityMessage(blocked) {
        var messageEl = document.getElementById('mutationMessage');
        if (!messageEl) return;
        if (blocked.length > 0) {
            messageEl.textContent = '⚠️ ' + blocked.map(function (item) {
                return item.disabled + ' cannot be selected with ' + item.blocker;
            }).join(' • ');
            messageEl.style.display = 'block';
        } else {
            messageEl.style.display = 'none';
        }
    }

    function toggleMutation(mutationId) {
        var index = state.selectedMutations.indexOf(mutationId);
        if (index > -1) state.selectedMutations.splice(index, 1);
        else state.selectedMutations.push(mutationId);
        renderMutationList();
        calculate();
    }

    function currentMutationMultiplier() {
        if (state.selectedMutations.length === 0) return 1;
        if (state.selectedMutations.length === 1) {
            var single = findById(data.mutations, state.selectedMutations[0]);
            return single ? single.multiplier : 1;
        }
        return state.selectedMutations.reduce(function (total, id) {
            var mutation = findById(data.mutations, id);
            return total + (mutation ? mutation.multiplier : 0);
        }, 0);
    }

    function updateMutationCount() {
        var count = state.selectedMutations.length;
        var display = document.querySelector('.mutation-count');
        if (display) display.textContent = '(' + count + ' selected · ×' + currentMutationMultiplier().toFixed(2) + ')';
    }

    // ---------- Weight ----------

    function initializeWeightInput() {
        var slider = document.getElementById('weightSlider');
        var valueDisplay = document.getElementById('weightValue');
        var baseLabel = document.querySelector('.weight-base-label');

        slider.addEventListener('input', function (e) {
            var value = parseFloat(e.target.value);
            valueDisplay.textContent = value.toFixed(2);
            baseLabel.textContent = state.selectedPlant && Math.abs(value - state.selectedPlant.base_weight) < 0.01 ? '(base)' : '';
            state.customWeight = value;
            calculate();
        });
    }

    function updateWeightSlider() {
        var slider = document.getElementById('weightSlider');
        var valueDisplay = document.getElementById('weightValue');
        var baseLabel = document.querySelector('.weight-base-label');
        if (!state.selectedPlant) return;
        var baseWeight = state.selectedPlant.base_weight;
        slider.value = baseWeight;
        slider.max = Math.max(10, baseWeight * 3);
        valueDisplay.textContent = baseWeight.toFixed(2);
        baseLabel.textContent = '(base)';
        state.customWeight = baseWeight;
    }

    // ---------- Clear ----------

    function initializeClearButton() {
        document.getElementById('clearBtn').addEventListener('click', function () {
            state.selectedPlant = null;
            state.selectedVariant = 'none';
            state.selectedStage = 'ripened';
            state.ripenessMultiplier = 2.0;
            state.selectedMutations = [];
            state.customWeight = null;

            var weightSlider = document.getElementById('weightSlider');
            weightSlider.value = 1;
            document.getElementById('weightValue').textContent = '1.00';
            document.querySelector('.weight-base-label').textContent = '(base)';

            var ripenessSlider = document.getElementById('ripenessSlider');
            ripenessSlider.value = 2;
            document.querySelectorAll('[data-stage]').forEach(function (btn) {
                btn.classList.toggle('active', btn.dataset.stage === 'ripened');
            });
            document.querySelectorAll('[data-variant]').forEach(function (btn) {
                btn.classList.toggle('active', btn.dataset.variant === 'none');
            });

            hideResults();
            renderPlantList();
            renderMutationList();
        });
    }

    // ---------- Calculation and results ----------

    function calculate() {
        if (!state.selectedPlant) {
            hideResults();
            return;
        }
        var result;
        try {
            result = Calc.calculate(data, {
                plantId: state.selectedPlant.id,
                variantId: state.selectedVariant,
                ripenessMultiplier: state.ripenessMultiplier,
                weight: state.customWeight || state.selectedPlant.base_weight,
                mutationIds: state.selectedMutations
            });
        } catch (error) {
            console.error(error.message);
            return;
        }
        displayResults(result);
    }

    function displayResults(result) {
        var resultContent = document.getElementById('resultContent');
        var resultDetails = document.getElementById('resultDetails');
        resultContent.style.display = 'none';
        resultDetails.style.display = 'block';

        var plant = state.selectedPlant;
        var image = document.getElementById('resultPlantImage');
        image.src = plant.image;
        image.alt = plant.name;
        image.onerror = function () { this.src = '/calculator/images/plants/Placeholder.webp'; };
        document.getElementById('resultPlantName').textContent = (plant.emoji ? plant.emoji + ' ' : '') + plant.name;
        document.getElementById('resultSellPrice').textContent = result.finalValue.toLocaleString() + ' Shillings';

        var statusEl = document.getElementById('resultStatus');
        if (result.stackedMutations) {
            statusEl.innerHTML = '<span class="status-badge status-conflicting">Unverified</span> Mutation stacking assumes additive multipliers and has not been verified in-game.';
        } else {
            statusEl.innerHTML = '<span class="status-badge status-community_reported">Community Reported</span> Estimate based on community-reported data.';
        }

        var warningsEl = document.getElementById('resultWarnings');
        if (result.warnings.length > 0) {
            warningsEl.innerHTML = result.warnings.map(function (warning) {
                return '<p>⚠️ ' + escapeHtml(warning) + '</p>';
            }).join('');
            warningsEl.style.display = 'block';
        } else {
            warningsEl.style.display = 'none';
        }

        renderFormulaBreakdown(result);
    }

    function factorValues(result) {
        return {
            plant: result.plant.name,
            base_value: result.plant.baseValue.toLocaleString() + ' Shillings',
            weight: result.weight.toFixed(2) + ' kg (base ' + result.plant.baseWeight + ' kg)',
            weight_factor: '×' + result.weightFactor.toFixed(2),
            ripeness: result.stage.name + ' ×' + result.ripenessMultiplier.toFixed(1),
            variant: result.variant.name + ' ×' + result.variant.multiplier.toFixed(1),
            mutation: result.mutationCalculation,
            final_value: result.finalValue.toLocaleString() + ' Shillings'
        };
    }

    function renderFormulaBreakdown(result) {
        var container = document.getElementById('formulaSteps');
        var values = factorValues(result);
        var order = ['plant', 'base_value', 'weight', 'weight_factor', 'ripeness', 'variant', 'mutation', 'final_value'];

        container.innerHTML = order.map(function (key) {
            var info = FACTOR_INFO[key] || {};
            var explanation = info.explanation || '';
            if (key === 'mutation' && result.stackedMutations) {
                explanation += ' ' + result.warnings[result.warnings.length - 1];
            }
            return '<div class="formula-step-item">' +
                '<button type="button" class="formula-step" data-factor="' + key + '" aria-expanded="false">' +
                    '<span class="formula-step-label">' + escapeHtml(info.label || key) + '</span>' +
                    '<span class="formula-step-value">' + escapeHtml(values[key]) + '</span>' +
                '</button>' +
                '<div class="formula-step-explanation" hidden>' +
                    (info.formula ? '<p><strong>Formula:</strong> ' + escapeHtml(info.formula) + '</p>' : '') +
                    (info.source ? '<p><strong>Source:</strong> ' + escapeHtml(info.source) + '</p>' : '') +
                    '<p>' + escapeHtml(explanation) + '</p>' +
                '</div>' +
            '</div>';
        }).join('');

        container.querySelectorAll('.formula-step').forEach(function (button) {
            button.addEventListener('click', function () {
                var item = button.closest('.formula-step-item');
                var explanation = item.querySelector('.formula-step-explanation');
                var expanded = button.getAttribute('aria-expanded') === 'true';
                button.setAttribute('aria-expanded', String(!expanded));
                explanation.hidden = expanded;
            });
        });
    }

    function hideResults() {
        document.getElementById('resultContent').style.display = 'block';
        document.getElementById('resultDetails').style.display = 'none';
    }

    document.addEventListener('DOMContentLoaded', init);
}());
