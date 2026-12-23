import { CHIP, PRICE } from './prices.js';

const $ = (id) => document.getElementById(id);
const STEP = { vaccination: 'Vaccination', deworming: 'Deworming', visit: 'Vet visit' };
let room;

function key() {
  try {
    if (!localStorage.room) localStorage.room = crypto.randomUUID();
    return localStorage.room;
  } catch { return (window.roomKey ||= crypto.randomUUID()); }
}

async function call(action, body) {
  const response = await fetch(`/api/${action}`, {
    method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { 'x-room': key(), 'content-type': 'application/json' },
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  room = data.room;
  return data.result;
}

// Runs one action: locks the button that started it and shows what went wrong.
async function run(button, work) {
  $('problem').hidden = true;
  if (button) button.disabled = true;
  try { await work(); } catch (error) {
    $('problem').textContent = error instanceof TypeError || error instanceof SyntaxError ? 'No connection to the demo. Try again.' : error.message;
    $('problem').hidden = false;
    $('problem').scrollIntoView({ block: 'center' });
  } finally { if (button) button.disabled = false; }
}

// All text goes in as text nodes: listings are pasted by strangers.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c != null));
  return node;
}

// Rooms made before the photos, and pasted listings, have none.
const photo = (animal) => animal.photo
  ? el('img', { className: 'photo', src: `photos/${animal.photo}.webp`, alt: `${animal.name}, a ${animal.species}`, onerror() { this.remove(); } }) : null;

const own = () => Object.fromEntries(new FormData($('own')));
let turn = 0;

async function showMatch() {
  const { species, step, amount } = own();
  document.querySelector('.mine').textContent = `${STEP[step]} · RM ${amount || '?'}`;
  const mine = ++turn;
  const animal = await call('match', { species, step });
  if (mine !== turn) return;
  if (!animal) {
    $('plusone').replaceChildren(el('h2', { textContent: 'Plus one' }), el('p', { textContent: 'No animal is waiting right now. A rescuer has to confirm a need first.' }));
    return;
  }
  const pay = el('button', { type: 'button', textContent: `Pay RM ${amount || '?'}` });
  pay.onclick = () => run(pay, async () => {
    if (!$('own').reportValidity()) return;
    const voucher = await call('pay', { id: animal.id, amount: Number(own().amount) });
    showVoucher(voucher);
    lists();
  });
  const pot = room.pots?.[animal.needs] ?? 0;
  const add = el('button', { type: 'button', className: 'quiet', textContent: `Add RM ${CHIP}` });
  add.onclick = () => run(add, async () => {
    const { voucher } = await call('chip', { id: animal.id });
    if (voucher) showVoucher(voucher); else await showMatch();
    lists();
  });
  $('plusone').replaceChildren(...[
    el('h2', { textContent: 'Plus one' }), photo(animal), el('p', { className: 'name', textContent: animal.name }),
    el('p', { textContent: `Needs now: ${STEP[animal.needs].toLowerCase()}. Confirmed by the rescuer.` }),
    animal.needs === 'visit' && step !== 'visit' ? el('p', { textContent: 'Vets usually wait until an ill animal is better before a jab, so this pays toward the visit.' }) : null,
    el('blockquote', { textContent: animal.listing }), el('div', { className: 'pay' }, pay, add),
    el('p', { className: 'pot' }, `${STEP[animal.needs]} pot: RM ${pot} of RM ${PRICE[animal.needs]}. RM ${CHIP} gifts add up here, and a full pot pays for one animal.`,
      el('progress', { max: PRICE[animal.needs], value: pot, ariaLabel: `${STEP[animal.needs]} pot` }))].filter(Boolean));
}

function showVoucher(voucher) {
  const again = el('button', { type: 'button', className: 'quiet', textContent: 'Find another animal' });
  again.onclick = () => run(again, showMatch);
  $('plusone').replaceChildren(...[
    el('h2', { textContent: 'Plus one' }), photo(room.animals[voucher.animal]),
    el('div', { className: 'sticker new' }, `${STEP[voucher.step]} · RM ${voucher.amount}`, el('br'), `for ${voucher.name}`),
    el('p', {}, 'Voucher ', el('strong', { className: 'code', textContent: voucher.code })),
    el('p', { textContent: 'It goes to the clinic, never to a person. You can see it in the Clinic tab, where it can be used once.' }), again].filter(Boolean));
}

function lists() {
  const animals = Object.values(room.animals).reverse();
  const open = animals.filter((a) => a.needs === null).sort((a, b) => (b.chance ?? 0) - (a.chance ?? 0));
  $('ask').replaceChildren(...open.map((a) => {
    const options = [['visit', 'Vet visit'], ...(a.vaccinated ? [] : [['vaccination', 'Vaccination']]), ...(a.dewormed ? [] : [['deworming', 'Deworming']]), ['none', 'Nothing now']];
    return el('li', {}, photo(a), el('strong', { textContent: a.name }),
      el('p', { textContent: a.flagged ? `The text mentions illness or a vet. ${Math.round(a.chance * 100)}% chance it is still a need.` : 'The text gives no sign of illness now.' }),
      a.flagged ? el('blockquote', { textContent: a.passage }) : null,
      el('p', { textContent: `What does ${a.name} still need?` }),
      el('div', { className: 'choices' }, ...options.map(([needs, label]) => {
        const button = el('button', { type: 'button', className: 'quiet', textContent: label });
        button.onclick = () => run(button, async () => { await call('answer', { id: a.id, needs }); lists(); await showMatch(); });
        return button;
      })));
  }));
  if (!open.length) $('ask').append(el('li', { textContent: 'Nothing waiting. Paste a listing to add one.' }));
  $('answered').replaceChildren(...animals.filter((a) => a.needs).map((a) =>
    el('li', { textContent: `${a.name}: ${a.needs === 'none' ? 'nothing now' : STEP[a.needs].toLowerCase()}` })));
  const vouchers = Object.values(room.vouchers).reverse();
  $('vouchers').replaceChildren(...vouchers.map((v) => el('li', {}, el('strong', { textContent: v.code }),
    el('p', { textContent: `${v.name}, ${STEP[v.step].toLowerCase()}, RM ${v.amount}. ${v.usedAt ? 'Used.' : 'Not used yet.'}` }))));
  if (!vouchers.length) $('vouchers').append(el('li', { textContent: 'None yet. Pay for one in the Owner tab.' }));
}

$('own').addEventListener('input', () => run(null, showMatch));
$('own').addEventListener('submit', (event) => event.preventDefault());
$('listing').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  const input = Object.fromEntries(new FormData(form));
  run(event.submitter, async () => {
    await call('listing', { ...input, vaccinated: form.vaccinated.checked, dewormed: form.dewormed.checked });
    form.reset();
    lists();
    $('ask').scrollIntoView({ block: 'nearest' });
  });
});
$('redeem').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  $('done').textContent = '';
  run(event.submitter, async () => {
    const voucher = await call('redeem', { code: form.code.value });
    $('done').textContent = `Done: ${STEP[voucher.step].toLowerCase()} for ${voucher.name}. RM ${voucher.amount} goes to the clinic (simulated).`;
    form.reset();
    lists();
  });
});
$('reset').onclick = (event) => run(event.target, async () => { await call('reset', {}); lists(); await showMatch(); });

function tab() {
  const id = ['owner', 'rescuer', 'clinic'].find((name) => `#${name}` === location.hash) || 'owner';
  for (const section of document.querySelectorAll('main section')) section.hidden = section.id !== id;
  for (const link of document.querySelectorAll('nav a')) link.toggleAttribute('aria-current', link.hash === `#${id}`);
  $('problem').hidden = true;
  scrollTo(0, 0);
}
addEventListener('hashchange', tab);
tab();
run(null, async () => { await showMatch(); lists(); });
