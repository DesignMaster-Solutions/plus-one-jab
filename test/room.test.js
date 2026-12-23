import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Refused, addListing, answer, chip, match, newRoom, pay, redeem } from '../room.js';
import { CHIP, PRICE } from '../site/prices.js';
import { SAMPLES } from '../samples.js';

const model = JSON.parse(readFileSync(new URL('../site/model.json', import.meta.url)));
const room = () => newRoom(model, SAMPLES);
const byName = (r, name) => Object.values(r.animals).find((a) => a.name === name);

test('an owner is matched to the same species and the same step', () => {
  assert.equal(match(room(), { species: 'cat', step: 'vaccination' }).name, 'Tofu');
  assert.equal(match(room(), { species: 'dog', step: 'vaccination' }).name, 'Kopi');
});

test('an animal the rescuer has not answered for, or said no to, is never shown', () => {
  const r = room();
  for (const a of Object.values(r.animals)) if (a.name !== 'Mochi') answer(r, { id: a.id, needs: 'none' });
  assert.equal(match(r, { species: 'cat', step: 'visit' }), null);
  assert.throws(() => pay(r, { id: byName(r, 'Mochi').id, amount: 60 }, 'AAAAAA', 'now'), /not confirmed/);
});

test('one need is paid once, and a voucher is used once', () => {
  const r = room();
  const { id } = byName(r, 'Tofu');
  pay(r, { id, amount: 60 }, 'AAAAAA', 'now');
  assert.throws(() => pay(r, { id, amount: 60 }, 'BBBBBB', 'now'), /already paid/);
  assert.equal(redeem(r, { code: ' aaaaaa ' }, 'later').usedAt, 'later');
  assert.throws(() => redeem(r, { code: 'AAAAAA' }, 'later'), /already used/);
  assert.throws(() => redeem(r, { code: 'constructor' }, 'later'), /No voucher/);
});

test('only the demo animals have a photo, never a pasted listing', () => {
  const r = room();
  assert.equal(byName(r, 'Tofu').photo, 'tofu');
  const pasted = addListing(r, model, { name: 'X', species: 'cat', photo: '../x', listing: 'A calm grey cat who likes boxes.' });
  assert.equal(pasted.photo, undefined);
});

test('bad amounts and repeated listings are refused', () => {
  const r = room();
  const { id } = byName(r, 'Tofu');
  for (const amount of [0, -5, 1.5, 501, '60', NaN]) assert.throws(() => pay(r, { id, amount }, 'CCCCCC', 'now'), Refused);
  assert.throws(() => addListing(r, model, { ...SAMPLES[0], listing: SAMPLES[0].listing.toUpperCase() }), /already in the room/);
});

test('small gifts fill a pot, a full pot pays one need, and no ringgit is lost', () => {
  const r = room();
  r.pots = { vaccination: PRICE.vaccination - 2 * CHIP, deworming: 0, visit: 0 };
  const { id } = byName(r, 'Tofu');
  assert.equal(chip(r, { id }, 'AAAAAA', 'now').voucher, null);
  const { voucher } = chip(r, { id }, 'BBBBBB', 'now');
  assert.deepEqual([voucher.name, voucher.step, voucher.amount], ['Tofu', 'vaccination', PRICE.vaccination]);
  assert.equal(r.pots.vaccination, 0);
  assert.throws(() => chip(r, { id }, 'CCCCCC', 'now'), /already paid/);
  assert.equal(r.pots.vaccination, 0);
});

test('a pot outlives the animal it was shown with', () => {
  const r = room();
  const before = r.pots.vaccination;
  const { id } = byName(r, 'Tofu');
  chip(r, { id }, 'AAAAAA', 'now');
  answer(r, { id, needs: 'none' });
  assert.equal(r.pots.vaccination, before + CHIP);
  assert.throws(() => chip(r, { id }, 'BBBBBB', 'now'), /not confirmed/);
  const old = room();
  delete old.pots; // rooms saved before the pots existed
  chip(old, { id: byName(old, 'Tofu').id }, 'CCCCCC', 'now');
  assert.equal(old.pots.vaccination, CHIP);
});

test('an animal just confirmed is the next one an owner sees, ahead of an equal match', () => {
  const room = newRoom(model, SAMPLES);
  const luna = addListing(room, model, { name: 'Luna', species: 'cat', listing: 'She has flu, her eyes are swollen and the vet wants to see her again on Friday.' });
  assert.equal(match(room, { species: 'cat', step: 'visit' }).name, 'Biscuit');
  answer(room, { id: luna.id, needs: 'visit' });
  assert.equal(match(room, { species: 'cat', step: 'visit' }).name, 'Luna');
  assert.equal(match(room, { species: 'cat', step: 'vaccination' }).name, 'Tofu'); // the treatment still comes first
});
