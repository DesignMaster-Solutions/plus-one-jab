// What a demo room can do. Pure functions on one plain object, so the tests need no server.
import { CHIP, PRICE } from './site/prices.js';
import { read } from './site/reader.js';

export const STEPS = { vaccination: 'vaccination', deworming: 'deworming', visit: 'vet visit' };
const SPECIES = new Set(['cat', 'dog']);
const MAX_ANIMALS = 40;
const MAX_VOUCHERS = 100;

export class Refused extends Error {}
const refuse = (why) => { throw new Refused(why); };
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const words = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function addListing(room, model, input) {
  const name = text(input.name, 40) || refuse('Give the animal a name.');
  const listing = text(input.listing, 3000);
  if (listing.length < 20) refuse('Paste the listing text, at least a sentence.');
  if (!SPECIES.has(input.species)) refuse('Choose cat or dog.');
  if (Object.keys(room.animals).length >= MAX_ANIMALS) refuse('This demo room is full. Start it again.');
  if (Object.values(room.animals).some((a) => words(a.listing) === words(listing))) refuse('This listing is already in the room.');
  const found = read(listing, model);
  const id = `a${++room.next}`;
  room.animals[id] = {
    id, name, listing, species: input.species, vaccinated: input.vaccinated === true, dewormed: input.dewormed === true,
    flagged: Boolean(found?.flagged), chance: found && Math.round(found.chance * 100) / 100, passage: found?.passage ?? null, needs: null,
  };
  return room.animals[id];
}

// Only the rescuer decides what is still needed. The reader's flag just puts the question first.
export function answer(room, { id, needs }) {
  const animal = room.animals[id] || refuse('That animal is not in this room.');
  if (needs !== 'none' && !Object.hasOwn(STEPS, needs)) refuse('Choose what the animal still needs.');
  animal.needs = needs;
  animal.answered = room.answers = (room.answers ?? 0) + 1;
  return animal;
}

const waiting = (room, animal) => animal.needs && animal.needs !== 'none'
  && !Object.values(room.vouchers).some((v) => v.animal === animal.id && v.step === animal.needs);

// Same species and same step as the owner just paid for, then an animal that is ill, then any that waits. Ties: the need confirmed last.
export function match(room, { species, step }) {
  const rank = (a) => (a.species === species ? 2 : 0) + (a.needs === step ? 4 : a.needs === 'visit' ? 1 : 0);
  return Object.values(room.animals).filter((a) => waiting(room, a)).sort((a, b) => rank(b) - rank(a) || (b.answered ?? 0) - (a.answered ?? 0))[0] || null;
}

function payable(room, id) {
  const animal = room.animals[id] || refuse('That animal is not in this room.');
  if (!animal.needs || animal.needs === 'none') refuse('The rescuer has not confirmed a need for this animal.');
  if (!waiting(room, animal)) refuse('Someone has already paid for this one. Pick again.');
  if (Object.keys(room.vouchers).length >= MAX_VOUCHERS) refuse('This demo room is full. Start it again.');
  return animal;
}

export function pay(room, { id, amount }, code, now) {
  const animal = payable(room, id);
  if (!Number.isInteger(amount) || amount < 5 || amount > 500) refuse('Enter a whole amount from RM 5 to RM 500.');
  room.vouchers[code] = { code, animal: id, name: animal.name, step: animal.needs, amount, paidAt: now, usedAt: null };
  return room.vouchers[code];
}

// The pot belongs to the step, not to the animal, so nothing is stranded when an animal no longer needs it.
export function chip(room, { id }, code, now) {
  const { needs } = payable(room, id);
  room.pots ??= {};
  room.pots[needs] = (room.pots[needs] ?? 0) + CHIP;
  if (room.pots[needs] < PRICE[needs]) return { voucher: null };
  room.pots[needs] -= PRICE[needs];
  return { voucher: pay(room, { id, amount: PRICE[needs] }, code, now) };
}

export function redeem(room, { code }, now) {
  const key = text(code, 12).toUpperCase();
  const voucher = Object.hasOwn(room.vouchers, key) ? room.vouchers[key] : refuse('No voucher has this code.');
  if (voucher.usedAt) refuse('This voucher was already used. The clinic is not paid twice.');
  voucher.usedAt = now;
  return voucher;
}

export function newRoom(model, samples) {
  const room = { next: 0, animals: {}, vouchers: {}, pots: { vaccination: 50, deworming: 10, visit: 35 } }; // invented
  for (const { needs, photo, ...listing } of samples) {
    const animal = addListing(room, model, listing);
    animal.photo = photo; // set here only: a pasted listing cannot name an image
    if (needs) answer(room, { id: animal.id, needs });
  }
  return room;
}
