// Lantern Duel — an original card game of ember, tide, leaf and star.
// Duel three lantern keepers: pick a card each round, the favoured suit
// gains +3 power, the loser takes damage, and suit abilities bend the duel
// (Burn, Mend, Guard, Foresight). First to snuff out the other's lanterns
// — 30 life — wins. Played with mouse or keyboard, fully offline.

import { W, H, SUITS, SUIT_ORDER, KEEPERS, PLAYER_LIFE, HAND_SIZE,
         buildDeck, powerAgainst, seededRng } from './config.js';
import { drawBackground, drawCardFace, drawCardBack, drawKeeper, drawLantern,
         drawSuitIcon, roundRect, hexA, CARD_W, CARD_H } from './art.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
let rng = seededRng(seed);

const state = {
  screen: 'title',          // title | play | win | loss
  keeperIndex: 0,
  phase: 'choose',          // choose | reveal | banner
  player: null,
  foe: null,
  round: 1,
  score: 0,
  streak: 0,
  selected: 2,
  hover: -1,
  played: null,             // { mine, theirs, myPower, foePower, notes, result, damage }
  revealAt: 0,
  message: '',
  messageAt: 0,
  peekIndex: -1,
  stats: { won: 0, lost: 0, tied: 0, bestStreak: 0 },
  help: false,
  particles: [],
  floaters: [],
  shake: 0,
  buttons: [],
  startedAt: performance.now(),
};

function newSide(life) {
  return { life, maxLife: life, shield: 0, hand: [], deck: buildDeck(rng), discard: 0 };
}

function drawUp(side) {
  while (side.hand.length < HAND_SIZE && side.deck.length > 0) {
    side.hand.push(side.deck.pop());
  }
}

function startDuel(keeperIndex, keepScore = false) {
  const keeper = KEEPERS[keeperIndex];
  state.keeperIndex = keeperIndex;
  state.player = newSide(PLAYER_LIFE);
  state.foe = newSide(keeper.life);
  drawUp(state.player);
  drawUp(state.foe);
  state.round = 1;
  state.streak = 0;
  state.selected = Math.min(2, state.player.hand.length - 1);
  state.played = null;
  state.phase = 'choose';
  state.peekIndex = -1;
  state.stats = { won: 0, lost: 0, tied: 0, bestStreak: 0 };
  if (!keepScore) state.score = 0;
  state.screen = 'play';
  setMessage(`${keeper.name}: ${keeper.taunt}`);
}

function setMessage(text) {
  state.message = text;
  state.messageAt = performance.now();
}

// The keeper picks a card: smarter keepers weigh each card against the
// player's visible-ish hand (they know the suits in play, not the ranks
// they cannot see — smarts blends best play with a random pick).
function keeperPick() {
  const hand = state.foe.hand;
  const keeper = KEEPERS[state.keeperIndex];
  if (rng() > keeper.smarts) return Math.floor(rng() * hand.length);
  let best = 0;
  let bestScore = -Infinity;
  hand.forEach((card, i) => {
    let expected = 0;
    for (const mine of state.player.hand) {
      expected += powerAgainst(card, mine).power - powerAgainst(mine, card).power;
    }
    expected /= Math.max(1, state.player.hand.length);
    // keep the very biggest card for later unless it clearly wins now
    const score = expected - (card.rank === 9 ? 0.6 : 0) + rng() * 0.8;
    if (score > bestScore) { bestScore = score; best = i; }
  });
  return best;
}

function burst(x, y, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const v = 60 + rng() * 260;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.7 + rng() * 0.6, born: performance.now(), color,
      size: 2 + rng() * 4,
    });
  }
}

function floater(x, y, text, color) {
  state.floaters.push({ x, y, text, color, born: performance.now() });
}

function hurt(side, amount, x, y) {
  const blocked = Math.min(side.shield, amount);
  side.shield -= blocked;
  const dealt = amount - blocked;
  side.life = Math.max(0, side.life - dealt);
  if (blocked > 0) floater(x, y - 34, `shield blocks ${blocked}`, '#9fd8e8');
  if (dealt > 0) floater(x, y, `-${dealt} life`, '#ff8a7a');
  return dealt;
}

function playCard(index) {
  if (state.screen !== 'play' || state.phase !== 'choose') return;
  if (index < 0 || index >= state.player.hand.length) return;
  const mine = state.player.hand.splice(index, 1)[0];
  const foeIndex = keeperPick();
  const theirs = state.foe.hand.splice(foeIndex, 1)[0];
  state.peekIndex = -1;

  const my = powerAgainst(mine, theirs);
  const fo = powerAgainst(theirs, mine);
  let result = 'tie';
  if (my.power > fo.power) result = 'win';
  if (my.power < fo.power) result = 'lose';
  const diff = Math.abs(my.power - fo.power);
  let damage = result === 'tie' ? 2 : 2 + diff;

  state.played = { mine, theirs, myPower: my.power, foePower: fo.power,
                   myNote: my.note, foeNote: fo.note, result, damage };
  state.phase = 'reveal';
  state.revealAt = performance.now();
  sfx.flip();
  setTimeout(() => resolveRound(), shot ? 0 : 1150);
}

function resolveRound() {
  const p = state.played;
  if (!p || state.phase !== 'reveal') return;
  const mine = p.mine;
  const theirs = p.theirs;
  state.player.discard++;
  state.foe.discard++;

  if (p.result === 'win') {
    let dmg = p.damage;
    if (mine.suit === 'ember') dmg += 1;               // Burn
    hurt(state.foe, dmg, 880, 300);
    if (mine.suit === 'tide') {                        // Mend
      state.player.life = Math.min(state.player.maxLife, state.player.life + 2);
      floater(400, 470, '+2 life · Mend', '#7fe3c8');
      sfx.heal();
    }
    if (mine.suit === 'star' && state.foe.hand.length) { // Foresight
      state.peekIndex = Math.floor(rng() * state.foe.hand.length);
      floater(640, 210, 'Foresight: a foe card is revealed', '#fbeecb');
      sfx.peek();
    }
    state.streak++;
    state.stats.bestStreak = Math.max(state.stats.bestStreak, state.streak);
    state.stats.won++;
    const gained = 40 + dmg * 10 + state.streak * 15;
    state.score += gained;
    floater(640, 150, `+${gained} score`, '#f2c14e');
    setMessage(mine.suit === 'ember'
      ? `${mine.name} burns through for ${dmg}!`
      : `${mine.name} wins the clash — ${dmg} damage!`);
    burst(880, 330, SUITS[mine.suit].color);
    sfx.clash(true);
  } else if (p.result === 'lose') {
    hurt(state.player, p.damage, 400, 470);
    if (mine.suit === 'leaf') {                        // Guard
      state.player.shield += 3;
      floater(400, 520, '+3 shield · Guard', '#9fe8b0');
      sfx.shield();
    }
    if (theirs.suit === 'tide') {
      state.foe.life = Math.min(state.foe.maxLife, state.foe.life + 2);
      floater(880, 250, 'keeper mends +2', '#7fe3c8');
    }
    if (theirs.suit === 'ember') hurt(state.player, 1, 400, 500);
    state.streak = 0;
    state.stats.lost++;
    setMessage(`${theirs.name} takes the clash — you lose ${p.damage} life.`);
    burst(400, 470, SUITS[theirs.suit].color);
    state.shake = 9;
    sfx.clash(false);
    sfx.hurt();
  } else {
    hurt(state.player, 2, 400, 470);
    hurt(state.foe, 2, 880, 300);
    if (mine.suit === 'leaf') { state.player.shield += 3; sfx.shield(); }
    state.streak = 0;
    state.stats.tied++;
    state.score += 15;
    setMessage('A dead-even clash — both lanterns gutter for 2.');
    burst(640, 380, '#fbeecb', 18);
    sfx.clash(false);
  }

  drawUp(state.player);
  drawUp(state.foe);
  state.round++;
  state.selected = Math.min(state.selected, Math.max(0, state.player.hand.length - 1));
  state.phase = 'banner';
  setTimeout(() => endCheck(), shot ? 0 : 1250);
}

function endCheck() {
  const playerOut = state.player.life <= 0 ||
    (state.player.hand.length === 0 && state.player.deck.length === 0);
  const foeOut = state.foe.life <= 0 ||
    (state.foe.hand.length === 0 && state.foe.deck.length === 0);
  if (!playerOut && !foeOut) {
    state.played = null;
    state.phase = 'choose';
    return;
  }
  const won = foeOut && (!playerOut || state.player.life >= state.foe.life);
  if (won) {
    state.score += 300 + state.player.life * 10;
    state.screen = 'win';
    sfx.win();
    burst(640, 300, '#f2c14e', 60);
    burst(440, 380, '#ff7a3c', 40);
    burst(840, 380, '#38b6d3', 40);
  } else {
    state.screen = 'loss';
    sfx.lose();
  }
  saveBest();
}

function saveBest() {
  try {
    const best = Number(localStorage.getItem('lantern-duel-best') || 0);
    if (state.score > best) localStorage.setItem('lantern-duel-best', String(state.score));
  } catch { /* private mode: no save, no fuss */ }
}

function bestScore() {
  try { return Number(localStorage.getItem('lantern-duel-best') || 0); }
  catch { return 0; }
}

// ---- layout helpers -------------------------------------------------------

function handPositions(count, cx, cy, spread, arc) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const k = count === 1 ? 0 : i / (count - 1) - 0.5;
    out.push({ x: cx + k * spread, y: cy + Math.abs(k) * arc, rot: k * 0.16 });
  }
  return out;
}

function button(id, x, y, w, h, label, opts = {}) {
  state.buttons.push({ id, x, y, w, h });
  const hovered = state.mouse.x >= x && state.mouse.x <= x + w &&
                  state.mouse.y >= y && state.mouse.y <= y + h;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, x + 3, y + 5, w, h, 14); ctx.fill();
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, hovered ? '#ffb35c' : '#f28c3c');
  grad.addColorStop(1, hovered ? '#f28c3c' : '#d96a1e');
  ctx.fillStyle = opts.ghost ? 'rgba(20,28,68,0.85)' : grad;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = opts.ghost ? 'rgba(251,238,203,0.6)' : '#ffe2b0';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.fillStyle = opts.ghost ? '#fbeecb' : '#fff8ea';
  ctx.font = `700 ${opts.size || 21}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function panel(x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(13,18,48,${alpha})`;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(242,193,78,0.45)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

function lifeBar(x, y, w, side, color, label, alignRight = false) {
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#fbeecb';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillText(label, alignRight ? x + w : x, y - 14);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  roundRect(ctx, x, y, w, 18, 9); ctx.fill();
  const frac = Math.max(0, side.life / side.maxLife);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(1, hexA(color, 0.65));
  ctx.fillStyle = grad;
  if (frac > 0) { roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 14, 7); ctx.fill(); }
  ctx.strokeStyle = 'rgba(251,238,203,0.5)';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x, y, w, 18, 9); ctx.stroke();
  ctx.fillStyle = '#fff8ea';
  ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${side.life} / ${side.maxLife} life${side.shield ? `   ·   shield ${side.shield}` : ''}`,
               x + w / 2, y + 10);
  ctx.restore();
}

// ---- screens ---------------------------------------------------------------

function drawTitle(t) {
  drawBackground(ctx, t, 0.12);
  // fan of the four suit aces
  const fan = [
    { suit: 'tide', rank: 7 }, { suit: 'ember', rank: 9 },
    { suit: 'star', rank: 8 }, { suit: 'leaf', rank: 6 },
  ].map((c) => ({ ...c, name: SUITS[c.suit].names[c.rank - 1], cost: Math.ceil(c.rank / 3) }));
  fan.forEach((card, i) => {
    const k = i - 1.5;
    drawCardFace(ctx, card, 640 + k * 128, 468 + Math.abs(k) * 16,
                 { scale: 0.92, rot: k * 0.13, glow: i === 1 });
  });

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.font = '900 92px Georgia, serif';
  ctx.fillText('LANTERN DUEL', 644, 158);
  const title = ctx.createLinearGradient(0, 105, 0, 205);
  title.addColorStop(0, '#fff3c4');
  title.addColorStop(0.55, '#f2c14e');
  title.addColorStop(1, '#e07b2a');
  ctx.fillStyle = title;
  ctx.fillText('LANTERN DUEL', 640, 152);
  ctx.fillStyle = '#fbeecb';
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillText('a card game of ember, tide, leaf and star', 640, 216);

  // suit ring legend
  const ringY = 268;
  SUIT_ORDER.forEach((suitId, i) => {
    const x = 640 + (i - 1.5) * 190;
    drawSuitIcon(ctx, suitId, x - 52, ringY, 17, SUITS[suitId].color);
    ctx.fillStyle = '#fbeecb';
    ctx.font = '700 19px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${SUITS[suitId].label} ${SUITS[suitId].verb}`, x - 26, ringY);
    ctx.fillStyle = 'rgba(251,238,203,0.75)';
    ctx.font = '17px Georgia, serif';
    ctx.fillText(SUITS[SUITS[suitId].beats].label, x - 26, ringY + 24);
    if (i < 3) {
      ctx.fillStyle = '#f2c14e';
      ctx.font = '900 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('›', x + 95, ringY + 10);
    }
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(251,238,203,0.9)';
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Favoured suit gains +3 power · loser takes damage · snuff out the keeper’s 30 life',
               640, 330);

  button('play', 515, 596, 250, 58, '▶  Light the lanterns');
  button('help', 790, 596, 170, 58, 'How to play', { ghost: true, size: 18 });
  const best = bestScore();
  if (best > 0) {
    ctx.fillStyle = 'rgba(251,238,203,0.8)';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Best score: ${best}`, 640, 684);
  }
  if (state.help) drawHelp();
}

function drawHelp() {
  ctx.fillStyle = 'rgba(5,8,24,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(290, 92, 700, 536, 0.96);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c14e';
  ctx.font = '900 36px Georgia, serif';
  ctx.fillText('How to play', 640, 142);
  const lines = [
    'Each round, play one card from your hand of five.',
    'The keeper answers with a card of their own.',
    '',
    'Ember burns Leaf · Leaf shades Star · Star pulls Tide · Tide douses Ember',
    'The favoured card gains +3 power. Higher power wins the clash;',
    'the loser takes 2 + the difference in damage. A tie gutters both for 2.',
    '',
    'Suit abilities, when your card wins (Leaf: when it does not):',
    'Ember — Burn: +1 damage      Tide — Mend: heal 2 life',
    'Leaf — Guard: +3 shield       Star — Foresight: peek a foe card',
    '',
    'Win streaks earn bonus score. Beat all three keepers:',
    'Pip the Pond Keeper, Mara of Embers, and the Lantern Warden.',
    '',
    'Mouse: click a card.  Keys: ← → or 1–5 select, Enter play,',
    'H help · M mute · R restart duel · Esc title.',
  ];
  ctx.font = '19px Georgia, serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = line.includes('burns') ? '#ffd9c2' : '#fbeecb';
    ctx.fillText(line, 640, 192 + i * 27);
  });
  button('close-help', 545, 556, 190, 50, 'Back to the table', { size: 18 });
}

function drawPlay(t) {
  const keeper = KEEPERS[state.keeperIndex];
  drawBackground(ctx, t);
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((rng() - 0.5) * state.shake, (rng() - 0.5) * state.shake);
    state.shake *= 0.86;
    if (state.shake < 0.4) state.shake = 0;
  }

  // keeper portrait + life (top left), score (top right)
  drawKeeper(ctx, keeper, 104, 118, 58, t);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff8ea';
  ctx.font = '900 23px Georgia, serif';
  ctx.fillText(keeper.name, 182, 82);
  ctx.fillStyle = 'rgba(251,238,203,0.8)';
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillText(keeper.title, 182, 108);
  lifeBar(182, 142, 300, state.foe, keeper.color, 'Keeper’s lanterns');

  panel(958, 52, 272, 104);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f2c14e';
  ctx.font = '900 30px Georgia, serif';
  ctx.fillText(`Score ${state.score}`, 1094, 84);
  ctx.fillStyle = '#fbeecb';
  ctx.font = '17px Georgia, serif';
  ctx.fillText(`Round ${state.round} · Keeper ${state.keeperIndex + 1} of 3`, 1094, 114);
  ctx.fillText(state.streak > 1 ? `Win streak ×${state.streak}` : 'No streak yet', 1094, 138);

  // foe hand (backs, one possibly revealed by Foresight)
  const foePos = handPositions(state.foe.hand.length, 640, 138, 350, 20);
  state.foe.hand.forEach((card, i) => {
    if (i === state.peekIndex) {
      drawCardFace(ctx, card, foePos[i].x, foePos[i].y, { scale: 0.55, rot: foePos[i].rot, glow: true });
    } else {
      drawCardBack(ctx, foePos[i].x, foePos[i].y, { scale: 0.55, rot: foePos[i].rot });
    }
  });
  ctx.fillStyle = 'rgba(251,238,203,0.85)';
  ctx.font = '16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Keeper’s hand · deck ${state.foe.deck.length}`, 640, 66);

  // decks at the table edges
  drawCardBack(ctx, 128, 392, { scale: 0.72, rot: -0.06 });
  ctx.fillStyle = '#fbeecb';
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`Your deck ${state.player.deck.length}`, 128, 486);
  drawCardBack(ctx, 1152, 392, { scale: 0.72, rot: 0.06 });
  ctx.fillText(`Keeper deck ${state.foe.deck.length}`, 1152, 486);

  // centre: the clash, or the prompt
  if (state.played) {
    const p = state.played;
    const age = Math.min(1, (performance.now() - state.revealAt) / 450);
    const slide = shot ? 1 : age;
    drawCardFace(ctx, p.theirs, 640 + (1 - slide) * 260 + 118, 356,
                 { scale: 0.98, rot: 0.05, dim: p.result === 'win' });
    drawCardFace(ctx, p.mine, 640 - (1 - slide) * 260 - 118, 356,
                 { scale: 0.98, rot: -0.05, glow: p.result === 'win', dim: p.result === 'lose' });
    // power badges
    for (const [x, power, note, won] of [
      [522, p.myPower, p.myNote, p.result === 'win'],
      [758, p.foePower, p.foeNote, p.result === 'lose'],
    ]) {
      ctx.fillStyle = won ? '#f2c14e' : 'rgba(13,18,48,0.9)';
      ctx.beginPath(); ctx.arc(x, 238, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff8ea';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x, 238, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = won ? '#2a1c10' : '#fbeecb';
      ctx.font = '900 27px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(power), x, 240);
      if (note) {
        ctx.font = '700 15px Georgia, serif';
        const nw = ctx.measureText(note).width + 18;
        ctx.fillStyle = 'rgba(13,18,48,0.88)';
        roundRect(ctx, x - nw / 2, 196, nw, 26, 13); ctx.fill();
        ctx.fillStyle = '#ffd9c2';
        ctx.fillText(note, x, 210);
      }
    }
    ctx.fillStyle = '#fff8ea';
    ctx.font = '900 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('VS', 640, 356);
    if (state.phase === 'banner') {
      const label = p.result === 'win' ? 'CLASH WON!' : p.result === 'lose' ? 'CLASH LOST' : 'EVEN CLASH';
      ctx.font = '900 40px Georgia, serif';
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillText(label, 643, 493);
      ctx.fillStyle = p.result === 'win' ? '#7fe3c8' : p.result === 'lose' ? '#ff8a7a' : '#fbeecb';
      ctx.fillText(label, 640, 490);
    }
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(251,238,203,0.95)';
    ctx.font = 'italic 23px Georgia, serif';
    ctx.fillText('Choose a card to play against the keeper', 640, 348);
    // suit ring reminder on the felt
    SUIT_ORDER.forEach((suitId, i) => {
      const x = 640 + (i - 1.5) * 150;
      drawSuitIcon(ctx, suitId, x - 34, 396, 14, SUITS[suitId].color);
      ctx.fillStyle = 'rgba(251,238,203,0.85)';
      ctx.font = '15px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${SUITS[suitId].label}›${SUITS[SUITS[suitId].beats].label}`, x - 14, 397);
    });
    ctx.textAlign = 'center';
  }

  // message ribbon
  if (state.message && state.phase !== 'banner') {
    panel(340, 472, 600, 38, 0.78);
    ctx.fillStyle = '#fbeecb';
    ctx.font = 'italic 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, 640, 492);
  }

  // player life + hand
  lifeBar(56, 612, 300, state.player, '#58c472', 'Your lanterns');
  const pos = handPositions(state.player.hand.length, 712, 614, 560, 24);
  state.playerCardRects = pos.map((p, i) => ({ x: p.x, y: p.y, i }));
  state.player.hand.forEach((card, i) => {
    const active = i === state.hover || i === state.selected;
    const lift = active && state.phase === 'choose' ? 34 : 0;
    drawCardFace(ctx, card, pos[i].x, pos[i].y - lift,
                 { scale: active ? 0.9 : 0.82, rot: pos[i].rot * (active ? 0.4 : 1),
                   glow: active && state.phase === 'choose' });
    ctx.fillStyle = 'rgba(13,18,48,0.85)';
    ctx.beginPath(); ctx.arc(pos[i].x, pos[i].y - lift + 70, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbeecb';
    ctx.font = '900 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), pos[i].x, pos[i].y - lift + 71);
  });
  ctx.fillStyle = 'rgba(251,238,203,0.8)';
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click a card · ←→ + Enter · H help · M mute', 56, 684);

  ctx.restore();
  drawParticles();
  drawFloaters();
  if (state.help) drawHelp();
}

function drawEnd(t, won) {
  const keeper = KEEPERS[state.keeperIndex];
  drawBackground(ctx, t, won ? 0.18 : 0.45);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (won) {
    drawLantern(ctx, 640, 196, 62, '#f2c14e', 1.2);
    drawLantern(ctx, 500, 240, 34, '#ff7a3c', 1);
    drawLantern(ctx, 780, 240, 34, '#38b6d3', 1);
  } else {
    drawKeeper(ctx, keeper, 640, 210, 74, t);
  }

  const lastKeeper = state.keeperIndex >= KEEPERS.length - 1;
  ctx.font = '900 68px Georgia, serif';
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  const headline = won
    ? (lastKeeper ? 'CHAMPION OF LANTERNS!' : 'KEEPER DEFEATED!')
    : 'YOUR LANTERNS GUTTER…';
  ctx.fillText(headline, 643, 333);
  ctx.fillStyle = won ? '#f2c14e' : '#ff8a7a';
  ctx.fillText(headline, 640, 330);

  ctx.fillStyle = '#fbeecb';
  ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText(won
    ? (lastKeeper
        ? 'Every lantern on the river burns for you tonight.'
        : `${keeper.name} bows and trims your wick. The next keeper waits.`)
    : `${keeper.name} keeps the light — this time. Shuffle and try again.`, 640, 384);

  panel(430, 420, 420, 128);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = '#fbeecb';
  ctx.fillText(`Score  ${state.score}      Best  ${Math.max(bestScore(), state.score)}`, 640, 452);
  ctx.fillText(`Clashes won ${state.stats.won} · lost ${state.stats.lost} · tied ${state.stats.tied}`, 640, 486);
  ctx.fillText(`Best streak ×${state.stats.bestStreak} · Rounds ${state.round - 1} · Life left ${state.player.life}`, 640, 520);

  if (won && !lastKeeper) {
    button('next', 490, 580, 300, 58, `Face ${KEEPERS[state.keeperIndex + 1].name.split(' ')[0]} →`);
  } else if (won) {
    button('again', 490, 580, 300, 58, 'Play the festival again');
  } else {
    button('retry', 490, 580, 300, 58, 'Relight and retry');
  }
  button('title', 820, 580, 170, 58, 'Title', { ghost: true, size: 18 });
  drawParticles();
  drawFloaters();
}

function drawParticles() {
  const now = performance.now();
  state.particles = state.particles.filter((p) => now - p.born < p.life * 1000);
  for (const p of state.particles) {
    const age = (now - p.born) / 1000;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 190 * age * age;
    ctx.globalAlpha = Math.max(0, 1 - age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters() {
  const now = performance.now();
  state.floaters = state.floaters.filter((f) => now - f.born < 1600);
  ctx.textAlign = 'center';
  ctx.font = '900 22px Georgia, serif';
  for (const f of state.floaters) {
    const age = (now - f.born) / 1000;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillText(f.text, f.x + 2, f.y - age * 46 + 2);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - age * 46);
  }
  ctx.globalAlpha = 1;
}

// ---- input -----------------------------------------------------------------

state.mouse = { x: -100, y: -100 };

function toGame(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height),
  };
}

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

canvas.addEventListener('mousemove', (evt) => {
  state.mouse = toGame(evt);
  state.hover = -1;
  if (state.screen === 'play' && state.phase === 'choose' && state.playerCardRects) {
    for (const r of state.playerCardRects) {
      if (Math.abs(state.mouse.x - r.x) < CARD_W * 0.46 &&
          Math.abs(state.mouse.y - r.y) < CARD_H * 0.46) {
        state.hover = r.i;
        state.selected = r.i;
      }
    }
  }
  canvas.style.cursor = state.hover >= 0 ? 'pointer' : 'default';
});

canvas.addEventListener('click', (evt) => {
  sfx.unlock();
  sfx.startMusic();
  const { x, y } = toGame(evt);
  for (const b of state.buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      pressButton(b.id);
      return;
    }
  }
  if (state.screen === 'play' && state.phase === 'choose' && state.hover >= 0) {
    playCard(state.hover);
  }
});

function pressButton(id) {
  sfx.select();
  if (id === 'play') startDuel(0);
  else if (id === 'help') state.help = true;
  else if (id === 'close-help') state.help = false;
  else if (id === 'next') startDuel(state.keeperIndex + 1, true);
  else if (id === 'retry') startDuel(state.keeperIndex, state.keeperIndex > 0);
  else if (id === 'again') startDuel(0);
  else if (id === 'title') { state.screen = 'title'; state.help = false; }
}

addEventListener('keydown', (evt) => {
  const key = evt.key.toLowerCase();
  sfx.unlock();
  if (key === 'm') { sfx.toggleMute(); if (!sfx.muted) sfx.startMusic(); return; }
  if (key === 'h') { state.help = !state.help; return; }
  if (state.help && (key === 'escape' || key === 'enter')) { state.help = false; return; }
  if (state.screen === 'title' && (key === 'enter' || key === ' ')) { startDuel(0); return; }
  if ((state.screen === 'win' || state.screen === 'loss') && key === 'enter') {
    pressButton(state.screen === 'win'
      ? (state.keeperIndex < KEEPERS.length - 1 ? 'next' : 'again') : 'retry');
    return;
  }
  if (state.screen !== 'play') return;
  if (key === 'escape') { state.screen = 'title'; return; }
  if (key === 'r') { startDuel(state.keeperIndex, state.keeperIndex > 0); return; }
  if (state.phase !== 'choose') return;
  const n = state.player.hand.length;
  if (key === 'arrowleft') state.selected = (state.selected + n - 1) % n;
  else if (key === 'arrowright') state.selected = (state.selected + 1) % n;
  else if (key >= '1' && key <= '5') {
    const i = Number(key) - 1;
    if (i < n) { state.selected = i; playCard(i); }
  } else if (key === 'enter' || key === ' ') playCard(state.selected);
  sfx.select();
});

// ---- screenshot staging ------------------------------------------------------
// ?shot=title|table|win|loss renders a deterministic, representative frame
// for the entry dossier; normal play never passes these parameters.

function stageShot() {
  rng = seededRng(seed);
  if (shot === 'title') {
    state.screen = 'title';
  } else if (shot === 'table') {
    startDuel(1, true);
    state.score = 1240;
    state.round = 7;
    state.streak = 3;
    state.player.life = 21;
    state.player.shield = 3;
    state.foe.life = 17;
    state.stats = { won: 4, lost: 2, tied: 0, bestStreak: 3 };
    // a readable hand and a just-won clash in the centre
    state.player.hand = [
      { suit: 'tide', rank: 8, name: SUITS.tide.names[7], cost: 3 },
      { suit: 'leaf', rank: 5, name: SUITS.leaf.names[4], cost: 2 },
      { suit: 'star', rank: 9, name: SUITS.star.names[8], cost: 3 },
      { suit: 'ember', rank: 6, name: SUITS.ember.names[5], cost: 2 },
      { suit: 'tide', rank: 3, name: SUITS.tide.names[2], cost: 1 },
    ];
    state.peekIndex = 1;
    state.foe.hand[1] = { suit: 'ember', rank: 7, name: SUITS.ember.names[6], cost: 3 };
    const mine = { suit: 'ember', rank: 8, name: SUITS.ember.names[7], cost: 3 };
    const theirs = { suit: 'leaf', rank: 7, name: SUITS.leaf.names[6], cost: 3 };
    state.played = { mine, theirs, myPower: 11, foePower: 7,
                     myNote: '+3 Ember burns Leaf', foeNote: '',
                     result: 'win', damage: 6 };
    state.phase = 'banner';
    state.revealAt = performance.now() - 1000;
    setMessage('Pyre Owl burns through for 7!');
    floater(880, 292, '-7 life', '#ff8a7a');
    floater(1094, 182, '+165 score', '#f2c14e');
    // keep the staged floaters on screen for the dossier render
    state.floaters.forEach((f) => { f.born += 2600; });
  } else if (shot === 'win' || shot === 'loss') {
    startDuel(shot === 'win' ? 2 : 1, true);
    state.score = shot === 'win' ? 2840 : 960;
    state.round = 13;
    state.player.life = shot === 'win' ? 14 : 0;
    state.foe.life = shot === 'win' ? 0 : 9;
    state.stats = shot === 'win'
      ? { won: 8, lost: 3, tied: 1, bestStreak: 4 }
      : { won: 4, lost: 7, tied: 1, bestStreak: 2 };
    state.screen = shot;
    if (shot === 'win') {
      burst(640, 300, '#f2c14e', 40);
      burst(460, 380, '#ff7a3c', 26);
      burst(820, 380, '#38b6d3', 26);
      state.particles.forEach((pt) => { pt.born += 2600; });
    }
  }
}

if (shot) stageShot();

function frame(t) {
  state.buttons = [];
  if (state.screen === 'title') drawTitle(t);
  else if (state.screen === 'play') drawPlay(t);
  else drawEnd(t, state.screen === 'win');
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
