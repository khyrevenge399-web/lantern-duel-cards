// Lantern Duel — suits, card names, keepers and balance constants.
// Four suits chase each other in a ring: Ember burns Leaf, Leaf shades Star,
// Star pulls Tide, Tide douses Ember. The favoured card gains +3 power.

export const W = 1280;
export const H = 720;

export const SUITS = {
  ember: {
    id: 'ember', label: 'Ember', color: '#ff7a3c', dark: '#8a2f10', soft: '#ffd9c2',
    beats: 'leaf', verb: 'burns', ability: 'Burn', abilityText: 'Win: +1 damage',
    names: ['Spark Pup', 'Cinder Fox', 'Ember Stag', 'Coal Badger', 'Flame Heron',
            'Ash Lynx', 'Blaze Boar', 'Pyre Owl', 'Sunheart Dragon'],
  },
  tide: {
    id: 'tide', label: 'Tide', color: '#38b6d3', dark: '#0d4a63', soft: '#c8eef7',
    beats: 'ember', verb: 'douses', ability: 'Mend', abilityText: 'Win: heal 2 life',
    names: ['Puddle Newt', 'Ripple Otter', 'Tide Turtle', 'Mist Heron', 'Wave Seal',
            'Deep Koi', 'Storm Gull', 'Pearl Whale', 'Moonlit Leviathan'],
  },
  leaf: {
    id: 'leaf', label: 'Leaf', color: '#58c472', dark: '#1d5c31', soft: '#d2f0da',
    beats: 'star', verb: 'shades', ability: 'Guard', abilityText: 'Lose/tie: +3 shield',
    names: ['Sprout Mouse', 'Fern Frog', 'Leaf Deer', 'Moss Bear', 'Vine Snake',
            'Petal Fox', 'Oak Badger', 'Bloom Crane', 'Elderwood Stag'],
  },
  star: {
    id: 'star', label: 'Star', color: '#f2c14e', dark: '#7a5510', soft: '#fbeecb',
    beats: 'tide', verb: 'pulls', ability: 'Foresight', abilityText: 'Win: peek a foe card',
    names: ['Dust Moth', 'Comet Cat', 'Star Hare', 'Orbit Owl', 'Nova Fox',
            'Eclipse Wolf', 'Quasar Crane', 'Aurora Stag', 'First Star'],
  },
};

export const SUIT_ORDER = ['ember', 'leaf', 'star', 'tide'];

export const KEEPERS = [
  { name: 'Pip the Pond Keeper', title: 'Keeper of the Shallow Lanterns',
    life: 26, smarts: 0.25, color: '#38b6d3',
    taunt: '"Mind the puddles, challenger."' },
  { name: 'Mara of Embers', title: 'Keeper of the Kiln Lanterns',
    life: 30, smarts: 0.6, color: '#ff7a3c',
    taunt: '"Every card you play feeds my fire."' },
  { name: 'The Lantern Warden', title: 'Keeper of the Last Light',
    life: 34, smarts: 0.9, color: '#f2c14e',
    taunt: '"The last light does not flicker."' },
];

export const PLAYER_LIFE = 30;
export const HAND_SIZE = 5;
export const ADVANTAGE_BONUS = 3;

// A full deck: every suit, ranks 1-9. Cost is lantern-light, shown as dots.
export function buildDeck(rng) {
  const deck = [];
  for (const suitId of Object.keys(SUITS)) {
    for (let rank = 1; rank <= 9; rank++) {
      deck.push({
        suit: suitId, rank,
        name: SUITS[suitId].names[rank - 1],
        cost: Math.ceil(rank / 3),
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Effective power of `card` played against `foeCard`, with the reason.
export function powerAgainst(card, foeCard) {
  const suit = SUITS[card.suit];
  if (suit.beats === foeCard.suit) {
    return { power: card.rank + ADVANTAGE_BONUS,
             note: `+${ADVANTAGE_BONUS} ${suit.label} ${suit.verb} ${SUITS[foeCard.suit].label}` };
  }
  return { power: card.rank, note: '' };
}

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
