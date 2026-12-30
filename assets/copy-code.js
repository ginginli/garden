'use strict';

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-copy-code]');
  if (!button) return;
  const code = button.getAttribute('data-copy-code');
  const original = button.getAttribute('data-copy-label') || button.textContent;
  const copied = button.getAttribute('data-copied-label') || 'Copied!';
  const failed = button.getAttribute('data-failed-label') || 'Failed';

  const show = (label, ok) => {
    button.textContent = label;
    button.style.background = ok ? 'rgba(132, 192, 97, 0.6)' : 'rgba(255, 100, 100, 0.4)';
    button.style.borderColor = ok ? 'rgba(132, 192, 97, 0.8)' : 'rgba(255, 100, 100, 0.6)';
    setTimeout(() => {
      button.textContent = original;
      button.style.background = '';
      button.style.borderColor = '';
    }, 2000);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code)
      .then(() => show(copied, true))
      .catch(() => show(failed, false));
    return;
  }
  const textArea = document.createElement('textarea');
  textArea.value = code;
  textArea.style.position = 'fixed';
  textArea.style.left = '-999999px';
  textArea.style.top = '-999999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (error) {
    ok = false;
  }
  document.body.removeChild(textArea);
  show(ok ? copied : failed, ok);
});
