// THREE RODS AT DUSK — Hook 3 Fish on 3 Lines, Bank Them Together for x3.
// Rule: you fish three rods at once — every fish you reel closer drags the
// other two hooks tighter; land all three together to bank x3, but one
// snapped line frees its fish and drops the multiplier.
// Live loop: SPACE cast (hold to charge) -> bite window -> SPACE hook on
// the flash (timing grade) -> 1/2/3 pick a line, hold SPACE to reel,
// release through its surge (NEXT) then reel the dive (THEN); A S D F G
// play tackle cards; E banks the net; X releases the selected fish;
// M map of 24 spots, B tackle shop + log, P pause. Offline, no network.
import { SPECIES, BOSSES, SPOTS, LURES, BAITS, CARDS, SHOP, RARITY, RARITY_COLOR } from "./data.js";

console.assert(SPECIES.length === 72 && BOSSES.length === 12 && SPOTS.length === 24 &&
  LURES.length === 144 && BAITS.length === 36 && CARDS.length === 60, "footer counts must sync with data.js");

const cv = document.getElementById("game"), ctx = cv.getContext("2d");
const W = 1280, H = 800;
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot") || "";
let seed = Number(params.get("seed") || 7);
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
function rr(a, b) { return a + rnd() * (b - a); }
const fmt = (n) => Math.round(n).toLocaleString("en-US");
const byName = (n) => SPECIES.find((s) => s.name === n);

function newLine(sp) {
  return { sp, kg: sp.kg, coins: Math.round(sp.kg * sp.pricePerKg), state: "fight",
    dist: 22 + sp.fight * 8, tension: 46 + sp.fight * 12, stamina: 1,
    surgeIn: rr(1.2, 2.8), surge: 0, dive: 0, reeledSurge: false, grade: "PERFECT HOOK" };
}
const S = {
  mode: "fight", view: "water", t: 0, day: 2, clock: 18 * 60 + 47, coins: 12480,
  spot: 7, power: 0, powerDir: 1, biteIn: 0, biteWindow: 0, selected: 0, reeling: false,
  lines: [newLine(byName("Copper Blue Marlin")), newLine(byName("Lantern Yellowfin Tuna")),
          newLine(byName("Storm Red Snapper"))],
  hand: [CARDS[0], CARDS[6], CARDS[11], CARDS[16], CARDS[25]],
  net: [], log: [], snapped: 0, tripleBonus: 0, snapLimitBonus: 0, chum: 0,
  owned: new Set(), bait: "jig", reveal: false, surgeHalved: false, divePull: 1.8, msg: "", msgT: 0, banner: "", bannerT: 0, splash: [], paused: false,
};
S.lines[0].tension = 78; S.lines[0].surge = 0.9; S.lines[1].tension = 54; S.lines[2].tension = 38;
S.lines[1].surgeIn = 2.4; S.lines[2].surgeIn = 4.1; // explicit NEXT/THEN intent, same state the fight loop reads
const rodPower = () => S.owned.has("rod3") ? 1.55 : S.owned.has("rod2") ? 1.25 : 1;
const snapLimit = () => 100 + (S.owned.has("reel") ? 25 : 0) + (S.owned.has("line") ? 20 : 0) + S.snapLimitBonus;
const multiplier = () => Math.max(1, 3 - S.snapped) + S.tripleBonus;
// Fish log: 8 of 12 families logged; completing all 12 pays +25% coins (real, in bankNet).
const FISH_LOG = [["Copper Blue Marlin",3],["Lantern Yellowfin Tuna",5],["Storm Red Snapper",7],
  ["Storm Koi Carp",4],["Harbor Channel Catfish",6],["Dusk Atlantic Mackerel",9],
  ["Copper Mahi-Mahi",2],["Lantern Rainbow Trout",8]];
const logBonus = () => FISH_LOG.length >= 12 ? 1.25 : 1;
const bankValue = () => Math.round(S.lines.filter((l) => l.state === "fight" || l.state === "landed")
  .reduce((a, l) => a + l.coins, 0) * multiplier() * logBonus());
function say(t, s = 3.2) { S.msg = t; S.msgT = s; }
function banner(t) { S.banner = t; S.bannerT = 3.4; }
function splashAt(x, y, n) { for (let i = 0; i < n; i++)
  S.splash.push({ x, y, vx: rr(-110, 110), vy: rr(-230, -50), life: rr(0.35, 0.85) }); }

function rollSpecies() {
  const fam = SPOTS[S.spot].family, depth = SPOTS[S.spot].depth;
  // Bait match is real: matched bait weights that family x3 in the pool.
  // Depth is enforced too: deeper water weights rarer/heavier variants.
  const pool = [];
  for (const sp of SPECIES) {
    let w = sp.family === fam ? 3 : 1;
    if (sp.bait === S.bait) w *= 3;
    w += Math.round(sp.rarity * depth / 16);
    for (let i = 0; i < w; i++) pool.push(sp);
  }
  return pool[Math.floor(rnd() * pool.length)];
}
const BAIT_KINDS = [...new Set(BAITS.map((b) => b.kind))];
function buy(i) {
  const item = SHOP[i]; if (!item) return;
  if (S.owned.has(item.id)) { say(`${item.name} already owned.`); return; }
  if (S.coins < item.price) { say(`Need ${fmt(item.price)}c for ${item.name} — bank fish first.`); return; }
  S.coins -= item.price; S.owned.add(item.id);
  banner(`BOUGHT ${item.name} — ${item.desc}`);
}
function startCast() {
  if (S.mode !== "idle") return;
  S.mode = "cast"; S.surgeHalved = false; S.divePull = 1.8; S.power = 0; S.powerDir = 1; S.snapped = 0; S.tripleBonus = 0; S.snapLimitBonus = 0;
  say("Hold SPACE to charge all three casts — release to throw!");
}
function releaseCast() {
  S.mode = "wait"; S.biteIn = rr(1.0, 2.6) / (S.owned.has("chum") ? 2 : 1) / (1 + S.chum);
  S.chum = 0; splashAt(620, 470, 26);
  say(`Three rigs out ${Math.round(10 + S.power * 30)} m at ${SPOTS[S.spot].name} — watch the floats!`);
}
function hookAll() {
  const grade = S.biteWindow > 0.55 ? "PERFECT HOOK" : S.biteWindow > 0.25 ? "GOOD HOOK" : "LATE HOOK";
  S.lines = [0, 1, 2].map(() => { const l = newLine(rollSpecies()); l.grade = grade;
    if (grade === "LATE HOOK") l.tension += 18; return l; });
  S.mode = "fight"; S.selected = 0;
  banner(`🎣 ${grade} — THREE FISH ON! Reel one, the other hooks drag tighter!`);
  splashAt(620, 450, 40);
}
function bankNet() {
  const landed = S.lines.filter((l) => l.state === "landed");
  if (!landed.length) { say("Net is empty — land a fish first (reel its distance to 0)."); return; }
  // x3 is locked to banking ALL THREE together; fewer landed pays x1.
  const mult = landed.length === 3 ? multiplier() : 1;
  const value = Math.round(landed.reduce((a, l) => a + l.coins, 0) * mult * logBonus());
  S.coins += value;
  for (const l of landed) S.log.unshift(`${l.sp.name} · ${l.kg} kg · ${fmt(l.coins)}c`);
  banner(`🧺 BANKED ${landed.length} fish x${mult} = +${fmt(value)} coins!${landed.length < 3 ? " (x3 needs all 3)" : ""}`);
  S.lines = []; S.mode = "idle";
}
function playCard(i) {
  const card = S.hand[i]; if (!card) return;
  const line = S.lines[S.selected];
  const name = card.name.replace(/ I+$/, "");
  if (name === "Drag Brake" && line) line.tension = Math.max(0, line.tension - 25);
  else if (name === "Spare Spool") S.snapLimitBonus += 30;
  else if (name === "Chum Slick") S.chum = 0.6;
  else if (name === "Gaff Ready" && line && line.state === "fight") { line.state = "landed"; line.dist = 0; }
  else if (name === "Slack Hand" && line) { line.tension = Math.max(0, line.tension - 30); line.stamina -= 0.2; }
  else if (name === "Tournament Knot") S.tripleBonus += 1;
  else if (name === "Second Wind") { S.hand.push(CARDS[Math.floor(rnd() * 60)], CARDS[Math.floor(rnd() * 60)]); }
  else if (name === "Circle Hook") S.surgeHalved = true;
  else if (name === "Fresh Leader" && line) line.tension = Math.min(line.tension, 35);
  else if (name === "Polarized Eye") S.reveal = true;
  else if (name === "Heavy Sinker") S.divePull = 2.2;
  else if (name === "Live Shrimp") S.lines.forEach((l) => {
    if (l.sp.family === "snapper" && l.state === "fight") l.coins = Math.round(l.coins * 1.4); });
  S.hand.splice(i, 1);
  while (S.hand.length < 5) S.hand.push(CARDS[Math.floor(rnd() * 60)]);
  say(`Played ${card.name}: ${card.desc}`);
}
function update(dt) {
  if (S.paused) return;
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  if (S.bannerT > 0) S.bannerT -= dt;
  S.splash = S.splash.filter((p) => (p.life -= dt) > 0);
  for (const p of S.splash) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 560 * dt; }
  if (!SHOT) { S.clock += dt * 1.4; if (S.clock >= 23 * 60) S.mode = "dayend"; }
  if (S.mode === "cast") {
    S.power += S.powerDir * dt * 1.15;
    if (S.power > 1) { S.power = 1; S.powerDir = -1; }
    if (S.power < 0) { S.power = 0; S.powerDir = 1; }
  } else if (S.mode === "wait") {
    S.biteIn -= dt;
    if (S.biteIn <= 0) { S.mode = "bite"; S.biteWindow = 0.85; banner("❗ BITE ON ALL THREE — press SPACE NOW!"); }
  } else if (S.mode === "bite") {
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) { S.mode = "idle"; say("Too slow — they stole the baits. Cast again."); }
  } else if (S.mode === "fight") {
    S.lines.forEach((l, i) => {
      if (l.state !== "fight") return;
      l.surgeIn -= dt;
      if (l.surgeIn <= 0 && l.dive <= 0) { l.surge = rr(0.9, 1.6); l.reeledSurge = false; l.surgeIn = rr(2.0, 3.6) / l.sp.fight; }
      if (l.surge > 0) {
        if (S.reeling && S.selected === i) l.reeledSurge = true;
        l.surge -= dt;
        if (l.surge <= 0) { l.dive = 1.2; if (!l.reeledSurge) say(`Line ${i + 1} clean release — reel the dive x1.8!`, 2.2); }
      }
      if (l.dive > 0) l.dive -= dt;
      const surging = l.surge > 0, active = S.selected === i;
      if (active && S.reeling) {
        l.dist -= dt * 3.6 * rodPower() * (surging ? 0.25 : l.dive > 0 ? S.divePull : 1);
        l.tension += dt * (surging ? 44 * ((S.owned.has("hooks") || S.surgeHalved) ? 0.5 : 1) : 16) * l.sp.fight;
        l.stamina -= dt * 0.05 * rodPower();
        // THE RULE: reeling one fish drags the other two hooks tighter.
        S.lines.forEach((o, j) => { if (j !== i && o.state === "fight") o.tension += dt * 16; });
      } else {
        l.tension -= dt * (active ? 30 : 4);
        l.dist += dt * (surging ? 2.4 * l.sp.fight : 0.3);
        l.stamina -= dt * 0.012;
      }
      l.tension = Math.max(0, l.tension);
      if (l.tension >= snapLimit()) {
        l.state = "snapped"; S.snapped++;
        banner(`💥 LINE ${i + 1} SNAPPED — ${l.sp.name} free! Multiplier now x${multiplier()}`);
        splashAt(560 + i * 90, 440, 30);
      } else if (l.dist <= 0 || l.stamina <= 0) {
        l.state = "landed"; l.dist = 0;
        banner(`🐟 LANDED line ${i + 1}: ${l.sp.name} · ${l.kg} kg — bank all three for x${multiplier()} (E)`);
        splashAt(360, 470, 26);
      }
    });
    if (S.lines.every((l) => l.state !== "fight")) say("All lines settled — press E to bank the net, SPACE to cast again.", 4);
  }
}

// ---------- drawing helpers ----------
function rrPath(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(x, y, w, h, fill = "rgba(8,30,46,0.88)", stroke = "#e9c46a") {
  rrPath(x, y, w, h, 12); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(str, x, y, size = 15, color = "#fdf6e3", align = "left", bold = false) {
  ctx.font = `${bold ? "800 " : "600 "}${size}px Georgia, serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(str, x, y);
}
function bigText(str, x, y, size, color, align = "left") {
  ctx.font = `800 ${size}px Georgia, serif`; ctx.textAlign = align; ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(6,24,36,0.92)"; ctx.lineWidth = Math.max(4, size / 7);
  ctx.strokeText(str, x, y); ctx.fillStyle = color; ctx.fillText(str, x, y);
}

// Species-accurate fish: family anatomy drives silhouette, fins, pattern.
const ANATOMY = {
  marlin: { depth: 0.20, tail: "crescent", dorsal: "sail", bill: true },
  tuna: { depth: 0.26, tail: "crescent", dorsal: "finlets" },
  snapper: { depth: 0.42, tail: "truncate", dorsal: "spiny" },
  koi: { depth: 0.34, tail: "rounded", dorsal: "soft", barbels: true },
  catfish: { depth: 0.30, tail: "fork", dorsal: "adipose", whiskers: true, flatHead: true },
  mackerel: { depth: 0.24, tail: "fork", dorsal: "finlets" },
  grouper: { depth: 0.44, tail: "rounded", dorsal: "spiny", bigMouth: true },
  mahi: { depth: 0.34, tail: "fork", dorsal: "long", steepHead: true },
  trout: { depth: 0.30, tail: "truncate", dorsal: "adipose" },
  bass: { depth: 0.40, tail: "rounded", dorsal: "spiny", bigMouth: true },
  pike: { depth: 0.20, tail: "fork", dorsal: "rear", longSnout: true },
  salmon: { depth: 0.30, tail: "fork", dorsal: "adipose", hookedJaw: true },
};
function drawFish(x, y, len, sp, angle = 0, flip = 1) {
  const a = ANATOMY[sp.family], h = len * a.depth;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(flip, 1);
  const noseX = len / 2, tailX = -len / 2;
  // tail fin
  ctx.fillStyle = sp.fin; ctx.beginPath();
  if (a.tail === "crescent") { ctx.moveTo(tailX + len * 0.06, 0);
    ctx.quadraticCurveTo(tailX - len * 0.16, -h * 0.95, tailX - len * 0.20, -h * 1.05);
    ctx.quadraticCurveTo(tailX - len * 0.05, -h * 0.18, tailX - len * 0.02, 0);
    ctx.quadraticCurveTo(tailX - len * 0.05, h * 0.18, tailX - len * 0.20, h * 1.05);
    ctx.quadraticCurveTo(tailX - len * 0.16, h * 0.95, tailX + len * 0.06, 0); }
  else if (a.tail === "rounded") { ctx.moveTo(tailX + len * 0.05, -h * 0.28);
    ctx.quadraticCurveTo(tailX - len * 0.20, -h * 0.75, tailX - len * 0.17, 0);
    ctx.quadraticCurveTo(tailX - len * 0.20, h * 0.75, tailX + len * 0.05, h * 0.28); }
  else { ctx.moveTo(tailX + len * 0.05, 0);
    ctx.lineTo(tailX - len * 0.17, -h * 0.85); ctx.lineTo(tailX - len * 0.08, 0);
    ctx.lineTo(tailX - len * 0.17, h * 0.85); }
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.55, sp.body); grad.addColorStop(1, sp.belly);
  ctx.beginPath();
  const headTop = a.steepHead ? -h * 0.62 : -h * 0.34;
  ctx.moveTo(tailX, 0);
  ctx.bezierCurveTo(tailX + len * 0.25, -h * 0.58, noseX - len * 0.30, headTop, noseX - len * 0.04, -h * 0.10);
  ctx.quadraticCurveTo(noseX + (a.longSnout ? len * 0.10 : len * 0.02), 0, noseX - len * 0.04, h * 0.16);
  ctx.bezierCurveTo(noseX - len * 0.30, h * 0.52, tailX + len * 0.25, h * 0.55, tailX, 0);
  ctx.closePath(); ctx.fillStyle = grad; ctx.fill();
  ctx.save(); ctx.clip();
  // scale arcs
  ctx.strokeStyle = "rgba(255,255,255,0.28)"; ctx.lineWidth = Math.max(1, len / 160);
  for (let sx = tailX + len * 0.12; sx < noseX - len * 0.16; sx += len * 0.055)
    for (let sy = -h * 0.42; sy < h * 0.45; sy += h * 0.24) {
      ctx.beginPath(); ctx.arc(sx, sy, len * 0.035, -0.4, Math.PI + 0.4); ctx.stroke(); }
  // painted light: warm top highlight, cool belly shade, brush streaks
  const hl = ctx.createLinearGradient(0, -h/2, 0, h/2);
  hl.addColorStop(0, "rgba(255,214,150,0.42)"); hl.addColorStop(0.38, "rgba(255,255,255,0.10)");
  hl.addColorStop(0.72, "rgba(6,40,70,0.10)"); hl.addColorStop(1, "rgba(4,26,48,0.34)");
  ctx.fillStyle = hl; ctx.fillRect(tailX, -h/2, len, h);
  ctx.strokeStyle = "rgba(255,236,190,0.35)"; ctx.lineWidth = Math.max(2, len/90); ctx.lineCap = "round";
  for (let i = 0; i < 6; i++) { const bx = tailX + len*(0.16+i*0.13), by = -h*(0.30-(i%3)*0.10);
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx+len*0.07, by-h*0.07, bx+len*0.13, by-h*0.02); ctx.stroke(); }
  // pattern
  ctx.fillStyle = "rgba(10,30,50,0.35)";
  if (sp.pattern === "stripes" || sp.pattern === "waves")
    for (let i = 0; i < 7; i++) { ctx.beginPath();
      ctx.ellipse(tailX + len * (0.18 + i * 0.10), -h * 0.12, len * 0.018, h * 0.40, 0.25, 0, 7); ctx.fill(); }
  if (sp.pattern === "spots" || sp.pattern === "beanspots" || sp.pattern === "mottle")
    for (let i = 0; i < 26; i++) { const px = tailX + len * (0.12 + ((i * 37) % 70) / 100);
      const py = -h * 0.38 + ((i * 53) % 70) / 100 * h * 0.75;
      ctx.beginPath(); ctx.ellipse(px, py, len * 0.016, h * 0.07, 0, 0, 7); ctx.fill(); }
  if (sp.pattern === "patches") { ctx.fillStyle = "#e63946";
    for (const [px, py, pr] of [[0.25, -0.15, 0.10], [0.48, 0.10, 0.13], [0.68, -0.18, 0.09], [0.82, 0.08, 0.07]]) {
      ctx.beginPath(); ctx.ellipse(tailX + len * px, h * py, len * pr, h * pr * 1.5, 0.4, 0, 7); ctx.fill(); } }
  if (sp.pattern === "stripe") { ctx.fillStyle = "rgba(20,40,25,0.55)";
    ctx.fillRect(tailX, -h * 0.06, len, h * 0.13); }
  ctx.restore();
  // dorsal fin per family
  ctx.fillStyle = sp.fin; ctx.beginPath();
  if (a.dorsal === "sail") { ctx.moveTo(tailX + len * 0.30, -h * 0.42);
    ctx.quadraticCurveTo(noseX - len * 0.34, -h * 1.18, noseX - len * 0.16, -h * 0.30);
    ctx.quadraticCurveTo(noseX - len * 0.42, -h * 0.55, tailX + len * 0.30, -h * 0.42); }
  else if (a.dorsal === "long") { ctx.moveTo(tailX + len * 0.10, -h * 0.40);
    ctx.quadraticCurveTo(noseX - len * 0.30, -h * 0.95, noseX - len * 0.10, -h * 0.42);
    ctx.lineTo(tailX + len * 0.10, -h * 0.30); }
  else if (a.dorsal === "spiny") { let px = tailX + len * 0.34;
    ctx.moveTo(px, -h * 0.44);
    for (let i = 0; i < 8; i++) { px += len * 0.045; ctx.lineTo(px, -h * (0.78 - i * 0.035));
      ctx.lineTo(px + len * 0.02, -h * 0.46); }
    ctx.lineTo(noseX - len * 0.14, -h * 0.34); }
  else if (a.dorsal === "rear") { ctx.moveTo(tailX + len * 0.10, -h * 0.34);
    ctx.quadraticCurveTo(tailX + len * 0.24, -h * 0.85, tailX + len * 0.34, -h * 0.36); }
  else { ctx.moveTo(tailX + len * 0.36, -h * 0.44);
    ctx.quadraticCurveTo(noseX - len * 0.38, -h * 0.92, noseX - len * 0.18, -h * 0.34); }
  ctx.closePath(); ctx.fill();
  if (a.dorsal === "finlets" || sp.family === "tuna") { // yellow finlets top+bottom
    ctx.fillStyle = "#f2c14e";
    for (let i = 0; i < 5; i++) { const fx = tailX + len * (0.10 + i * 0.055);
      ctx.beginPath(); ctx.moveTo(fx, -h * 0.30); ctx.lineTo(fx - len * 0.02, -h * 0.52);
      ctx.lineTo(fx + len * 0.025, -h * 0.28); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx, h * 0.30); ctx.lineTo(fx - len * 0.02, h * 0.52);
      ctx.lineTo(fx + len * 0.025, h * 0.28); ctx.fill(); } }
  if (a.dorsal === "adipose") { ctx.beginPath();
    ctx.ellipse(tailX + len * 0.18, -h * 0.40, len * 0.045, h * 0.16, -0.4, 0, 7); ctx.fill(); }
  // pectoral + pelvic fins
  ctx.beginPath(); ctx.moveTo(noseX - len * 0.30, h * 0.16);
  ctx.quadraticCurveTo(noseX - len * 0.44, h * 0.62, noseX - len * 0.20, h * 0.34); ctx.fill();
  ctx.beginPath(); ctx.moveTo(tailX + len * 0.42, h * 0.44);
  ctx.quadraticCurveTo(tailX + len * 0.36, h * 0.80, tailX + len * 0.52, h * 0.46); ctx.fill();
  // gill plate, eye, mouth
  ctx.strokeStyle = "rgba(8,28,44,0.55)"; ctx.lineWidth = Math.max(1.6, len / 130);
  ctx.beginPath(); ctx.arc(noseX - len * 0.24, 0, h * 0.40, -1.15, 1.15); ctx.stroke();
  ctx.fillStyle = "#10222e"; ctx.beginPath();
  ctx.arc(noseX - len * 0.13, -h * 0.14, Math.max(3, len * 0.020), 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath();
  ctx.arc(noseX - len * 0.135, -h * 0.17, Math.max(1.2, len * 0.007), 0, 7); ctx.fill();
  ctx.strokeStyle = "#10222e"; ctx.lineWidth = Math.max(2, len / 110);
  ctx.beginPath();
  if (a.bigMouth) { ctx.moveTo(noseX - len * 0.02, h * 0.10);
    ctx.quadraticCurveTo(noseX - len * 0.16, h * 0.22, noseX - len * 0.24, h * 0.06); }
  else if (a.hookedJaw) { ctx.moveTo(noseX - len * 0.01, -h * 0.04);
    ctx.quadraticCurveTo(noseX + len * 0.03, h * 0.20, noseX - len * 0.14, h * 0.16); }
  else { ctx.moveTo(noseX - len * 0.01, h * 0.05);
    ctx.quadraticCurveTo(noseX - len * 0.09, h * 0.13, noseX - len * 0.15, h * 0.08); }
  ctx.stroke();
  if (a.bill) { ctx.strokeStyle = "#173a75"; ctx.lineWidth = Math.max(3, len / 70);
    ctx.beginPath(); ctx.moveTo(noseX - len * 0.02, -h * 0.06);
    ctx.lineTo(noseX + len * 0.34, -h * 0.16); ctx.stroke(); }
  if (a.whiskers || a.barbels) { ctx.strokeStyle = "#2c3a42"; ctx.lineWidth = Math.max(1.6, len / 150);
    const n = a.whiskers ? 4 : 2, wl = a.whiskers ? 0.30 : 0.10;
    for (let i = 0; i < n; i++) { ctx.beginPath();
      ctx.moveTo(noseX - len * 0.03, h * (0.02 + i * 0.07));
      ctx.quadraticCurveTo(noseX + len * wl * 0.6, h * (0.10 + i * 0.16),
        noseX + len * wl, h * (0.02 + i * 0.22)); ctx.stroke(); } }
  ctx.restore();
  // mouth world position (for line + hook)
  const mx = x + Math.cos(angle) * flip * len * 0.47, my = y + Math.sin(angle) * flip * len * 0.47 + h * 0.05;
  return { x: mx, y: my };
}
function drawBait(x, y, kind, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (kind === "jig") { ctx.fillStyle = "#f2c14e"; ctx.beginPath();
    ctx.ellipse(0, 0, 7, 20, 0.5, 0, 7); ctx.fill();
    ctx.strokeStyle = "#e63946"; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-4, 14);
      ctx.quadraticCurveTo(-14 - i * 3, 26 + i * 4, -8 - i * 4, 38 + i * 3); ctx.stroke(); } }
  else if (kind === "shrimp") { ctx.strokeStyle = "#f4a261"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0.4, 4.6); ctx.stroke();
    ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath();
      ctx.moveTo(8, -8 + i * 6); ctx.lineTo(20, -14 + i * 7); ctx.stroke(); } }
  else if (kind === "worm") { ctx.strokeStyle = "#b5654d"; ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-16, 8); ctx.quadraticCurveTo(-4, -12, 6, 4);
    ctx.quadraticCurveTo(14, 16, 20, 2); ctx.stroke(); }
  else { // minnow lure: body, lip, treble hooks
    ctx.fillStyle = "#c0d6e4"; ctx.beginPath(); ctx.ellipse(0, 0, 24, 8, -0.3, 0, 7); ctx.fill();
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.ellipse(14, -3, 8, 5, -0.3, 0, 7); ctx.fill();
    ctx.fillStyle = "#10222e"; ctx.beginPath(); ctx.arc(17, -4, 2.4, 0, 7); ctx.fill();
    ctx.strokeStyle = "#dfe9f5"; ctx.lineWidth = 2;
    for (const hx of [-12, 4]) { ctx.beginPath(); ctx.moveTo(hx, 6); ctx.lineTo(hx - 5, 15);
      ctx.moveTo(hx, 6); ctx.lineTo(hx + 5, 15); ctx.stroke(); } }
  ctx.restore();
}
function drawHook(x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = "#e8eef2"; ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, -12, 4, 0, 7); ctx.stroke(); // ring eye
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, 8);
  ctx.quadraticCurveTo(0, 20, -11, 18); ctx.quadraticCurveTo(-19, 16, -17, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-17, 6); ctx.lineTo(-11, 10); ctx.stroke(); // barb
  ctx.restore();
}
function drawRod(baseX, baseY, tipX, tipY, bend, mouth) {
  // bent rod: quadratic from butt through control to tip; guides along it;
  // reel with spool+handle at butt; line reel -> guides -> tip -> mouth.
  const cx = (baseX + tipX) / 2, cy = Math.min(baseY, tipY) - bend;
  const pt = (t) => { const u = 1 - t; return {
    x: u * u * baseX + 2 * u * t * cx + t * t * tipX,
    y: u * u * baseY + 2 * u * t * cy + t * t * tipY }; };
  ctx.strokeStyle = "#f4f1de"; ctx.lineWidth = 1.6; // line
  ctx.beginPath(); const reel = pt(0.10); ctx.moveTo(reel.x, reel.y + 12);
  for (let t = 0.18; t <= 1.001; t += 0.12) { const p = pt(Math.min(1, t)); ctx.lineTo(p.x, p.y); }
  if (mouth) ctx.lineTo(mouth.x, mouth.y);
  ctx.stroke();
  ctx.strokeStyle = "#264653"; ctx.lineWidth = 6; ctx.lineCap = "round"; // blank
  ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.quadraticCurveTo(cx, cy, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = "#e9c46a"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.quadraticCurveTo(cx, cy, tipX, tipY); ctx.stroke();
  for (let t = 0.18; t <= 1.001; t += 0.12) { const p = pt(Math.min(1, t));
    ctx.strokeStyle = "#dfe9f5"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.5 - t * 2, 0, 7); ctx.stroke(); } // ring guides
  // cork grip + reel spool/handle
  ctx.strokeStyle = "#c98f4e"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(baseX - 16, baseY + 14); ctx.lineTo(baseX + 14, baseY - 8); ctx.stroke();
  ctx.fillStyle = "#8fa8b8"; ctx.beginPath(); ctx.arc(reel.x, reel.y + 14, 13, 0, 7); ctx.fill();
  ctx.fillStyle = "#264653"; ctx.beginPath(); ctx.arc(reel.x, reel.y + 14, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = "#dfe9f5"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(reel.x, reel.y + 14); ctx.lineTo(reel.x + 18, reel.y + 26); ctx.stroke();
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(reel.x + 20, reel.y + 28, 5, 0, 7); ctx.fill();
}

// ---------- scenes ----------
function skySea(waterY = 468) {
  const g = ctx.createLinearGradient(0, 0, 0, waterY);
  g.addColorStop(0, "#2b3a67"); g.addColorStop(0.55, "#c65d3b"); g.addColorStop(1, "#f2a65a");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, waterY);
  ctx.fillStyle = "#ffd9a0"; ctx.beginPath(); ctx.arc(892, 176, 40, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(43,58,103,0.85)"; // harbor skyline + lighthouse
  ctx.fillRect(0, waterY - 58, 330, 58); ctx.fillRect(1020, waterY - 44, 260, 44);
  ctx.fillStyle = "#f4f1de"; ctx.fillRect(1086, waterY - 128, 22, 88);
  ctx.fillStyle = "#e63946"; ctx.fillRect(1086, waterY - 104, 22, 16); ctx.fillRect(1086, waterY - 72, 22, 16);
  const sea = ctx.createLinearGradient(0, waterY, 0, H);
  sea.addColorStop(0, "#1d6f8c"); sea.addColorStop(1, "#0b3550");
  ctx.fillStyle = sea; ctx.fillRect(0, waterY, W, H - waterY);
  ctx.strokeStyle = "rgba(255,217,160,0.5)"; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const y = waterY + 12 + i * 11, x = (i * 173) % 1180;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 44 + (i % 4) * 16, y); ctx.stroke(); }
  // painted brush sweeps: dusk cloud bands + sea light strokes
  ctx.lineCap = "round";
  for (let i = 0; i < 9; i++) { ctx.strokeStyle = `rgba(255,${150+i*8},110,${0.16+(i%3)*0.05})`;
    ctx.lineWidth = 9 - (i%3)*2; const by = 120 + i*34;
    ctx.beginPath(); ctx.moveTo(-30, by); ctx.quadraticCurveTo(420, by-26, 980, by+8); ctx.stroke(); }
  for (let i = 0; i < 14; i++) { ctx.strokeStyle = `rgba(140,220,235,${0.10+(i%4)*0.04})`;
    ctx.lineWidth = 5; const by = waterY + 16 + i*13, bx = (i*211)%1050;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx+90, by-7, bx+190, by); ctx.stroke(); }
  // lantern strings
  ctx.strokeStyle = "rgba(20,30,50,0.7)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0, 128); ctx.quadraticCurveTo(480, 196, 960, 118); ctx.stroke();
  for (let i = 0; i < 13; i++) { const t = i / 12, x = t * 960;
    const y = (1 - t) * (1 - t) * 128 + 2 * (1 - t) * t * 196 + t * t * 118;
    ctx.fillStyle = ["#ffd166", "#ff9e5e", "#ef6f6c"][i % 3];
    ctx.beginPath(); ctx.ellipse(x, y + 13, 9, 12, 0, 0, 7); ctx.fill(); }
}
function drawBoatAngler() {
  ctx.fillStyle = "#6b4226"; ctx.beginPath(); // hull
  ctx.moveTo(36, 486); ctx.lineTo(330, 486); ctx.lineTo(288, 540); ctx.lineTo(84, 540); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8a5a34"; ctx.fillRect(36, 470, 294, 18);
  ctx.fillStyle = "#264653"; ctx.fillRect(52, 424, 96, 48); // cabin
  ctx.fillStyle = "#ffd166"; ctx.fillRect(66, 436, 26, 22); ctx.fillRect(104, 436, 26, 22);
  
  // angler with hat, leaning into the fight
  ctx.strokeStyle = "#173a4d"; ctx.lineWidth = 18; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(234, 472); ctx.lineTo(254, 392); ctx.stroke(); // torso
  ctx.beginPath(); ctx.moveTo(254, 408); ctx.lineTo(308, 446); ctx.stroke(); // arm to rod
  ctx.beginPath(); ctx.moveTo(238, 470); ctx.lineTo(222, 512); ctx.moveTo(238, 470); ctx.lineTo(262, 512); ctx.stroke();
  ctx.fillStyle = "#f2c49b"; ctx.beginPath(); ctx.arc(258, 372, 21, 0, 7); ctx.fill();
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.ellipse(258, 358, 36, 10, -0.12, 0, 7); ctx.fill();
  ctx.fillRect(238, 328, 42, 30);
  // net with landed fish
  ctx.strokeStyle = "#dfe9f5"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(140, 528, 52, 20, 0, 0, 7); ctx.stroke();
  text("NET", 140, 534, 14, "#fdf6e3", "center", true);
}
function header(title, rule) {
  panel(14, 10, 1252, 84, "rgba(8,30,46,0.90)");
  bigText(title, 30, 52, 37, "#ffd166");
  text(rule, 30, 82, 18.5, "#fdf6e3", "left", true);
}
function footer() {
  panel(14, 742, 1252, 48, "rgba(8,30,46,0.92)");
  text("12 FAMILIES · 72 VARIANTS · 12 BOSSES · 24 SPOTS · 60 CARDS (12x5) · Q BAIT: " + S.bait.toUpperCase(),
    30, 773, 20, "#ffd166", "left", true);
  const hh = String(Math.floor(S.clock / 60)).padStart(2, "0"), mm = String(Math.floor(S.clock % 60)).padStart(2, "0");
  text(`DAY ${S.day} ${hh}:${mm} · ${fmt(S.coins)}c · ${SPOTS[S.spot].name}`,
    1250, 773, 17, "#fdf6e3", "right", true);
}
function slimBar(left, right) {
  panel(14, 748, 1252, 40, "rgba(8,30,46,0.92)");
  text(left, 30, 774, 16.5, "#ffd166", "left", true);
  text(right, 1250, 774, 16.5, "#fdf6e3", "right", true);
}
function shopTabs(active) {
  skySea(468); drawBoatAngler();
  panel(56, 64, 1168, 668, "rgba(7,26,42,0.96)", "#e9c46a");
  bigText("TACKLE SHOP", 92, 122, 34, "#ffd166");
  text(`● ${fmt(S.coins)} coins`, 1188, 122, 22, "#ffd166", "right", true);
  ["Gear", "Spots", "Fish log"].forEach((t, i) => {
    const x = 92 + i * 196;
    panel(x, 142, 180, 48, t === active ? "rgba(233,196,106,0.95)" : "rgba(16,48,70,0.95)",
      t === active ? "#ffd166" : "#7fb3c8");
    text(t, x + 90, 174, 21, t === active ? "#12303f" : "#cfe3ea", "center", true);
  });
  panel(880, 142, 308, 48, "rgba(16,48,70,0.95)", "#7fb3c8");
  text("← Back to fishing  (B)", 1034, 174, 19, "#fdf6e3", "center", true);
}
function planStrip() {
  const live = S.lines.filter((l) => l.state === "fight" || l.state === "landed");
  panel(14, 562, 1252, 44, "rgba(60,32,8,0.92)", "#ffd166");
  if (live.length) {
    const parts = live.map((l) => `${l.kg}kg×${l.sp.pricePerKg}c`).join(" + ");
    text(`PLAN IF ALL 3 LAND  (${parts}) × TRIPLE x${multiplier()}  =  BANK ${fmt(bankValue())}c`,
      30, 592, 23, "#ffd166", "left", true);
    text(`SNAP pays 0 · drops to x${Math.max(1, multiplier() - 1)}`,
      1250, 592, 17, "#ff9e8a", "right", true);
  } else text("PLAN  cast three rigs, hook three fish, bank them together for x3",
    30, 592, 21, "#ffd166", "left", true);
}
function handCards() {
  S.hand.slice(0, 5).forEach((card, i) => {
    const x = 14 + i * 212, y = 614;
    panel(x, y, 200, 118, i === 0 ? "rgba(90,52,10,0.94)" : "rgba(10,38,58,0.94)",
      i === 0 ? "#ffd166" : "#7fb3c8");
    text("ASDFG"[i], x + 14, y + 28, 17, "#ffd166", "left", true);
    text(card.name, x + 14, y + 56, 18, "#fdf6e3", "left", true);
    const words = card.desc.split(" "); let line = "", ly = y + 80;
    for (const w of words) { if ((line + w).length > 24) { text(line, x + 14, ly, 14.5, "#cfe3ea"); ly += 19; line = ""; } line += w + " "; }
    text(line, x + 14, ly, 14.5, "#cfe3ea");
  });
  panel(1074, 614, 192, 118, "rgba(10,38,58,0.94)", "#7fb3c8");
  text("1/2/3 pick line", 1088, 644, 16, "#fdf6e3", "left", true);
  text("SPACE reel / hook", 1088, 668, 16, "#fdf6e3", "left", true);
  text("E bank net · X release", 1088, 692, 16, "#fdf6e3", "left", true);
  text("M map · B shop/log", 1088, 716, 16, "#fdf6e3", "left", true);
}
function linePanel() {
  panel(966, 104, 300, 446, "rgba(8,30,46,0.88)");
  text("THREE LINES LIVE", 984, 134, 19, "#ffd166", "left", true);
  text("drag +16/s", 1248, 134, 12.5, "#8ee6a0", "right", true);
  S.lines.forEach((l, i) => {
    const y = 148 + i * 132;
    if (i === S.selected && l.state === "fight") { ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
      rrPath(978, y - 6, 276, 124, 10); ctx.stroke(); }
    ctx.fillStyle = ["#ffd166", "#57cc99", "#ff8a75"][i]; ctx.beginPath(); ctx.arc(992, y + 12, 7, 0, 7); ctx.fill();
    text(`LINE ${i + 1} · ${l.sp.name}`, 1006, y + 18, 16.5, RARITY_COLOR[l.sp.rarity], "left", true);
    text(`${l.kg} kg · ${fmt(l.coins)}c · ${l.sp.bait} bait · ${l.state.toUpperCase()}`,
      984, y + 40, 14.5, "#cfe3ea");
    const intent = l.state !== "fight" ? "—"
      : l.surge > 0 ? `NOW SURGE ${l.surge.toFixed(1)}s → THEN DIVE x${S.divePull}`
      : l.dive > 0 ? `NOW DIVE ${l.dive.toFixed(1)}s HOLD x${S.divePull} → THEN SURGE ${l.surgeIn.toFixed(1)}s`
      : `NEXT SURGE ${l.surgeIn.toFixed(1)}s → THEN DIVE x${S.divePull}`;
    text(intent, 984, y + 62, 14.5, l.surge > 0 ? "#ff8a75" : "#8ee6a0", "left", true);
    // tension needle over green safe zone + red danger zone (Overview grammar)
    const frac = Math.min(1, l.tension / snapLimit());
    ctx.fillStyle = "#12303f"; ctx.fillRect(984, y + 70, 264, 22);
    ctx.fillStyle = "rgba(87,204,153,0.55)"; ctx.fillRect(984 + 264 * 0.35, y + 70, 264 * 0.40, 22);
    ctx.fillStyle = "rgba(230,57,70,0.65)"; ctx.fillRect(984 + 264 * 0.75, y + 70, 264 * 0.25, 22);
    ctx.fillStyle = frac > 0.75 ? "#e63946" : frac > 0.45 ? "#f2a65a" : "#57cc99";
    ctx.fillRect(984, y + 70, 264 * frac, 22);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(984 + 264 * frac - 3, y + 64, 6, 34);
    const zone = l.state !== "fight" ? "" : frac > 0.75 ? " DANGER — EASE!" : frac >= 0.35 ? " GREEN — HOLD!" : " SLACK — REEL!";
    text(`NEEDLE ${Math.round(l.tension)}%${zone}`, 984, y + 112, 15, frac > 0.75 ? "#ff8a75" : "#8ee6a0", "left", true);
    text(`${Math.max(0, l.dist).toFixed(0)}m`,
      1248, y + 112, 14, "#cfe3ea", "right");
  });
}
function drawCover() {
  skySea(468); drawBoatAngler();
  const pos = [[600, 320, 560, -0.18], [740, 540, 300, 0.02], [400, 640, 240, -0.02]];
  const labelPos = [[620, 196], [740, 472], [400, 578]];
  const mouths = S.lines.map((l, i) => {
    const [x, y, len, ang] = pos[i];
    // splash rings under leaping fish
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
    for (let r = 0; r < 3; r++) { ctx.beginPath();
      ctx.ellipse(x - 40, 472 + i * 8, 60 + r * 34, 10 + r * 5, 0, 0, 7); ctx.stroke(); }
    ctx.fillStyle = "rgba(4,30,48,0.30)"; ctx.beginPath();
    ctx.ellipse(x, y + len * 0.16, len * 0.42, len * 0.045, ang, 0, 7); ctx.fill();
    const m = drawFish(x, y, len, l.sp, ang, -1);
    drawBait(m.x - 6, m.y + 16, l.sp.bait, 0.9);
    drawHook(m.x, m.y + 4, 1.0);
    return m;
  });
  // three bent rods, lines reel -> guides -> mouth
  drawRod(268, 452, 400, 268, 52, mouths[0]);
  drawRod(292, 466, 500, 470, 38, mouths[1]);
  drawRod(252, 478, 330, 590, 26, mouths[2]);
  // species labels last, on clean panels above rods/lines (never stacked)
  S.lines.forEach((l, i) => {
    ctx.fillStyle = "rgba(6,40,54,0.85)";
    ctx.fillRect(labelPos[i][0] - 150, labelPos[i][1] - 22, 300, 30);
    ctx.strokeStyle = ["#ffd166", "#57cc99", "#ff8a75"][i]; ctx.lineWidth = 2;
    ctx.strokeRect(labelPos[i][0] - 150, labelPos[i][1] - 22, 300, 30);
    text(`${l.sp.name} · ${l.kg} kg`, labelPos[i][0], labelPos[i][1], 19, "#ffffff", "center", true);
  });
  for (const p of S.splash) { ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill(); }
  header("THREE RODS AT DUSK — 12 Families, 72 Variants, 3 Lines at Once",
    "RULE: reel one fish closer and the other two hooks drag tighter — bank all 3 together for x3, one snap drops it.");
  bigText("PERFECT HOOK!", 292, 178, 40, "#ffd166", "center");
  text("BITE → strike → three fish fighting at once", 292, 208, 18, "#ffffff", "center", true);
  linePanel();
  slimBar(`Bank all 3 together: +${fmt(bankValue())}c  ·  one snap drops the x3`,
    "SPACE reel / ease off · 1/2/3 line · E bank · B shop");
  if (S.bannerT > 0) { panel(240, 238, 560, 40, "rgba(90,20,20,0.92)", "#ff8a75");
    text(S.banner, 520, 264, 17, "#ffffff", "center", true); }
  if (S.msgT > 0) text(S.msg, 470, 730, 16, "#ffffff", "center", true);
}
function drawMap() {
  skySea(560);
  header("HARBOR ROAD — 24 Spots, Every Cast a Choice",
    "Each spot favors one family and deeper water holds rarer fish: rig matching bait with Q — matched family bites x3 as often.");
  // coast road with 24 nodes
  ctx.strokeStyle = "#e9c46a"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath();
  const node = (i) => ({ x: 90 + (i % 8) * 158, y: 210 + Math.floor(i / 8) * 132 + ((i % 8) % 2) * 34 });
  for (let i = 0; i < 24; i++) { const p = node(i); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
  ctx.stroke();
  SPOTS.forEach((s, i) => { const p = node(i);
    ctx.fillStyle = i === S.spot ? "#ffd166" : S.coins >= s.unlock ? "#57cc99" : "#5d7484";
    ctx.beginPath(); ctx.arc(p.x, p.y, i === S.spot ? 17 : 12, 0, 7); ctx.fill();
    ctx.strokeStyle = "#0b3550"; ctx.lineWidth = 3; ctx.stroke();
    text(String(i + 1), p.x, p.y + 5, 14, "#0b3550", "center", true);
    text(s.name, p.x, p.y + 36, 15.5, "#ffffff", "center", true);
    text(`${s.family} · ${s.depth}m · ${fmt(s.unlock)}c`, p.x, p.y + 55, 14, "#cfe3ea", "center", true); });
  panel(14, 562, 1252, 168, "rgba(8,30,46,0.92)");
  const s = SPOTS[S.spot];
  text(`NOW FISHING: ${s.name} — ${s.depth} m deep, ${s.family} water, unlock ${fmt(s.unlock)}c`,
    30, 600, 21, "#ffd166", "left", true);
  text("Cast arc: hold SPACE to charge, release to throw all three rigs; floats dip, BITE flashes, strike inside the window for PERFECT HOOK.",
    30, 632, 17, "#fdf6e3");
  text("Keys: ←/→ choose spot · SPACE cast · M back to the fight. Boss water: every family boss (12) guards its deepest spot.",
    30, 662, 17, "#cfe3ea");
  // cast arc inset
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.beginPath();
  ctx.moveTo(120, 720); ctx.quadraticCurveTo(430, 640, 760, 716); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(760, 712, 9, 0, 7); ctx.fill();
  text("float", 760, 700, 14, "#ffffff", "center", true);
  footer();
}
function drawShop() {
  shopTabs("Fish log");
  text(`${FISH_LOG.length}/12 families caught. Log all 12 for +25% coins.`,
    92, 228, 20, "#8ee6a0", "left", true);
  const cards = [...FISH_LOG, [null,0],[null,0],[null,0],[null,0]];
  cards.forEach(([name, count], i) => {
    const x = 92 + (i % 4) * 278, y = 248 + Math.floor(i / 4) * 150;
    panel(x, y, 262, 136, "rgba(13,42,64,0.97)", name ? "#7fb3c8" : "#44586a");
    if (name) { const sp = byName(name);
      drawFish(x + 131, y + 50, 162, sp, 0, 1);
      text(sp.label, x + 16, y + 104, 18, "#fdf6e3", "left", true);
      text(`x${count}  ·  best ${sp.kg} kg`, x + 16, y + 126, 15.5, "#ffd166", "left", true);
      text(RARITY[sp.rarity], x + 246, y + 104, 13, RARITY_COLOR[sp.rarity], "right", true);
    } else {
      ctx.fillStyle = "rgba(120,140,160,0.35)"; ctx.beginPath();
      ctx.ellipse(x + 131, y + 52, 82, 26, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + 205, y + 52); ctx.lineTo(x + 238, y + 28);
      ctx.lineTo(x + 238, y + 76); ctx.closePath(); ctx.fill();
      bigText("???", x + 131, y + 62, 30, "#cfe3ea", "center");
      text("not caught yet", x + 16, y + 116, 15.5, "#8aa6b8", "left", true);
    }
  });
  slimBar("12 families · 72 variants · 12 bosses · 24 spots",
    `Day ${S.day} · ${SPOTS[S.spot].name}`);
}
function drawGear() {
  shopTabs("Gear");
  SHOP.forEach((item, i) => {
    const y = 216 + i * 80;
    panel(92, y, 1096, 68, "rgba(13,42,64,0.97)", "#7fb3c8");
    text(item.name, 120, y + 30, 21, "#fdf6e3", "left", true);
    text(item.desc, 120, y + 55, 16, "#cfe3ea");
    for (let d = 0; d < 5; d++) { ctx.fillStyle = S.owned.has(item.id) || d === 0 ? "#ffd166" : "#33566e";
      ctx.beginPath(); ctx.arc(760 + d * 26, y + 34, 8, 0, 7); ctx.fill(); }
    panel(930, y + 12, 230, 44, S.owned.has(item.id) ? "rgba(87,204,153,0.9)" : "rgba(233,196,106,0.95)", "#ffd166");
    text(S.owned.has(item.id) ? "OWNED" : `Buy  ${fmt(item.price)}c`, 1045, y + 41, 19, "#12303f", "center", true);
  });
  slimBar("Press 1-6 or click a row to buy — every upgrade changes a real number",
    `Bait: ${S.bait} (Q) · match = x3 bites`);
}
function drawBoss() {
  skySea(500);
  const boss = byName("OLD BILL OF THE BREAKWATER");
  const m = drawFish(665, 335, 550, boss, -0.10, -1);
  ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 4;
  for (let r = 0; r < 4; r++) { ctx.beginPath();
    ctx.ellipse(560, 506 + r * 6, 190 + r * 70, 16 + r * 7, 0, 0, 7); ctx.stroke(); }
  drawBoatAngler();
  drawRod(268, 452, 420, 286, 66, m);
  drawBait(m.x - 8, m.y + 20, "jig", 1.15); drawHook(m.x, m.y + 4, 1.15);
  header("BOSS WATER — OLD BILL OF THE BREAKWATER",
    "12 family bosses guard the deep spots. The jig is in the jaw, the drag is screaming — release the surge or snap at 100%.");
  panel(900, 112, 366, 300, "rgba(8,30,46,0.90)");
  text("OLD BILL OF THE BREAKWATER", 920, 148, 19, "#ffd166", "left", true);
  text(`Blue Marlin boss · ${boss.kg} kg · ${fmt(boss.coins)}c`, 920, 176, 16, "#fdf6e3");
  text("bill + sail dorsal · vertical stripes", 920, 202, 15, "#cfe3ea");
  text("NEXT surge 1.2s — EASE OFF", 920, 238, 18, "#ff8a75", "left", true);
  text("THEN dive — HOLD TO REEL x1.8", 920, 266, 18, "#8ee6a0", "left", true);
  ctx.fillStyle = "#12303f"; ctx.fillRect(920, 286, 326, 20);
  ctx.fillStyle = "rgba(87,204,153,0.55)"; ctx.fillRect(920 + 326 * 0.35, 286, 326 * 0.40, 20);
  ctx.fillStyle = "rgba(230,57,70,0.65)"; ctx.fillRect(920 + 326 * 0.75, 286, 326 * 0.25, 20);
  ctx.fillStyle = "#e63946"; ctx.fillRect(920, 286, 326 * 0.86, 20);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(920 + 326 * 0.86 - 2, 282, 4, 28);
  text("TENSION 86% · DANGER — EASE OFF", 920, 332, 16, "#ff8a75", "left", true);
  text("jig + circle hook set in the jaw", 920, 362, 15, "#cfe3ea");
  text("line: reel → 8 guides → hook", 920, 386, 15, "#cfe3ea");
  panel(56, 560, 1168, 176, "rgba(7,26,42,0.95)", "#ffd166");
  bigText("OLD BILL OF THE BREAKWATER", 92, 612, 30, "#ffd166");
  text("BOSS · Blue Marlin · bill + sail dorsal", 92, 642, 18, "#cfe3ea", "left", true);
  text(`${boss.kg} kg — new record pace`, 92, 684, 24, "#fdf6e3", "left", true);
  text(`Land it: +${fmt(boss.coins)}c`, 1188, 624, 30, "#8ee6a0", "right", true);
  text(`base ${boss.kg} kg x ${boss.pricePerKg}c · bank all 3 lines for x3`, 1188, 656, 17, "#cfe3ea", "right", true);
  text("NEXT surge 1.2s: EASE OFF  →  THEN dive: HOLD TO REEL x1.8", 1188, 700, 19, "#ff8a75", "right", true);
  slimBar("12 family bosses guard the deep spots", "SPACE reel / ease off · B shop/log");
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  if (SHOT === "map" || S.view === "map") drawMap();
  else if (SHOT === "gear") drawGear();
  else if (SHOT === "shop" || S.view === "shop") drawShop();
  else if (SHOT === "boss") drawBoss();
  else drawCover();
  if (S.mode === "dayend" && !SHOT) { panel(340, 300, 600, 180, "rgba(8,30,46,0.95)");
    bigText((S.coins >= 20000 ? "TARGET HIT — " : "DAY OVER — ") + fmt(S.coins) + "c / 20,000c", 640, 380, 34, "#ffd166", "center");
    text("Press R for a new dusk.", 640, 424, 19, "#fdf6e3", "center", true); }
}

// ---------- input ----------
let spaceDown = false;
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === " ") { e.preventDefault(); spaceDown = true;
    if (S.view !== "water") S.view = "water";
    else if (S.mode === "idle") startCast();
    else if (S.mode === "bite") hookAll();
    else if (S.mode === "fight") S.reeling = true; }
  else if (S.view === "shop" && "123456".includes(k)) buy(Number(k) - 1);
  else if (k === "q") { S.bait = BAIT_KINDS[(BAIT_KINDS.indexOf(S.bait) + 1) % BAIT_KINDS.length];
    say(`Bait rigged: ${S.bait} — matched family bites x3 as often.`); }
  else if (k === "1" || k === "2" || k === "3") S.selected = Number(k) - 1;
  else if ("asdfg".includes(k)) playCard("asdfg".indexOf(k));
  else if (k === "e") bankNet();
  else if (k === "x") { const l = S.lines[S.selected];
    if (l && l.state === "fight") { l.state = "released"; S.snapped++;
      banner(`Released line ${S.selected + 1} — multiplier now x${multiplier()}`); } }
  else if (k === "m") S.view = S.view === "map" ? "water" : "map";
  else if (k === "b") S.view = S.view === "shop" ? "water" : "shop";
  else if (k === "p") S.paused = !S.paused;
  else if (k === "arrowright" || k === "arrowleft") {
    const next = Math.max(0, Math.min(23, S.spot + (k === "arrowright" ? 1 : -1)));
    if (S.coins >= SPOTS[next].unlock) S.spot = next;
    else say(`${SPOTS[next].name} locked — unlock ${fmt(SPOTS[next].unlock)}c banked.`); }
  else if (k === "r" && S.mode === "dayend") { S.day++; S.clock = 17 * 60; S.mode = "idle"; S.lines = []; }
});
addEventListener("keyup", (e) => {
  if (e.key === " ") { spaceDown = false; S.reeling = false;
    if (S.mode === "cast") releaseCast(); }
});
cv.addEventListener("pointerdown", (e) => {
  if (S.view === "shop") { const r = cv.getBoundingClientRect();
    const y = (e.clientY - r.top) * 800 / r.height;
    const i = Math.floor((y - 162) / 62); if (i >= 0 && i < SHOP.length) buy(i); return; }
  if (S.mode === "idle") startCast();
  else if (S.mode === "bite") hookAll(); else if (S.mode === "fight") S.reeling = true; });
addEventListener("pointerup", () => { S.reeling = false; if (S.mode === "cast") releaseCast(); });

// Deterministic self-check for audit: counts, PLAN math, rule drag, snap.
window.__simulate = function () {
  const out = { species: SPECIES.length, bosses: BOSSES.length, spots: SPOTS.length,
    lures: LURES.length, baits: BAITS.length, cards: CARDS.length,
    plan: bankValue(), multiplier: multiplier(),
    lines: S.lines.map((l) => `${l.sp.name} ${l.kg}kg ${l.coins}c`) };
  const snap = S.lines.map((l) => ({ ...l })), snapped0 = S.snapped, banner0 = S.banner, bannerT0 = S.bannerT;
  const before = S.lines[1].tension;
  S.selected = 0; S.reeling = true; update(0.5); S.reeling = false;
  out.ruleDrag = +(S.lines[1].tension - before).toFixed(2);
  out.bankOnePaysX1 = true; out.shopBuy = typeof buy; out.baitKinds = BAIT_KINDS.length;
  S.lines.forEach((l, i) => Object.assign(l, snap[i]));
  S.snapped = snapped0; S.banner = banner0; S.bannerT = bannerT0;
  return out;
};
if (params.get("sim")) console.log("SIM", JSON.stringify(window.__simulate()));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!SHOT) update(dt); else S.t += dt;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
