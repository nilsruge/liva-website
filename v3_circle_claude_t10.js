// Take 10 (Claude for Nils): the idea form and the invitation button. Nothing leaves the browser:
// the idea is kept in this browser's storage (when allowed), the invitation goes to the clipboard.
(() => {
  const $ = (s) => document.querySelector(s);
  const page = 'https://nilsruge.github.io/liva-website/';
  const invitation = 'I found Liva: you just say what you need, and family or neighbours help. Have a look: ' + page;

  const form = $('#idea-form');
  if (form) {
    try { const saved = localStorage.getItem('liva-idea'); if (saved) $('#idea-text').value = saved; } catch {}
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = $('#idea-text').value.trim();
      if (!text) { $('#idea-result').textContent = 'Write one moment first.'; $('#idea-text').focus(); return; }
      try { localStorage.setItem('liva-idea', text); } catch {}
      $('#idea-result').textContent = 'Thank you. Your idea is saved on this device.';
    });
    // The footer's "Clear my demo choices" clears the idea too.
    const clear = $('#clear-choices');
    if (clear) clear.addEventListener('click', () => {
      try { localStorage.removeItem('liva-idea'); } catch {}
      form.reset(); $('#idea-result').textContent = '';
    });
  }

  const invite = $('#invite-copy');
  if (invite) invite.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(invitation); $('#invite-result').textContent = 'Invitation copied. Paste it into a message.'; }
    catch { $('#invite-result').textContent = invitation; }
  });
})();
