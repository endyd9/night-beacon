const A = require('node:assert/strict')
const T = require('./web/tide')
const { execFileSync } = require('node:child_process')
const check = (run, log, t, reason) =>
  JSON.parse(
    execFileSync(process.execPath, [require.resolve('./replay')], {
      input: JSON.stringify({ run, log, t, reason }),
    })
  )
function pick(s, n = 0) {
  A.equal(s.cards.length, 3)
  A.equal(new Set(s.cards).size, 3)
  if (s.lv.filter(Boolean).length < 8 || s.lv.some((v) => v > 0 && v < 3))
    A(s.cards.some((v) => v < 10))
  for (let id of s.cards)
    if (id < 10) {
      A(s.lv[id] < 3)
      if (s.lv.filter(Boolean).length === 8) A(s.lv[id])
    }
  T.choose(s, n)
}
for (let weapon = 0; weapon < 3; weapon++) {
  let run = { weapon, tickets: 8, seed: 701 },
    s = T.create(run)
  for (let n = 8; n; n--) {
    A.equal(s.pending, n)
    A.equal(s.level, 9)
    A.equal(s.t, 0)
    T.tick(s, 1)
    A.equal(s.t, 0)
    pick(s)
  }
  A.equal(s.clock, 120)
  A.equal(s.xp, 0)
  A.equal(s.en.length, 0)
  A.equal(s.loot.length, 0)
  let firstBoss = 0
  for (let i = 0; i < 1800; i++) {
    s.p.hp = 100
    if (s.cards.length) pick(s)
    T.tick(s, (i % 128) + 1)
    if (s.en.some((e) => e.boss) && !firstBoss) firstBoss = s.t
  }
  A.equal(firstBoss, 1800)
  A.equal(s.clock, 180)
  A.equal(Math.floor(s.t / 30), 60)
  A.equal(Math.floor(s.t / 300), 6)
  let a = T.create({ ...run, tickets: 0 })
  a.loot.push({ x: 0, y: 0, value: 9000 })
  T.tick(a)
  let pending = a.pending
  A(pending > 8)
  for (let n = 0; n < 24; n++) {
    A(a.pending > 0)
    pick(a)
  }
  A.equal(a.lv.filter(Boolean).length, 8)
  A.equal(a.lv.filter((x) => x === 3).length, 8)
  while (a.cards.length) {
    A(a.cards.every((v) => v >= 10))
    pick(a)
  }
  let copy = T.create({ ...run, tickets: 0 })
  while (copy.t < 3900 && !copy.dead) {
    if (copy.cards.length) pick(copy)
    if (copy.t % 49 === 0) copy.log.push([copy.t, 1 + (copy.t % 128)])
    T.tick(copy, 1 + ((copy.t - (copy.t % 49)) % 128))
  }
  let r = check({ ...run, tickets: 0 }, copy.log, copy.t, copy.dead || '포기')
  A.equal(r.score, Math.floor(copy.t / 30))
  A.equal(r.earned, Math.floor(copy.t / 300))
  A.deepEqual(r.lv, copy.lv)
  A.equal(r.kills, copy.kills)
  console.log(T.weapons[weapon], copy.level, r.score, r.kills)
}
const long = T.create({ weapon: 1, tickets: 0, seed: 100 })
let seen = new Set(),
  bosses = []
for (let i = 0; i < 30 * 910; i++) {
  if (long.cards.length) pick(long)
  long.p.hp = 100
  long.dead = ''
  T.tick(long, (Math.floor(i / 17) % 128) + 1)
  for (let e of long.en) {
    A(Number.isFinite(e.x + e.y + e.hp))
    seen.add(e.k)
    if (e.boss && !bosses.find((b) => b[1] === e.id)) bosses.push([e.k, e.id, long.t])
  }
}
A.deepEqual(
  bosses.map((b) => b[0]),
  [24, 25, 26, 24, 25]
)
A.deepEqual(
  bosses.map((b) => b[2]),
  [5400, 10800, 16200, 21600, 27000]
)
for (let i = 0; i < 24; i++) A(seen.has(i), 'enemy ' + i)
console.log('Passed 15:10 encounter schedule, card rules, all weapons and replay')
