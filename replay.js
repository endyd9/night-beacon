const Tide = require('./web/tide')
const fs = require('fs')
const { run, log, t, reason } = JSON.parse(fs.readFileSync(0, 'utf8'))
let s = Tide.create(run)
let u = 0
function check(ok) {
  if (!ok) throw Error('Invalid input history')
}
function until(end) {
  check(Number.isSafeInteger(end) && end >= s.t && end <= t)
  while (s.t < end) {
    check(!s.cards.length && !s.dead)
    Tide.tick(s, u)
  }
}
for (let event of log) {
  check(Array.isArray(event) && event.length === 2)
  let [frame, v] = event
  until(frame)
  check(Number.isInteger(v) && v >= 0 && v <= 131)
  if (v >= 129) Tide.choose(s, v - 129)
  else {
    check(!s.dead && !s.cards.length && frame < t)
    u = v
  }
}
until(t)
check(reason === '포기' || (s.dead && reason === s.dead))
console.log(
  JSON.stringify({
    level: s.level,
    kills: s.kills,
    bosses: s.bosses,
    lv: s.lv,
    pass: s.pass,
    reason: s.dead || reason,
    score: Math.floor(t / 30),
    earned: Math.floor(t / 300),
  })
)
