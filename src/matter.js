// The ledger: every unit of matter in the level is in exactly one place. Pictures never decide this, only this file does.
export const MAX = 10, CORE = 1;                       // the most you can carry; the part of you that can never leave

export class Ledger {
  constructor(body = 2) { this.body = body; this.minted = body; this.sources = {}; this.pieces = []; this.sockets = {}; this.given = 0; this.reserve = 0; this.lost = 0; this.next = 1; }
  /** Units that can leave your body right now. */
  get spare() { return this.body - CORE; }
  get room() { return MAX - this.body; }
  /** Everything there is. Always equals `minted`. */
  get total() { return this.body + this.given + this.reserve + this.lost + this.pieces.reduce((n, p) => n + p.units, 0) + Object.values(this.sockets).reduce((n, s) => n + s.held, 0); }

  /** New matter enters the level once per source, however often it is asked for. */
  mint(source, units, at) {
    if (this.sources[source]) return null;
    this.sources[source] = units; this.minted += units; return this.drop(units, at, { mine: false });
  }
  drop(units, at, more = {}) { const p = { id: this.next++, units, x: at.x, y: at.y ?? .2, z: at.z, state: 'rest', age: 0, mine: true, ...more }; this.pieces.push(p); return p; }
  /** One unit leaves the body as a loose piece. */
  detach(at, more) { if (this.spare < 1) return null; this.body--; return this.drop(1, at, more); }
  /** Take in as much of a piece as fits. Returns how many units went in. */
  absorb(piece) {
    if (!this.pieces.includes(piece)) return 0;
    const n = Math.min(piece.units, this.room); this.body += n; piece.units -= n;
    if (!piece.units) this.pieces.splice(this.pieces.indexOf(piece), 1); return n;
  }
  addSocket(id, need) { this.sockets[id] ??= { need, held: 0 }; }
  deposit(id) { const s = this.sockets[id]; if (!s || s.held >= s.need || this.spare < 1) return false; this.body--; s.held++; return true; }
  /** A thrown piece lands in a socket. */
  catch(id, piece) { const s = this.sockets[id]; if (!s || s.held >= s.need || piece.units !== 1 || !this.pieces.includes(piece)) return false; this.pieces.splice(this.pieces.indexOf(piece), 1); s.held++; return true; }
  /** Knock or call units out of a socket, back into the world. */
  eject(id, units, at, more) { const s = this.sockets[id], n = Math.min(units, s?.held ?? 0); if (!n) return []; s.held -= n; return Array.from({ length: n }, () => this.drop(1, at, more)); }
  /** Give units away for good. All or nothing, and never the core. */
  give(units) { if (units < 1 || this.spare < units) return false; this.body -= units; this.given += units; return true; }
  /** Spare matter for the retrofit. From a bin (once per source), or from your own body. It never comes back out. */
  bank(source, units) { if (this.sources[source]) return false; this.sources[source] = units; this.minted += units; this.reserve += units; return true; }
  commit(units) { if (units < 1 || this.spare < units) return false; this.body -= units; this.reserve += units; return true; }
  /** Leaving a room: your own pieces come with you, and anything else is left behind. */
  leave() {
    for (const p of [...this.pieces].filter(p => p.mine)) this.absorb(p);
    for (const id in this.sockets) { const s = this.sockets[id], n = Math.min(s.held, this.room); this.body += n; this.lost += s.held - n; s.held = 0; }
    for (const p of this.pieces) this.lost += p.units; this.pieces = [];
  }
  save() { return structuredClone({ ...this }); }
  static load(data) { return Object.assign(new Ledger(), structuredClone(data)); }
}
