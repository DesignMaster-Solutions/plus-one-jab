// Static files are served directly. Only /api/* runs here, one Durable Object per demo room.
import model from './site/model.json';
import { SAMPLES } from './samples.js';
import { Refused, addListing, answer, chip, match, newRoom, pay, redeem } from './room.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => LETTERS[n % 32]).join('');
const WEEK = 7 * 24 * 3600 * 1000;

export class Room {
  constructor(state) { this.state = state; }

  async alarm() { await this.state.storage.deleteAll(); }

  async fetch(request) {
    const url = new URL(request.url);
    const action = url.pathname.slice('/api/'.length);
    let input = {};
    if (request.method === 'POST') {
      const body = await request.text();
      if (body.length > 8000) return Response.json({ error: 'That is too long.' }, { status: 413 });
      try { input = JSON.parse(body); } catch { input = null; }
      if (!input || typeof input !== 'object') return Response.json({ error: 'Bad request.' }, { status: 400 });
    }
    const room = (action !== 'reset' && await this.state.storage.get('room')) || newRoom(model, SAMPLES);
    const now = new Date().toISOString();
    const post = {
      reset: () => null,
      listing: () => addListing(room, model, input),
      answer: () => answer(room, input),
      match: () => match(room, input),
      pay: () => pay(room, input, code(), now),
      chip: () => chip(room, input, code(), now),
      redeem: () => redeem(room, input, now),
    };
    try {
      if (request.method === 'GET' && action === 'room') return Response.json({ room });
      if (request.method !== 'POST' || !Object.hasOwn(post, action)) return Response.json({ error: 'Not found.' }, { status: 404 });
      const result = post[action]();
      if (action !== 'match') {
        await this.state.storage.put('room', room);
        await this.state.storage.setAlarm(Date.now() + WEEK);
      }
      return Response.json({ result, room });
    } catch (error) {
      if (error instanceof Refused) return Response.json({ error: error.message }, { status: 422 });
      throw error;
    }
  }
}

export default {
  async fetch(request, env) {
    const id = request.headers.get('x-room') || '';
    if (!/^[a-z0-9-]{16,40}$/.test(id)) return Response.json({ error: 'Missing room.' }, { status: 400 });
    const { success } = await env.LIMIT.limit({ key: request.headers.get('cf-connecting-ip') || 'local' });
    if (!success) return Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429 });
    return env.ROOM.get(env.ROOM.idFromName(id)).fetch(request);
  },
};
