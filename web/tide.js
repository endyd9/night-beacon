// Fixed 30 Hz simulation shared by the WebView and settlement replay.
const Tide = (() => {
  const TAU = 2 * Math.PI,
    F = 30,
    clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
    len = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
    at = (p, a, d) => ({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }),
    inside = (a, b, w) => Math.cos(a - b) >= Math.cos(w)
  const weapons = ['파도칼', '별총', '등불']
  const lines = [
    '뒤물결|뒤쪽 120° 베기|양옆까지 전방위 베기|양 끝에서 전진하는 빛살 2개',
    '닻별|회전 칼날 1개|반대편에 칼날 추가|궤도 반경 53~110으로 맥동',
    '해진|발밑 62칸 충격파|98칸까지 추가 파동|마지막 파동으로 밀치기',
    '물걸음|65칸 이동마다 잔상|지나온 길 다시 베기|잔상이 사라지며 적 흡인',
    '되갚음|피격 시 원형 베기|직후 1.6초 피해 절반|4초 무피해 시에도 발동',
    '소금흉터|베인 적에게 지속 피해|다시 베면 흉터 파열|파열 시 주변에 흉터 전염',
    '회항도끼|먼 적에게 투척|귀환하며 재타격|손에 돌아오면 원형 베기',
    '뱃머리|진행 방향으로 검기|검기가 적을 관통|처치 시 좌우로 분리',
    '유리돛|주기적으로 전방 탄 차단|양옆까지 240° 방어|차단한 탄 반사',
    '일기토|최고 체력 적에게 강타|같은 적 연타 시 최대 2배속|4회 누적 시 광역 강타',
    '별소나기|부채꼴 5발|외곽 2발 추가|근거리 3발 적중 시 후방 파편',
    '수평선|직선 관통탄|관통마다 위력 +35%|끝에서 역방향 재관통',
    '물수제비|명중 시 1회 도약|최대 3회 도약|마지막에 두 갈래 분기',
    '북극성|먼 위협 정밀 사격|3초간 약점으로 피해 +25%|종료 시 누적 피해 30% 폭발',
    '부표|80칸마다 기뢰 설치|폭발 후 감속 웅덩이|외곽에 꼬마 기뢰 2개',
    '쌍돛|왼쪽 포대 지원|오른쪽 포대 추가|주기적 교차 사격',
    '유빙|기본탄으로 감속|3회 명중 시 동결|해동 시 얼음 파편 6개',
    '갈매기|추적탄 1발|세 표적 분산 추적|표적 소멸 시 가속 재추적',
    '폭뢰|밀집 지점에 폭격|외곽 5곳 순차 폭격|중심으로 불길 수렴',
    '역류|접근하는 적 밀치기|밀린 적과 충돌 피해|충돌 지점에 탄막',
    '불씨|걸음마다 불길|불길 이탈 후에도 화상|사망 시 주변으로 불길 전파',
    '용오름|밀집 지점으로 흡인|중심부 반복 피해|소멸 시 바깥으로 밀침',
    '벼락|강한 적에게 낙뢰|주변 3회 연쇄|끝점에 다시 낙뢰',
    '해무|주변 90칸 감속|1초 머무르면 냉해|이탈 시 서리 길 생성',
    '등피|주기적으로 보호막 1회|접촉 피해 반사|소진·만료 시 충격파',
    '산호|처치한 곳에 가시|주변 3곳 순차 개화|끝꽃에서 가시 8발',
    '등대망|빛기둥 2개|기둥 사이 광선|3개로 삼각형 내부 공격',
    '정적|가까운 탄 무리 감속|안의 적도 둔화|종료 시 내부 탄 소거',
    '낙성|무리에 대형 충돌|외곽 6곳에 분열 낙하|분열 지점을 잇는 고리 폭발',
    '잔향|같은 곳에 지연 반복|두 번째 반경 64로 확장|세 번째는 원래 적을 추적',
    '심지|공격력',
    '갑판|방어율',
    '선체|최대 체력',
    '순풍|이동 속도',
    '자석|흡수 반경',
  ].map((row) => row.split('|'))
  const names =
    '표류자 떼게 뜀눈 철갑 소뿔 망루 먹물 쌍알 닻폭탄 약손 활지느러미 복어 산호포 두더지 방패탑 낚시꾼 전깃줄 왕복새 산란낭 돌장이 나선뱀 안개칼 윤포 기수 쇄빙선 조여드는달 심해제독 잔물결'.split(
      ' '
    )
  const starts = [0, 60, 120, 180, 300, 420, 540]
  const rocks = [
    [-140, -110, 76, 40],
    [95, 60, 66, 52],
    [-102, 150, 35, 95],
    [120, -238, 42, 105],
    [-305, 40, 110, 44],
    [245, -78, 110, 38],
    [-220, -298, 102, 55],
    [185, 228, 98, 64],
    [-320, 300, 76, 45],
    [7, -370, 92, 44],
    [-40, 367, 70, 46],
    [360, -310, 46, 140],
    [-415, -165, 42, 154],
    [408, 95, 44, 120],
  ].map(([x, y, w, h], i) => ({ x, y, w, h, i }))
  function rand(s) {
    s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
    return s.seed / 4294967296
  }
  function stats(s) {
    let [a, d, h, v, m] = s.pass
    return [
      100 + 15 * a,
      Math.round((750 * d) / (d + 6)) / 10,
      100 + 20 * h,
      Math.round(123 + (85 * v) / (v + 5)),
      Math.round(55 + (115 * m) / (m + 5)),
    ]
  }
  function offer(s) {
    let pool = s.lv
      .map((v, i) => i)
      .filter((i) => s.lv[i] < 3 && (s.lv[i] || s.lv.filter(Boolean).length < 8))
    let pick = (a) => a.splice(Math.floor(rand(s) * a.length), 1)[0]
    s.cards = pool.length ? [pick(pool)] : []
    pool.push(10, 11, 12, 13, 14)
    while (s.cards.length < 3) s.cards.push(pick(pool))
  }
  function create({ weapon, tickets, seed }) {
    let s = {
      weapon,
      tickets,
      seed,
      clock: tickets * 15,
      t: 0,
      p: { x: 0, y: 0, hp: 100, a: 0, face: 0, dist: 0 },
      lv: Array(10).fill(0),
      pass: [0, 0, 0, 0, 0],
      level: 1 + tickets,
      pending: tickets,
      xp: 0,
      need: need(1 + tickets),
      cards: [],
      en: [],
      bul: [],
      fx: [],
      zones: [],
      loot: [],
      walls: [],
      cd: {},
      kills: 0,
      bosses: [],
      id: 0,
      next: 180,
      wave: 0,
      intro: 0,
      band: -1,
      dead: '',
      log: [],
      notice: '',
      until: 0,
    }
    if (tickets) offer(s)
    return s
  }
  function need(l) {
    return l < 9 ? (l === 1 ? 8 : 6 + l * 7) : 68 + 8 * (l - 9) + Math.floor((l - 9) ** 1.45)
  }
  function choose(s, k) {
    if (!Number.isInteger(k) || !s.cards.length || k < 0 || k > 2) throw Error('선택 오류')
    let i = s.cards[k],
      v = i >= 10 ? ++s.pass[i - 10] : ++s.lv[i]
    if (i === 12) s.p.hp += 20
    s.log.push([s.t, 129 + k])
    s.notice = lines[i + 10 * s.weapon * (i < 10)][0] + ' ' + v + '단계'
    s.until = s.t + 60
    s.cd[i] = 0
    s.cards = []
    if (--s.pending) offer(s)
  }
  function move(s, p, a, d) {
    let old = p.x
    p.x = clamp(p.x + d * Math.cos(a), -490, 490)
    if (blocked(s, p)) p.x = old
    old = p.y
    p.y = clamp(p.y + d * Math.sin(a), -490, 490)
    if (blocked(s, p)) p.y = old
  }
  function blocked(s, p) {
    return [...rocks, ...s.walls.filter((w) => w.wait <= 0)].some(
      (b) => Math.abs(p.x - b.x) < b.w / 2 + 8 && Math.abs(p.y - b.y) < b.h / 2 + 8
    )
  }
  function add(s, k, o, hp = 0) {
    if (s.en.length >= 145 && (k < 24 || k === 27)) return
    let scale = 1 + s.clock / 160 + Math.max(0, s.clock - 540) / 115
    let boss = k >= 24 && k <= 26
    let life =
      hp ||
      (boss
        ? (1150 + 500 * (k - 24)) * (1 + Math.floor((s.clock - 180) / 540) * 1.6)
        : Math.round((k === 27 ? 6 : [3, 7, 14, 18, 19].includes(k) ? 42 : k === 1 ? 8 : 15) * scale))
    let e = {
      x: o.x,
      y: o.y,
      k,
      id: ++s.id,
      hp: life,
      max: life,
      boss,
      r: boss ? 24 : k === 1 || k === 27 ? 7 : 12,
      cd: 24 + Math.floor(rand(s) * 45),
      a: dir(o, s.p),
      age: 0,
    }
    s.en.push(e)
    return e
  }
  function spawn(s, k, a, r = 370) {
    let p = s.p
    for (let j = 0; j < 28; j++) {
      let o = at(p, a + j * 0.62, r)
      if (Math.abs(o.x) > 484 || Math.abs(o.y) > 484 || blocked(s, o)) continue
      let e = add(s, k, o)
      if (!e) return
      if (k === 1 || k === 16) {
        let b = at(o, a + 1.57, 48)
        if (!blocked(s, b) && Math.abs(b.x) < 490 && Math.abs(b.y) < 490) {
          let twin = add(s, k, b)
          if (twin && k === 16) e.link = twin.id
        }
      }
      return e
    }
  }
  function wave(s) {
    let t = s.clock,
      band = t >= 540 ? 6 : starts.findIndex((x, i) => x <= t && starts[i + 1] > t)
    if (band !== s.band) {
      s.band = band
      s.intro = 0
      s.wave = 0
    }
    if (t >= s.next - 10 && s.approach == null) {
      let start = rand(s) * TAU
      for (let q = 0; q < 32; q++) {
        let angle = start + (q * TAU) / 32,
          o = at(s.p, angle, 235)
        if (Math.max(Math.abs(o.x), Math.abs(o.y)) < 484 && !blocked(s, o)) {
          s.approach = angle
          break
        }
      }
      s.approach ??= start
    }
    if (t >= s.next) {
      s.en = s.en.filter((e) => !e.boss && !e.guard)
      s.bul = s.bul.filter((b) => !b.boss)
      s.zones = s.zones.filter((z) => !z.boss)
      let e = spawn(s, 24 + ((s.next / 180 - 1) % 3), s.approach, 235)
      if (e) {
        e.cd = 48
        e.cycle = Math.floor((s.next - 180) / 540)
        e.entry = 45
      }
      s.next += 180
      s.approach = null
    }
    if (--s.wave > 0) return
    let boss = s.en.some((e) => e.boss),
      rest = t % 30 > 22
    s.wave = Math.max(5, Math.floor(28 / (1 + t / 345))) * (boss ? 3 : rest ? 2 : 1)
    if (s.en.length > 112 && (s.intro >= 4 || band >= 6)) return
    let k =
      s.intro < 4 && band < 6 && t >= starts[band] + s.intro * (starts[band + 1] - starts[band]) * 0.18
        ? band * 4 + s.intro++
        : Math.floor(rand(s) * ((band + 1) * 4 > 24 ? 24 : (band + 1) * 4))
    if (t < 10) k = 0
    spawn(s, k, rand(s) * TAU, t < 5 ? 115 + t * 13 : 330 + rand(s) * 60)
    if (!boss && !rest && s.en.length < 105 && t >= 7)
      spawn(s, t < 10 ? 0 : Math.floor(rand(s) * Math.min(24, band * 4 + s.intro)), rand(s) * TAU, 270)
  }
  function tick(s, u = 0) {
    if (s.dead || s.cards.length) return
    let p = s.p,
      t = ++s.t,
      clock = (s.clock = t / F + s.tickets * 15)
    let [power, def, max, speed, reach] = stats(s)
    let [a, b, c, d, f, g, h, i, j, k] = s.lv,
      blade = s.weapon === 0,
      gun = s.weapon === 1,
      lantern = s.weapon === 2
    let enemies = s.en,
      bul = s.bul,
      fx = s.fx,
      zones = s.zones
    const pos = (o) => ({ x: o.x, y: o.y })
    function ready(key, n) {
      if ((s.cd[key] || 0) > t) return false
      s.cd[key] = t + n
      return true
    }
    function effect(o, type, r, ang = 0, w = 0, life = 10) {
      if (fx.length < 160) fx.push({ ...pos(o), type, r, ang, w, life, max: life })
    }
    function zone(o, type, r, wait, life, more = {}) {
      if (zones.length < 260) zones.push({ ...pos(o), type, r, wait, life, max: life, ...more })
    }
    function shot(o, ang, v, damage, type = 'light', more = {}) {
      if (bul.length > 520 && !more.bad) return
      bul.push({ ...pos(o), ang, v, damage, type, life: 60, r: 4, ...more })
    }
    function spread(o, ang, n, width, v, damage, type, more) {
      for (let z = 0; z < n; z++) shot(o, ang + (z - (n - 1) / 2) * width, v, damage, type, more)
    }
    function near(o, r, weight = (e) => -len(o, e), skip = []) {
      let best = -Infinity,
        found
      for (let e of enemies)
        if (e.hp > 0 && !e.hidden && !skip.includes(e.id) && len(o, e) <= r) {
          let score = weight(e)
          if (score > best) {
            best = score
            found = e
          }
        }
      return found
    }
    function crowd(list, radius = 54) {
      let best = 0,
        center = list[0]
      for (let o of list.slice(0, 32)) {
        let count = list.filter((y) => len(y, o) < radius).length
        if (count > best) {
          best = count
          center = o
        }
      }
      return center
    }
    function push(e, ang, n) {
      if (e.boss) {
        e.slow = t + 12
        e.flash = t + 3
        e.hp -= Math.abs(n) * 0.22
        return
      }
      move(s, e, ang, n)
    }
    function hit(e, n, o = p) {
      if (e.hp <= 0 || e.hidden) return
      let amount = (n * power) / 100
      if (e.k === 3 && inside(dir(e, o), e.a, 1) && !e.open) amount = 0
      if (e.guardUntil > t) amount *= 0.45
      if (e.k === 26 && enemies.some((m) => m.guard === e.id && m.hp > 0)) amount *= 0.2
      if (e.weak > t) {
        amount *= 1.25
        e.stored += amount
      }
      e.hp -= amount
      e.flash = t + 3
    }
    function area(o, r, n, knock = 0, ang = 0, w = Math.PI) {
      for (let e of enemies)
        if (len(o, e) <= r + e.r && inside(dir(o, e), ang, w)) {
          hit(e, n, o)
          if (knock) push(e, dir(o, e), knock)
        }
    }
    function burst(o, r, n, knock = 0) {
      effect(o, 'ring', r)
      area(o, r, n, knock)
    }
    function counter() {
      burst(p, 98, 38)
      if (f >= 2) p.armor = t + 48
      s.cd.counter = t + 120
    }
    function shieldEnd() {
      p.shield = 0
      if (f === 3) burst(p, 100, 56, 25)
    }
    function hurt(n, source) {
      if (p.inv > t || s.dead) return
      if (p.shield > t) {
        shieldEnd()
        p.inv = t + 15
        return
      }
      p.hp = Math.max(
        0,
        p.hp -
          Math.max(
            1,
            Math.round(
              n *
                (clock < 60 ? 0.42 : clock < 150 ? 0.65 : 1) *
                (1 - def / 100) *
                (p.armor > t ? 0.5 : 1)
            )
          )
      )
      p.inv = t + (clock < 120 ? 38 : 24)
      p.hurt = t
      if (blade && f) counter()
      if (!p.hp) s.dead = source
    }
    let last = pos(p)
    if (u) {
      p.face = ((u - 1) * TAU) / 128
      move(s, p, p.face, speed / F)
    }
    p.dx = p.x - last.x
    p.dy = p.y - last.y
    p.dist += len(last, p)
    wave(s)
    enemies = s.en
    bul = s.bul
    zones = s.zones
    let target = near(p, 310),
      strong = near(p, 295, (e) => e.hp),
      far = near(p, 310, (e) => len(e, p)),
      group
    if (target) p.a = dir(p, target)
    function pack() {
      return (group ??=
        crowd(enemies.filter((e) => !e.hidden && e.hp > 0 && len(e, p) <= 310)) || target)
    }
    if (blade) {
      if (target && len(p, target) < 88 && ready('main', 15)) {
        function slash(ang, w, base) {
          effect(p, 'arc', 85, ang, w)
          for (let e of enemies)
            if (len(p, e) < 85 + e.r && inside(dir(p, e), ang, w)) {
              hit(e, 21)
              if (base && g) {
                if (e.cut > t && g >= 2) {
                  hit(e, 32)
                  effect(e, 'ring', 30)
                  if (g === 3) for (let m of enemies) if (len(m, e) < 68) m.cut = t + 75
                }
                e.cut = t + 75
              }
            }
        }
        slash(p.a, 1.26, true)
        if (a) slash(p.a + Math.PI, a > 1 ? 1.9 : 1.05, false)
        if (a === 3)
          for (let sign of [-1, 1])
            shot(at(p, p.a + sign * 1.57, 62), p.a, 8, 30, 'knife', { pierce: 1 })
      }
      if (b)
        for (let q = 0; q < Math.min(b, 2); q++) {
          let o = at(
            p,
            t * 0.13 + q * Math.PI,
            53 + (b === 3 ? (57 * (1 - Math.cos(t * 0.055))) / 2 : 0)
          )
          if (t % 5 === 0) area(o, 13, 12)
        }
      if (c && ready(2, 100)) {
        burst(p, 62, 27, c === 3 ? 14 : 0)
        if (c > 1) zone(p, 'burst', 98, 10, 1, { n: 33, push: c === 3 ? 46 : 0 })
      }
      if (d && p.dist >= 65) {
        p.dist -= 65
        burst(p, 40, 22)
        zone(p, 'trace', 56, 0, 18, { d, ang: p.face })
      }
      if (f === 3 && t - (p.hurt || 0) >= 120 && ready('counter', 120)) counter()
      if (h && far && ready(6, 72)) shot(p, dir(p, far), 9, 44, 'axe', { pierce: 1, life: 36, back: h })
      if (i && ready(7, 44)) shot(p, p.face, 9, 32, 'knife', { pierce: i > 1, split: i === 3 })
      if (j && ready(8, 105)) p.wall = t + 64
      if (k && strong && ready(9, Math.round(46 / (1 + (p.combo || 0) * 0.25)))) {
        p.combo = k > 1 && p.duel === strong.id ? Math.min(4, p.combo + 1) : 0
        p.duel = strong.id
        hit(strong, 62)
        effect(strong, 'bolt', 32)
        if (k === 3 && p.combo === 4) burst(strong, 76, 47)
      }
    } else if (gun) {
      if (target && ready('main', 17))
        for (let q = 0; q < 3; q++) zone(p, 'fire', 1, q * 3, 1, { ang: p.a })
      if (target && a && ready(0, 51)) spread(p, p.a, a === 1 ? 5 : 7, 0.17, 9, 16, 'fan', { batch: t })
      if (target && b && ready(1, 64))
        shot(p, p.a, 11, 31, 'lance', { pierce: 1, life: 32, back: b === 3 ? 2 : 0, grow: b > 1 })
      if (far && d && ready(3, 81)) {
        hit(far, 68)
        effect(far, 'bolt', 33)
        if (d > 1) {
          far.weak = t + 90
          far.stored = 0
          far.pop = d === 3
        }
      }
      if (f && p.dist >= 80) {
        p.dist -= 80
        zone(p, 'mine', 52, 0, 360, { rank: f })
      }
      if (g && target && ready(5, 24))
        for (let q = 0; q < Math.min(g, 2); q++) {
          let o = at(p, q ? 0 : Math.PI, 37)
          shot(o, dir(o, target), 10, 17)
          if (g === 3 && t % 96 < 24)
            shot(o, dir(o, at(p, p.a + (q ? 1 : -1) * 0.45, 125)), 9, 25, 'lance', { pierce: 1 })
        }
      if (i && target && ready(7, 48))
        enemies
          .filter((e) => !e.hidden && e.hp > 0)
          .sort((x, y) => len(p, y) - len(p, x))
          .slice(0, i === 1 ? 1 : 3)
          .forEach((e) => shot(p, dir(p, e), 6, 37, 'seek', { lock: e.id, relock: i === 3, life: 110 }))
      if (j && target && ready(8, 105)) {
        let o = pack()
        zone(o, 'burst', 62, 18, 1, { n: 70 })
        if (j >= 2)
          for (let q = 0; q < 5; q++) {
            let pt = at(o, (q * TAU) / 5, 65)
            zone(pt, 'burst', 38, 25 + q * 3, 1, { n: 40 })
            if (j === 3) zone(pt, 'funnel', 26, 39, 15, { ang: dir(pt, o) })
          }
      }
      if (k && target && len(p, target) < 95 && ready(9, 27)) {
        hit(target, 23)
        push(target, p.a, 22)
        effect(target, 'ring', 26)
        if (k > 1) target.bash = t + 9
      }
    } else {
      if (target && ready('main', 24)) {
        zone(target, 'burst', 46, 5, 1, { n: 29 })
        if (k) {
          zone(target, 'burst', k > 1 ? 64 : 46, 14, 1, { n: 24 })
          if (k === 3) zone(target, 'burst', 70, 23, 1, { n: 35, follow: target.id })
        }
      }
      if (a && p.dist >= 19) {
        p.dist -= 19
        zone(p, 'flame', 23, 0, 60)
      }
      if (b && target && ready(1, 105)) zone(pack(), 'vortex', 94, 0, 57)
      if (c && strong && ready(2, 60)) {
        let e = strong,
          ids = []
        while (e) {
          effect(e, 'bolt', 40)
          hit(e, 72)
          ids.push(e.id)
          if (c === 1 || ids.length === 4 || !near(e, 110, undefined, ids)) break
          e = near(e, 110, undefined, ids)
        }
        if (c === 3) zone(e, 'burst', 53, 12, 1, { n: 54 })
      }
      if (d)
        for (let e of enemies) {
          if (len(e, p) < 90) {
            e.slow = t + 6
            e.frost = (e.frost || 0) + 1
            if (d > 1 && e.frost > 30 && t % 10 === 0) hit(e, 13)
          } else if (e.frost) {
            if (d === 3) zone(e, 'ice', 35, 0, 60)
            e.frost = 0
          }
        }
      if (f && ready(4, 172)) p.shield = t + 110
      if (p.shield === t) shieldEnd()
      if (h && ready(6, 100)) {
        let o = target || p
        zone(o, 'nodes', 83, 0, 70, {
          points: [-1.57, 0.524, 2.618].slice(0, h === 3 ? 3 : 2).map((v) => at(o, v, 62)),
        })
      }
      if (i && ready(7, 88)) {
        let shots = bul.filter((x) => x.bad).sort((x, y) => len(x, p) - len(y, p))
        zone(crowd(shots.slice(0, 12)) || target || p, 'time', 81, 0, 65)
      }
      if (j && target && ready(8, 118)) {
        let o = pack()
        zone(o, 'burst', 91, 23, 1, { n: 96 })
        if (j > 1)
          for (let q = 0; q < 6; q++)
            zone(at(o, (q * TAU) / 6, 83), 'burst', 41, 28 + q * 2, 1, { n: 49 })
        if (j === 3) zone(o, 'halo', 86, 43, 1)
      }
    }

    function segment(o, a, b) {
      let x = b.x - a.x,
        y = b.y - a.y
      let v = clamp(((o.x - a.x) * x + (o.y - a.y) * y) / (x * x + y * y || 1), 0, 1)
      return len(o, { x: a.x + v * x, y: a.y + v * y })
    }
    function warning(e, n, r = 0, o = e) {
      e.warn = n
      e.full = n
      e.aim = pos(o)
      e.radius = r
      e.angle = dir(e, o)
    }
    function danger(o, r, wait, life, source, extra = {}) {
      if (zones.filter((z) => z.bad && len(o, z) < r + z.r && z.wait < wait + 12).length >= 2) return
      zone(o, 'risk', r, wait, life, { bad: true, source, ...extra })
    }
    function attack(e, ang, n = 1, gap = 0.23, v = 3.3) {
      if (bul.filter((x) => x.bad).length > 105) return
      spread(e, ang, n, gap, v, 12, 'red', { bad: true, source: names[e.k], boss: e.boss, life: 145 })
    }
    function away(o, r = 50) {
      for (let e of enemies) if (e.hp > 0 && len(e, o) < r) push(e, dir(o, e), 15)
    }
    function bossAI(e, A, R) {
      let phase = e.hp < e.max / 2,
        m = e.cycle
      if (e.entry > 0) {
        e.entry--
        return
      }
      if (e.k === 24) {
        if (e.run) {
          let old = pos(e)
          move(s, e, e.angle, 11 + m)
          if (--e.run === 0 || len(e, old) < 5) {
            e.run = 0
            e.open = phase && !e.twice ? 18 : 62
            e.cd = e.open
            if (phase && !e.twice) e.turn = e.angle + Math.PI * 0.68
            else e.twice = false
          }
        } else if (e.warn) {
          if (!--e.warn) e.run = 31 + m
        } else if (--e.cd <= 0) {
          warning(e, Math.max(29, 53 - m * 3), 0, p)
          if (e.turn != null) {
            e.angle = e.turn
            e.turn = null
            e.twice = true
          }
          e.aim = at(e, e.angle, (11 + m) * (31 + m))
        } else if (!e.open) move(s, e, A, 1.8)
      }
      if (e.k === 25) {
        if (R > 154) move(s, e, A, 1.6)
        if (--e.cd <= 0) {
          zone(p, 'ring', 245 + Math.min(55, m * 10), 40, 124, {
            gap: rand(s) * TAU,
            spin: phase ? 0.013 + m * 0.002 : 0,
            width: Math.max(0.34, 0.67 - m * 0.05),
            boss: true,
            bad: true,
            source: names[e.k],
          })
          e.cd = Math.max(136, 190 - 8 * m)
        }
      }
      if (e.k === 26) {
        let linked = enemies.filter((y) => y.guard === e.id && y.hp > 0)
        if (R > 182) move(s, e, A, 1.4)
        if (e.warn) {
          if (!--e.warn) attack(e, e.angle, 7 + m * 2, 0.18, 4)
        } else if (!linked.length && e.linked) {
          e.linked = false
          e.cd = 95
          e.open = 95
        } else if (--e.cd <= 0) {
          if (!linked.length && (!phase || !e.volley)) {
            for (let q = 0; q < 3 + Math.min(4, m); q++) {
              let pt = at(e, A + Math.PI + (q * TAU) / (3 + Math.min(4, m)), 80)
              if (len(pt, p) > 68 && !blocked(s, pt) && Math.abs(pt.x) < 488 && Math.abs(pt.y) < 488) {
                let ally = add(s, 0, pt, 70 * (m + 1))
                if (ally) ally.guard = e.id
              }
            }
            e.linked = true
            e.volley = true
            e.cd = 126
          } else {
            if (phase) {
              for (let l of linked) l.leave = true
              e.linked = false
              e.volley = false
            }
            warning(e, 38, 0, p)
            e.cd = 83
          }
        }
      }
    }
    for (let e of enemies) {
      if (e.hp <= 0) continue
      let A = dir(e, p),
        R = len(e, p),
        K = e.k
      e.age++
      if (e.open) e.open--
      if (e.weak === t && e.pop) burst(e, 70, (e.stored * 0.3 * 100) / power)
      if (e.cut > t && t % 15 === 0) hit(e, 8)
      if (e.burn > t && t % 10 === 0) hit(e, 10)
      if (e.freeze === t && gun && h === 3) spread(e, 0, 6, TAU / 6, 7, 18, 'ice')
      if (e.boss) {
        bossAI(e, A, R)
      } else if (!(e.freeze > t)) {
        let step =
          (K === 0 ? 1.35 : K === 1 || K === 27 ? 2.6 : 1.82) *
          Math.min(2, 1 + clock / 1100) *
          (e.slow > t ? 0.44 : 1) *
          (e.fast > t ? 1.65 : 1)
        let heading = A,
          sign = e.id % 2 ? 1 : -1
        e.a = A
        if (e.bash > t) {
          let victim = near(e, 30, undefined, [e.id])
          if (victim) {
            hit(e, 28)
            hit(victim, 28)
            e.bash = 0
            if (gun && k === 3) zone(e, 'barrage', 39, 0, 19)
          }
        }
        if (e.dash) {
          heading = e.angle
          step = e.dashSpeed
          if (!--e.dash && e.returning) {
            e.angle += Math.PI
            e.dash = 24
            e.returning = false
          }
        } else if (e.warn) {
          step = 0
          if (!--e.warn) {
            switch (K) {
              case 2:
              case 4:
              case 17:
              case 21:
                e.dash = K === 2 ? 13 : 24
                e.dashSpeed = K === 2 ? 8 : 10
                e.returning = K === 17
                e.hidden = false
                break
              case 5:
              case 12:
                attack(e, e.angle, K === 5 ? 1 : 5)
                break
              case 8:
                danger(e.aim, 44, 30, 4, names[K])
                break
              case 9:
                for (let m of enemies) if (len(e, m) < 105 && !m.boss) m.hp = Math.min(m.max, m.hp + 12)
                effect(e, 'heal', 105)
                break
              case 11:
                danger(e, 60, 0, 2, names[K])
                e.leave = true
                break
              case 13:
                Object.assign(e, e.aim)
                e.hidden = false
                burst(e, 38, 0)
                if (len(e, p) < 38) hurt(17, names[K])
                break
              case 14:
                for (let m of enemies) if (len(e, m) < 98) m.guardUntil = t + 62
                effect(e, 'heal', 98)
                break
              case 15:
                if (inside(A, e.angle, 0.35) && R < 265) move(s, p, A + Math.PI, 36)
                break
              case 18:
                for (let v of [-1, 1]) {
                  let z = at(e, A + v, 25)
                  if (len(z, p) > 65) add(s, 27, z)
                }
                break
              case 19:
                if (len(e.aim, p) > 44 && !blocked(s, e.aim))
                  s.walls.push({ ...e.aim, w: 62, h: 15, wait: 26, life: 112 })
                break
              case 22:
                for (let n = 2; n < 18; n++) attack(e, e.gap + (n * TAU) / 18, 1, 0, 2.6)
                e.gap += 0.54
                break
              case 23:
                for (let m of enemies) if (len(e, m) < 126) m.fast = t + 50
                effect(e, 'speed', 126)
                break
            }
            e.cd = Math.floor(
              (K === 11 ? 24 : K === 5 ? 86 : 119) / (1 + Math.max(0, clock - 540) / 520)
            )
          }
        } else {
          if (K === 1) heading += sign * (R > 72 ? 0.85 : 0.12)
          if (K === 3) {
            step *= 0.75
            if (e.age % 109 < 22) e.open = 2
          }
          if ([5, 9, 12, 14, 15, 18, 19, 22, 23].includes(K)) {
            if (R < 144) step = R < 106 ? -1 : 0
          }
          if (K === 6 && t % 16 === 0) danger(e, 16, 12, 68, names[K])
          if (K === 10 || K === 20)
            heading += sign * (K === 10 ? 0.93 : 1.31 * Math.max(0, 1 - e.age / 305))
          if (K === 16 && e.link) {
            let m = enemies.find((y) => y.id === e.link)
            if (m) {
              e.end = pos(m)
              if (e.age > 30 && segment(p, e, m) < 5) hurt(12, names[K])
            } else e.end = null
          }
          if (K === 13 && e.age < 85 && R > 58) {
            e.hidden = true
            step = 3.1
          }
          if (K === 21 && e.age > 40 && e.cd > 0) {
            e.hidden = true
            step = 0
          }
          if (--e.cd <= 0 && R < 315) {
            let ahead = at(p, p.face, u ? 62 : 20)
            switch (K) {
              case 2:
                if (R < 118) warning(e, 22, 0, p)
                break
              case 4:
                warning(e, 28, 0, ahead)
                break
              case 5:
              case 12:
              case 15:
                warning(e, 25, 0, p)
                break
              case 8:
              case 19:
                warning(e, 12, K === 8 ? 44 : 26, ahead)
                break
              case 9:
              case 14:
              case 18:
              case 23:
                warning(e, 24, K === 23 ? 126 : 85)
                break
              case 11:
                if (R < 71) warning(e, 26, 60)
                break
              case 13:
                warning(e, 29, 38, R < 112 ? at(e, A, Math.max(0, R - 12)) : p)
                break
              case 17:
                warning(e, 32, 0, p)
                e.aim = at(e, A, 240)
                break
              case 21: {
                let o = at(p, p.face + sign * 1.57, 150)
                if (!blocked(s, o) && Math.max(Math.abs(o.x), Math.abs(o.y)) < 480) Object.assign(e, o)
                e.hidden = false
                warning(e, 32, 0, p)
                break
              }
              case 22:
                e.gap ??= A
                warning(e, 27, 40)
                break
            }
          }
        }
        if (!e.warn && !e.dash && !e.hidden && t % 3 === 0) {
          let m = enemies[(enemies.indexOf(e) + 1) % enemies.length]
          if (m && m !== e && len(e, m) < 19) heading += sign * 0.7
        }
        if (e.hidden) Object.assign(e, at(e, heading, step))
        else move(s, e, heading, step)
      }
      if (!e.hidden && len(e, p) < e.r + 6 && !e.open && !e.warn && !e.entry) {
        if (lantern && f > 1 && p.shield > t) hit(e, 38)
        hurt(e.boss ? 24 : K === 1 ? 7 : 12 + Math.floor(clock / 100), names[K])
        if (!e.boss) push(e, dir(p, e), 10)
      }
    }
    for (let z of zones) {
      if (z.follow) {
        let m = enemies.find((e) => e.id === z.follow)
        if (m) Object.assign(z, pos(m))
      }
      if (--z.wait > 0) continue
      let R = len(z, p),
        n = z.life
      switch (z.type) {
        case 'fire':
          shot(z, z.ang, 11, 12, 'light')
          break
        case 'burst':
          burst(z, z.r, z.n, z.push)
          break
        case 'risk':
          if (R < z.r + 5) hurt(16, z.source)
          break
        case 'trace':
          if (n === 10 && z.d >= 2) area(z, 56, 24, 0, z.ang + Math.PI, 0.88)
          if (n === 1 && z.d === 3) area(z, 73, 15, -24)
          break
        case 'mine':
          if (near(z, 31)) {
            burst(z, z.r, 62)
            z.life = 1
            if (z.rank > 1) zone(z, 'ice', 56, 0, 80)
            if (z.rank === 3)
              for (let angle of [0, Math.PI]) zone(at(z, angle, 55), 'mine', 32, 5, 165, { rank: 1 })
          }
          break
        case 'funnel':
          Object.assign(z, at(z, z.ang, 4))
          if (n % 4 === 0) area(z, z.r, 14)
          break
        case 'flame':
          if (t % 7 === 0)
            for (let e of enemies)
              if (len(e, z) < z.r + e.r) {
                hit(e, 11)
                if (a > 1) e.burn = t + 65
              }
          break
        case 'ice':
          for (let e of enemies) if (len(e, z) < z.r) e.slow = t + 6
          break
        case 'vortex':
          if (n % 4 === 0) area(z, z.r, b > 1 ? 14 : 0, n === 1 && b === 3 ? 54 : -10)
          break
        case 'time':
          for (let x of bul)
            if (x.bad && len(z, x) < z.r) {
              x.slow = t + 2
              if (n === 1 && i === 3) x.life = 0
            }
          if (i > 1) for (let e of enemies) if (len(e, z) < z.r) e.slow = t + 8
          break
        case 'nodes':
          if (n % 7 === 0)
            for (let e of enemies) {
              let [l, m, o] = z.points
              if (
                z.points.some((x) => len(x, e) < 23) ||
                (h > 1 && segment(e, l, m) < 10) ||
                (o && [l, m, o].every((x, v) => inside(dir(x, e), dir(x, z), 0.53)))
              )
                hit(e, 35, z)
            }
          break
        case 'halo':
          for (let e of enemies) if (Math.abs(len(e, z) - z.r) < 29) hit(e, 72, z)
          effect(z, 'ring', z.r)
          break
        case 'ring':
          z.r -= 1.85
          z.gap += z.spin
          if (Math.abs(R - z.r) < 9 && !inside(dir(z, p), z.gap, z.width)) hurt(23, z.source)
          break
        case 'barrage':
          if (n % 4 === 0) spread(z, p.a, 5, 0.3, 8, 15)
          break
        case 'flower':
          burst(z, 38, 29)
          if (z.last) spread(z, 0, 8, TAU / 8, 6, 22, 'thorn')
          break
      }
      z.life--
    }
    for (let x of bul) {
      if (--x.life < 0) continue
      if (x.lock) {
        let m = enemies.find((e) => e.id === x.lock && e.hp > 0)
        if (!m && x.relock) {
          m = near(x, 480)
          if (m) {
            x.lock = m.id
            x.v = 10
          }
        }
        if (m) x.ang = dir(x, m)
      }
      if (x.back && x.life === 17) {
        x.ang = x.back === 2 ? x.ang + Math.PI : dir(x, p)
        x.ids = []
        x.life = 36
        x.returning = x.back
        x.back = 0
      }
      if (x.returning && x.type === 'axe') {
        x.ang = dir(x, p)
        if (len(x, p) < 13) {
          if (x.returning === 3) burst(p, 74, 54)
          x.life = 0
          continue
        }
      }
      Object.assign(x, at(x, x.ang, x.v * (x.slow > t ? 0.23 : 1)))
      if (x.bad) {
        if (p.wall > t && len(x, p) < 48 && inside(dir(p, x), p.a, j === 1 ? 1.1 : 2.1)) {
          effect(x, 'ring', 17)
          if (j === 3) shot(x, dir(x, near(x, 320) || at(x, x.ang + Math.PI, 100)), 8, 45, 'knife')
          x.life = 0
        } else if (len(x, p) < x.r + 7) {
          hurt(x.damage, x.source)
          x.life = 0
        }
        continue
      }
      for (let e of enemies) {
        if (e.hp <= 0 || e.hidden || len(e, x) > e.r + x.r || x.ids?.includes(e.id)) continue
        let n = x.damage
        hit(e, n, x)
        if (x.grow) x.damage *= 1.35
        if (x.split && e.hp <= 0) for (let sign of [-1, 1]) shot(e, x.ang + sign * 1.57, 9, 33, 'knife')
        if (gun && x.type === 'light') {
          if (h) {
            e.slow = t + 45
            if (h > 1 && (e.chill = (e.chill || 0) + 1) % 3 === 0 && !(e.immune > t)) {
              if (e.boss) hit(e, 22)
              else e.freeze = t + 19
              e.immune = t + 60
            }
          }
          if (c) {
            x.jump ??= c === 1 ? 1 : 3
            let m = near(e, 130, undefined, [...(x.ids || []), e.id])
            if (x.jump && m) {
              x.jump--
              x.ang = dir(e, m)
              x.life = 32
              x.hop = true
            } else if (c === 3) spread(e, x.ang, 2, 1.34, 9, 24, 'fan')
          }
        }
        if (x.batch && a === 3 && len(p, e) < 100) {
          if (e.batch !== x.batch) {
            e.batch = x.batch
            e.count = 0
          }
          if (++e.count === 3) spread(e, x.ang + Math.PI, 6, 0.32, 7, 24, 'shard')
        }
        if (x.pierce || x.hop) {
          ;(x.ids ??= []).push(e.id)
          if (x.hop) {
            x.hop = false
            break
          }
        } else {
          x.life = 0
          break
        }
      }
    }
    for (let e of enemies)
      if (e.hp <= 0 && !e.leave) {
        s.kills++
        s.loot.push({ ...pos(e), value: e.boss ? 30 : e.k === 27 ? 1 : 2 })
        if (e.boss) {
          s.bosses.push({ k: e.k, t })
          s.loot.push({ ...pos(e), heal: 35 })
        }
        if (e.k === 7)
          for (let v of [1, -1]) {
            let atDeath = at(e, v, 17)
            if (len(atDeath, p) < 48) atDeath = at(p, dir(p, e) + v * 0.42, 52)
            add(s, 27, atDeath)
          }
        if (lantern && g) {
          zone(e, 'flower', 38, 2, 1)
          if (g > 1)
            for (let q = 0; q < 3; q++)
              zone(at(e, (q * TAU) / 3, 44), 'flower', 38, 6 + q * 4, 1, { last: g === 3 && q === 2 })
        }
        if (lantern && a === 3 && e.burn > t) zone(e, 'flame', 42, 0, 54)
        if (e.pop && e.weak > t) burst(e, 65, (e.stored * 0.3 * 100) / power)
        effect(e, 'dust', 21)
      }
    s.en = enemies.filter((e) => e.hp > 0 && !e.leave)
    s.bul = bul.filter((x) => x.life > 0)
    s.zones = zones.filter((x) => x.life > 0)
    s.fx = fx.filter((x) => --x.life > 0)
    s.walls = s.walls.filter((w) => {
      if (--w.wait === 0 && Math.abs(w.x - p.x) < 41 && Math.abs(w.y - p.y) < 18) return false
      return --w.life > 0
    })
    s.loot = s.loot.filter((o) => {
      let r = len(o, p)
      if (r < reach + (s.weapon === 2 ? 20 : 0)) o.pull = true
      if (!o.pull) return true
      if (r > 10) {
        Object.assign(o, at(o, dir(o, p), 10))
        return true
      }
      if (o.heal) {
        if (!s.dead) p.hp = Math.min(max, p.hp + o.heal)
      } else s.xp += o.value
      return false
    })
    while (s.xp >= s.need && !s.dead) {
      s.xp -= s.need
      s.level++
      s.need = need(s.level)
      s.pending++
    }
    if (s.pending) offer(s)
  }
  return { create, choose, tick, stats, names, lines, weapons, rocks, TAU, at, dir, len: len }
})()
if (typeof module !== 'undefined') module.exports = Tide
