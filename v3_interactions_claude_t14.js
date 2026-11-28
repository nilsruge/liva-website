'use strict';
// Take 14 (Claude for Nils): copy of codex t7 for a site with several pages. A missing element returns a
// detached stand-in, so code for sections that live on another page does nothing instead of stopping the script.
const $ = (selector) => document.querySelector(selector) || document.createElement(selector.includes('form') ? 'form' : selector.includes('dialog') ? 'dialog' : 'div');
const storageKey = 'liva-jan-luca-prototype-t1';
let saved = {};
let storageAvailable = true;
try { saved = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; if(typeof saved !== 'object' || Array.isArray(saved)) saved = {}; } catch { storageAvailable = false; saved = {}; }
function persist() { try { localStorage.setItem(storageKey, JSON.stringify(saved.remember ? saved : (typeof saved.vote === 'string' ? {vote:saved.vote} : {}))); storageAvailable = true; return true; } catch { storageAvailable = false; return false; } }
const menu = $('.menu-toggle');
const navigation = $('#navigation');
function closeMenu() { menu.setAttribute('aria-expanded', 'false'); navigation.classList.remove('open'); }
menu.addEventListener('click', () => { const open = menu.getAttribute('aria-expanded') !== 'true'; menu.setAttribute('aria-expanded', String(open)); navigation.classList.toggle('open', open); });
navigation.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if(e.key === 'Escape' && navigation.classList.contains('open')) { closeMenu(); menu.focus(); } });
window.matchMedia('(min-width: 761px)').addEventListener('change', e => { if(e.matches) closeMenu(); });
const stories = {
 groceries: { wish:'“Liva, I need milk and bread.”', kind:'GROCERIES', title:'Milk & bread', description:'Margaret needs a few groceries. Who can bring them?', person:'Anna', time:'tomorrow at 5 pm', response:'Anna will bring your milk and bread tomorrow at 5 pm.' },
 ride: { wish:'“Liva, I need a ride to the doctor on Tuesday.”', kind:'A RIDE', title:'A ride to the doctor', description:'Margaret needs a lift on Tuesday. Who can take her?', person:'Tom', time:'on Tuesday at 9 am', response:'Tom will pick you up on Tuesday at 9 am.' },
 repair: { wish:'“Liva, the light bulb in the hallway needs changing.”', kind:'HELP AT HOME', title:'A new hallway light bulb', description:'Margaret would like a hand changing a light bulb.', person:'Tom', time:'tomorrow at 11 am', response:'Tom will come and change the light bulb tomorrow at 11 am.' }
};
let scenario = 'groceries';
let step = 0;
function renderDemo() {
 const s = stories[scenario];
 $('#demo-wish').textContent = s.wish;
 $('#task-kind').textContent = s.kind;
 $('#task-title').textContent = s.title;
 $('#task-description').textContent = step === 0 ? 'When Margaret asks, her circle can see what she needs.' : s.description;
 $('#task-status').textContent = ['Waiting for a wish', 'Needs someone', 'Taken by ' + s.person][step];
 $('#task-status').className = 'status' + (step === 1 ? ' open' : step === 2 ? ' taken' : '');
 $('#demo-response').textContent = ['A small wish, said out loud.', 'Her circle can now see the wish. Someone can tap “I’ll do it”.', s.response][step];
 $('#take-task').hidden = step !== 1;
 $('#take-task').textContent = `I'll do it — as ${s.person} ✓`;
 $('#task-confirmation').hidden = step !== 2;
 $('#task-confirmation').textContent = `${s.person} is coming ${s.time}. Liva has told Margaret.`;
 $('#step-label').textContent = ['01 / Say the wish', '02 / Her circle sees the wish', '03 / She knows who is coming'][step];
 $('#next-step').hidden = step !== 0;
 document.querySelectorAll('.scenario').forEach(b => { const active = b.dataset.scenario === scenario; b.classList.toggle('active',active); b.setAttribute('aria-pressed',String(active)); });
}
document.querySelectorAll('.scenario').forEach(b => b.addEventListener('click', () => { scenario = b.dataset.scenario; step = 0; renderDemo(); }));
$('#next-step').addEventListener('click', () => { step = 1; renderDemo(); $('#take-task').focus({preventScroll:true}); });
$('#take-task').addEventListener('click', () => { step = 2; renderDemo(); $('#reset-demo').focus({preventScroll:true}); });
$('#reset-demo').addEventListener('click', () => { step = 0; renderDemo(); $('#next-step').focus({preventScroll:true}); });
const dialog = $('#join-dialog');
let currentTier = 'The journey';
let dialogOpener = null;
function closeDialog() { dialog.close(); }
document.querySelectorAll('[data-join]').forEach(b => b.addEventListener('click', () => {
 dialogOpener = b; currentTier = b.dataset.join; $('#chosen-tier').textContent = currentTier;
 $('#join-form').hidden = false; $('#join-success').hidden = true;
 const relationship = typeof saved.relationship === 'string' ? saved.relationship : '';
 $('#relationship').value = relationship;
 $('#feedback').value = typeof saved.feedback === 'string' ? saved.feedback : '';
 $('#remember-interest').checked = saved.remember === true;
 closeMenu(); dialog.showModal(); document.body.classList.add('modal-open');
}));
$('#close-dialog').addEventListener('click', closeDialog);
$('#back-to-story').addEventListener('click', closeDialog);
dialog.addEventListener('close', () => { document.body.classList.remove('modal-open'); dialogOpener?.focus({preventScroll:true}); });
dialog.addEventListener('click', e => { if(e.target === dialog) { const r = dialog.getBoundingClientRect(); if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeDialog(); } });
$('#join-form').addEventListener('submit', e => {
 e.preventDefault(); if(!e.currentTarget.reportValidity()) return;
 saved.tier = currentTier; saved.relationship = $('#relationship').value; saved.feedback = $('#feedback').value.trim();
 saved.remember = $('#remember-interest').checked;
 let stored = false;
 if(saved.remember) stored = persist();
 else { const visit = saved; saved = typeof saved.vote === 'string' ? {vote:saved.vote} : {}; persist(); saved = visit; }
 $('#join-form').hidden = true; $('#join-success').hidden = false;
 $('#join-success h3').textContent = stored ? 'Your demo interest is saved.' : 'Your demo interest is ready for this visit.';
 $('#join-success p').textContent = stored ? 'You can explore another reward or return to the story. Nothing has been sent, booked or charged.' : (saved.remember ? 'Browser storage is unavailable. ' : '') + 'This interest lasts for this visit. Download a note if you would like to keep it. Nothing has been sent, booked or charged.';
 $('#back-to-story').focus();
});
const voteChoices = Array.from(document.querySelectorAll('input[name="priority"]'));
const existingVote = voteChoices.find(input => input.value === saved.vote);
if(existingVote) { existingVote.checked = true; $('#vote-result').textContent = `Your saved demo choice: ${existingVote.value}. You can change it.`; }
$('#vote-form').addEventListener('submit', e => {
 e.preventDefault(); if(!e.currentTarget.reportValidity()) return;
 const checked = voteChoices.find(input => input.checked); if(!checked) return;
 saved.vote = checked.value; const stored = persist();
 $('#vote-result').textContent = `${stored ? 'Saved on this device' : 'Selected for this visit'}: ${checked.value}. No vote has been sent to the team.`;
});
$('#clear-choices').addEventListener('click', () => {
 saved = {}; try { localStorage.removeItem(storageKey); } catch { /* This visit can still be reset when browser storage is disabled. */ }
 $('#vote-form').reset(); $('#join-form').reset(); $('#vote-result').textContent = '';
 $('#clear-result').textContent = 'Your demo choices are cleared.';
});
renderDemo();

const websiteURL = 'https://nilsruge.github.io/liva-website/';
$('#download-feedback').addEventListener('click', () => {
 const note = ['Liva — my demo feedback', '', 'Interest: ' + (saved.tier || currentTier), 'Connection: ' + (saved.relationship || ''), 'An everyday thing I would make easier:', saved.feedback || '(No comment added.)', '', 'This note was downloaded locally. Nothing was sent to the team.', websiteURL].join('\n');
 const url = URL.createObjectURL(new Blob([note], {type:'text/plain;charset=utf-8'}));
 const link = document.createElement('a'); link.href = url; link.download = 'liva-my-feedback.txt'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
const info = $('#info-dialog');
$('#site-info').addEventListener('click', () => { info.showModal(); document.body.classList.add('modal-open'); });
$('#close-info').addEventListener('click', () => info.close());
info.addEventListener('close', () => { document.body.classList.remove('modal-open'); $('#site-info').focus({preventScroll:true}); });
$('#info-clear').addEventListener('click', () => { $('#clear-choices').click(); $('#info-result').textContent = 'Your interest and vote are cleared. App sample wishes reset on reload.'; });
$('#share-story').addEventListener('click', async () => {
 try { await navigator.clipboard.writeText(websiteURL); $('#share-result').textContent = 'Website link copied.'; }
 catch { $('#share-link').hidden = false; $('#share-link').focus(); $('#share-link').select(); $('#share-result').textContent = 'Select and copy the website link below.'; }
});
// Close the mobile menu when clicking away or leaving it with the keyboard.
document.addEventListener('click', e => { if(!navigation.contains(e.target) && !menu.contains(e.target)) closeMenu(); });
navigation.addEventListener('focusout', () => queueMicrotask(() => { if(!navigation.contains(document.activeElement) && document.activeElement !== menu) closeMenu(); }));
