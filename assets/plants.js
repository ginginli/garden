(function () {
    'use strict';

    var searchInput = document.getElementById('plantSearch');
    var raritySelect = document.getElementById('plantRarity');
    var valueSelect = document.getElementById('plantValue');
    var harvestSelect = document.getElementById('plantHarvest');
    var status = document.getElementById('plantFilterStatus');
    var table = document.getElementById('plantTable');
    if (!searchInput || !raritySelect || !valueSelect || !harvestSelect || !status || !table) return;

    var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr'));

    function applyFilters() {
        var query = searchInput.value.trim().toLowerCase();
        var rarity = raritySelect.value;
        var valueRange = valueSelect.value;
        var harvest = harvestSelect.value;
        var visible = 0;

        rows.forEach(function (row) {
            var matches = true;
            if (query && row.dataset.name.indexOf(query) === -1) matches = false;
            if (rarity !== 'all' && row.dataset.rarity !== rarity) matches = false;
            if (valueRange !== 'all' && row.dataset.valueRange !== valueRange) matches = false;
            if (harvest !== 'all' && row.dataset.harvest !== harvest) matches = false;
            row.hidden = !matches;
            if (matches) visible += 1;
        });

        status.textContent = 'Showing ' + visible + ' of ' + rows.length + ' plants';
    }

    searchInput.addEventListener('input', applyFilters);
    raritySelect.addEventListener('change', applyFilters);
    valueSelect.addEventListener('change', applyFilters);
    harvestSelect.addEventListener('change', applyFilters);
})();
