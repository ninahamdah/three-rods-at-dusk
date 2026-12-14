// THREE RODS AT DUSK — data. Every footer count is generated here and
// asserted in main.js: 72 species (12 families x 6), 12 bosses (one per
// family), 24 spots, 144 lure forms (12 types x 12 finishes), 60 tackle
// cards (12 effects x 5 tiers), 36 baits (12 kinds x 3 sizes).
// Each family carries real anatomy parameters the renderer uses, so a
// marlin never draws like a catfish: bill, sail dorsal, finlets, barbels,
// adipose fin, steep mahi forehead, pike snout and so on.

export const FAMILIES = [
  // key, label, bait kind, baseKg, pricePerKg, fight, body, belly, fin, pattern
  ["marlin", "Blue Marlin", "jig", 38.4, 220, 1.9, "#2456a6", "#dfe9f5", "#173a75", "stripes"],
  ["tuna", "Yellowfin Tuna", "minnow", 24.6, 260, 1.7, "#2b5ea7", "#e8eef2", "#f2c14e", "finlets"],
  ["snapper", "Red Snapper", "shrimp", 7.8, 180, 1.1, "#d94f3d", "#f6c9a8", "#a83226", "scales"],
  ["koi", "Koi Carp", "dough", 4.2, 300, 0.8, "#f4f1de", "#ffffff", "#e63946", "patches"],
  ["catfish", "Channel Catfish", "worm", 9.5, 120, 1.2, "#5c6b73", "#c9d4d8", "#3d4a51", "spots"],
  ["mackerel", "Atlantic Mackerel", "spoon", 1.6, 150, 0.9, "#3d7ea6", "#eef4f6", "#24506b", "waves"],
  ["grouper", "Goliath Grouper", "crab", 31.0, 200, 1.6, "#7a6a4f", "#cbb98a", "#54452f", "mottle"],
  ["mahi", "Mahi-Mahi", "fly", 12.4, 240, 1.5, "#3fae6a", "#f2d06b", "#1e7a8c", "spots"],
  ["trout", "Rainbow Trout", "fly", 2.8, 210, 1.0, "#7fae8c", "#f2e3c9", "#c96f8a", "spots"],
  ["bass", "Largemouth Bass", "frog", 3.6, 170, 1.05, "#5e8c61", "#e6efc9", "#38543c", "stripe"],
  ["pike", "Northern Pike", "minnow", 8.9, 160, 1.3, "#6b8f4e", "#e8e4c9", "#47632f", "beanspots"],
  ["salmon", "Chinook Salmon", "spoon", 11.7, 280, 1.45, "#8fa8b8", "#f0e8dc", "#5d7484", "spots"],
];

const PREFIX = ["Dusk", "Harbor", "Copper", "Lantern", "Storm", "Velvet"];
const BOSS_NAME = {
  marlin: "OLD BILL OF THE BREAKWATER", tuna: "THE YELLOW COMET", snapper: "RED HARBOR KING",
  koi: "THE PAINTED EMPEROR", catfish: "WHISKERS OF THE DEEP CHANNEL", mackerel: "THE SILVER SQUALL",
  grouper: "THE HARBOR GATEKEEPER", mahi: "GOLDEN FOREHEAD", trout: "THE RAINBOW LEDGER",
  bass: "BIG JAW OF THE REEDS", pike: "THE LONG GREEN AMBUSH", salmon: "KING OF THE LAST RUN",
};

export const SPECIES = [];
for (const [key, label, bait, baseKg, ppk, fight, body, belly, fin, pattern] of FAMILIES) {
  for (let i = 0; i < 6; i++) {
    const boss = i === 5;
    const kg = +(baseKg * (0.55 + i * 0.28) * (boss ? 2.1 : 1)).toFixed(1);
    SPECIES.push({
      id: SPECIES.length, family: key, bait, pattern, body, belly, fin, fight: fight * (0.8 + i * 0.12),
      name: boss ? BOSS_NAME[key] : `${PREFIX[i]} ${label}`,
      label, kg, pricePerKg: ppk, coins: Math.round(kg * ppk), boss,
      rarity: boss ? 4 : Math.min(3, i >> 1),
    });
  }
}
export const BOSSES = SPECIES.filter((s) => s.boss);
export const RARITY = ["COMMON", "FINE", "RARE", "EPIC", "BOSS"];
export const RARITY_COLOR = ["#cfe3ea", "#8ee6a0", "#6ec6ff", "#d18cff", "#ffd166"];

const SPOT_A = ["Breakwater", "Lantern Dock", "Oyster Bed", "Kelp Gate", "Tide Mill", "Reed Bend",
  "Copper Shoal", "Fog Bell", "Shrimp Flat", "Stone Pier", "Eel Grass", "Gull Rock"];
const SPOT_B = ["North", "South"];
export const SPOTS = [];
for (const b of SPOT_B) for (const a of SPOT_A)
  SPOTS.push({ name: `${a} ${b}`, depth: 2 + SPOTS.length * 2, unlock: SPOTS.length * 350,
    family: FAMILIES[SPOTS.length % 12][0] });

const LURE_TYPES = ["Jig", "Minnow", "Spoon", "Popper", "Soft Shrimp", "Fly", "Spinner", "Crankbait",
  "Topwater Frog", "Squid Skirt", "Blade Bait", "Swimbait"];
const LURE_FINISH = ["Chrome", "Chartreuse", "Blood Red", "Pearl", "Glow", "Copper", "Midnight",
  "Gold Flake", "Oil Slick", "Bone", "Ultraviolet", "Candy Stripe"];
export const LURES = [];
for (const t of LURE_TYPES) for (const f of LURE_FINISH)
  LURES.push({ name: `${f} ${t}`, type: t, finish: f, price: 40 + LURES.length * 3,
    biteBoost: 1 + (LURES.length % 12) * 0.04 });

const BAIT_KINDS = ["jig", "minnow", "shrimp", "dough", "worm", "spoon", "crab", "fly", "frog",
  "squid", "leech", "crayfish"];
export const BAITS = [];
for (const k of BAIT_KINDS) for (const size of ["S", "M", "L"])
  BAITS.push({ kind: k, size, name: `${k} bait ${size}`, price: 8 + BAITS.length });

export const CARD_EFFECTS = [
  ["Drag Brake", "tension -25 on the selected line"],
  ["Circle Hook", "hook holds: surge shake halved"],
  ["Chum Slick", "next bite window +60%"],
  ["Spare Spool", "snap limit +30 this fight"],
  ["Gaff Ready", "land the selected fish now at x1"],
  ["Slack Hand", "release: fish calms, stamina -20%"],
  ["Fresh Leader", "repair: tension reset to 35% green"],
  ["Polarized Eye", "reveal NEXT/THEN for all 3 lines"],
  ["Heavy Sinker", "dive pull x2.2 this fight"],
  ["Live Shrimp", "snapper-class fish price +40%"],
  ["Tournament Knot", "TRIPLE multiplier +1 this bank"],
  ["Second Wind", "draw 2 tackle cards"],
];
export const CARDS = [];
for (let tier = 1; tier <= 5; tier++) for (const [name, desc] of CARD_EFFECTS)
  CARDS.push({ name: `${name} ${"I".repeat(tier)}`, desc, tier, cost: tier });

export const SHOP = [
  { id: "rod2", name: "Carbon Harbor Rod 7ft", price: 320, desc: "Reel +25%, guides x8" },
  { id: "rod3", name: "Tournament Triple Rod Set", price: 980, desc: "Reel +55%, all 3 rods" },
  { id: "reel", name: "Sealed Drag Reel 6000", price: 540, desc: "Tension limit +25" },
  { id: "line", name: "Braided Line 40lb + Leader", price: 260, desc: "Snap limit +20" },
  { id: "hooks", name: "Circle Hooks 5/0 x12", price: 140, desc: "Surge shake halved" },
  { id: "chum", name: "Chum Block + Slick", price: 90, desc: "Bites 2x faster" },
];
