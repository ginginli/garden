(function () {
    'use strict';

    function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(text);
        }
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        var copied = false;
        try {
            copied = document.execCommand('copy');
        } catch (error) {
            copied = false;
        }
        document.body.removeChild(area);
        return copied ? Promise.resolve() : Promise.reject(new Error('Copy failed'));
    }

    document.querySelectorAll('.data-card').forEach(function (card) {
        var status = card.querySelector('.copy-status');
        card.querySelectorAll('button[data-copy-citation], button[data-copy-data]').forEach(function (button) {
            button.addEventListener('click', function () {
                var isCitation = button.hasAttribute('data-copy-citation');
                var text = isCitation ? button.dataset.citation : button.dataset.payload;
                copyText(text).then(function () {
                    if (status) status.textContent = isCitation ? 'Citation copied.' : 'Data copied.';
                }, function () {
                    if (status) status.textContent = 'Copy failed — select the value above manually.';
                });
            });
        });
    });
})();
