'use strict'
const $ = (s) => document.querySelector(s),
  page = $('#page'),
  hud = $('#hud'),
  field = $('canvas'),
  I = Art.symbol,
  T = Tide
const sec = (t) =>
  String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0')
const get = (k, v) => JSON.parse(localStorage.getItem(k) ?? 'null') ?? v
function put(k, v) {
  localStorage.setItem(k, JSON.stringify(v))
  return v
}
function key() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
    x.toString(16).padStart(2, '0')
  ).join('')
}
let token = get('device') || put('device', key())
let prefs = get('prefs', { music: 45, sound: 65, vibe: 55, shake: true, low: false })
let who = get('profile'),
  connected = false,
  busy = false,
  screenName = '',
  game,
  run,
  weapon = 0,
  amount = 1
let stick,
  input = 0,
  current = 0,
  readyAt = 0,
  last = 0,
  buffer = 0,
  tipTimer,
  modalBack,
  previewStart
let muted = false,
  ac,
  background = null
const glyph = ['sword', 'gun', 'lamp']
const base = [
  '가까운 적을 향해 넓게 베어 냅니다.',
  '가장 가까운 적에게 세 발씩 쏩니다.',
  '가까운 적의 발밑에서 빛이 터집니다.',
]
const style = [
  '적진을 가르며 포위에서 탈출하세요.',
  '거리를 벌려 여러 적을 일렬로 노리세요.',
  '불길과 소용돌이로 길목을 지키세요.',
]
let url = window.BEACON_URL || ''
function tone(kind) {
  if (!prefs.sound || muted || !ac || ac.state==='closed') return
  let [start, end, time, type] = {
    tap: [680, 410, 0.065, 'square'],
    hit: [156, 35, 0.18, 'sawtooth'],
    alert: [1000, 580, 0.28, 'square'],
    up: [380, 1520, 0.29, 'triangle'],
    buy: [1880, 900, 0.22, 'sine'],
    fire: [330, 85, 0.067, 'triangle'],
    pick: [980, 1490, 0.047, 'sine'],
  }[kind]
  let o = ac.createOscillator(),
    gain = ac.createGain(),
    t = ac.currentTime
  o.type = type
  o.frequency.setValueAtTime(start, t)
  o.frequency.exponentialRampToValueAtTime(end, t + time)
  gain.gain.setValueAtTime(((kind === 'fire' ? 0.026 : 0.085) * prefs.sound) / 100, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + time)
  o.connect(gain)
  gain.connect(ac.destination)
  o.start(t)
  o.stop(t + time)
}
function buzz(ms) {
  if (prefs.vibe) {
    let v = Math.floor((ms * prefs.vibe) / 100)
    if (window.webkit?.messageHandlers?.buzz) window.webkit.messageHandlers.buzz.postMessage(v)
    else navigator.vibrate?.(v)
  }
}
function combatMix() {
  if (!background || muted || screenName !== 'fight' || !game) return
  background.play(game.en.some(e=>e.boss))
}

function unlockAudio() {
  if (document.hidden) return
  muted=false
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ac.state !== 'running') ac.resume().catch(() => {})
    if (!background) {
      background=new BeaconScore(ac,prefs.music,()=>toast('배경음을 불러올 수 없습니다.'))
      background.prepare()
    }
    if (screenName==='fight') combatMix()
  } catch { toast('오디오를 사용할 수 없습니다.') }
}
for(const type of ['pointerdown','keydown','touchend','click']) {
  document.addEventListener(type,unlockAudio,{capture:true,passive:true})
}
function toast(msg) {
  clearTimeout(tipTimer)
  $('#toast').textContent = msg
  tipTimer = setTimeout(() => ($('#toast').textContent = ''), 3000)
}
const btn = (action, label, cls = '', attrs = '') =>
  `<button class="${cls}" data-do="${action}" ${attrs}>${label}</button>`
const square = (action, sym, title) => btn(action, I(sym), 'square', 'aria-label="' + title + '"')
const row = (l, r) => '<div class="row"><span>' + l + '</span><strong>' + r + '</strong></div>'
const money = () =>
  `<div class="money">${I('coin')} ${who?.gold ?? 0}<span>${I('ticket')}</span> ${
    who?.tickets ?? 0
  }</div>`
const card = (x) => '<div class="card">' + x + '</div>'
function show(name, body, title = '', back = 'home', mode = 'panel') {
  stop()
  screenName = name
  page.className = mode
  if (name !== 'fight') background?.silence(!['pause','growth','ready','confirm'].includes(name))
  page.innerHTML =
    (title
      ? `<header>${square(
          back,
          'back',
          '뒤로'
        )}<h1>${title}</h1><div style="width:44px"></div></header>`
      : '') + body
  page.scrollTop = 0
  if (screenName !== 'fight') hud.innerHTML = ''
}
function setProfile(r) {
  who = {
    id: r.id,
    name: r.name,
    gold: r.gold,
    tickets: r.tickets,
    best: r.best,
    linked: r.linked,
    run: r.run,
  }
  put('profile', who)
}
async function api(path, data = {}, timeout = 6500) {
  let abort = new AbortController(),
    timer = setTimeout(() => abort.abort(), timeout)
  try {
    let response = await fetch(url + '/api/' + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: key(), ...data }),
      signal: abort.signal,
    })
    let r = await response.json()
    connected = response.status < 500
    if (!response.ok) {
      let error = Error(r.error)
      error.rejected = response.status === 409
      throw error
    }
    return r
  } catch (e) {
    if (e.rejected) throw e
    connected = false
    throw Error('연결이 끊겼습니다. 네트워크를 확인해 주세요.')
  } finally {
    clearTimeout(timer)
  }
}
async function task(fn) {
  if (busy) return
  busy = true
  let b = document.createElement('div')
  b.id = 'loading'
  b.textContent = '항구에 연결 중…'
  let timer = setTimeout(() => $('#game').append(b), 290)
  try {
    await fn()
  } catch (e) {
    toast(e.message)
    if (e.message.includes('인증이 만료')) expired()
  } finally {
    busy = false
    clearTimeout(timer)
    b.remove()
  }
}
function home() {
  game = null
  run = null
  stick = null
  let active = who?.run,
    pending = get('pending')
  let launch = needsHost()
    ? '항구 서버 연결'
    : pending
    ? '정산 내역 보기'
    : active
    ? '항해 이어가기'
    : !get('tutorial')
    ? '첫 출격'
    : '출격 준비'
  let label = pending
    ? '정산 대기 중'
    : active
    ? T.weapons[active.weapon] + '  ·  ' + sec(bestSnap(active).t / 30)
    : '최고 기록　<b>' + sec(who?.best || 0) + '</b>'
  show(
    'home',
    `<header>${money()}<span class="stretch"></span>${square('guide', 'help', '게임 안내')}${square(
      'settings',
      'gear',
      '설정'
    )}</header>
<div class="bottom">
<div class="best">${I('crown')} ${label}</div>
${btn('launch', I('play') + launch, 'primary')}
<nav>${[
      ['store', 'shop', '상점'],
      ['history', 'log', '내 기록'],
      ['board', 'cup', '세계 순위'],
      ['account', 'person', '계정'],
    ]
      .map(([id, v, l]) => btn(id, I(v) + l))
      .join('')}</nav></div>`,
    '',
    '',
    'home'
  )
}
function expired() {
  show(
    'expired',
    '<h2>기기 인증 만료</h2><p>이 기기에 연결된 계정이 삭제되었거나 서버가 변경되었습니다. 새 등대지기를 만들면 기기의 이전 저장 정보가 지워집니다.</p>' +
      btn('reset', '새 등대지기 만들기'),
    '계정 확인'
  )
}
function needsHost() {
  return (
    !url && (location.hostname === 'app.nightbeacon.local' || !location.protocol.startsWith('http'))
  )
}
async function connect() {
  if (needsHost()) return
  try {
    let r = await api('enter')
    setProfile(r)
    if (screenName === 'home') home()
    if (get('pending')) await sendPending()
  } catch (e) {
    if (e.rejected && e.message.includes('인증')) expired()
    else if (screenName === 'home') toast('연결 끊김 · 저장한 항해는 이어갈 수 있어요.')
  }
}
function guide() {
  show(
    'guide',
    `<h2>등대의 불을 지켜요</h2>
${card(
  '<h3>손가락 하나로 항해</h3><p>아무 곳이나 누르고 끌면 이동하고 떼면 멈춰요. 무기는 자동으로 공격합니다. 붉은 선과 원이 차오르기 전에 벗어나세요.</p>'
)}
${card(
  '<h3>빛 조각을 모아 성장</h3><p>적이 남긴 민트색 조각에 다가가세요. 성장 중에는 시간이 멈춥니다. 전용 기술 8종과 다섯 가지 지속 효과를 조합할 수 있어요.</p>'
)}
${card(
  '<h3>3분마다 나타나는 바다의 주인</h3><p>쇄빙선은 돌진을 옆으로 피한 뒤 멈출 때 노리세요. 조여드는 달은 고리의 빈틈으로, 심해제독은 선으로 연결된 부하부터 공략하세요.</p>'
)}
<p>생존 1초마다 1점, 10초마다 1골드입니다. 레벨업권으로 건너뛴 시간은 제외합니다.</p>
${btn('launch', '출격 준비', 'primary')}${btn('home', '안내 건너뛰기')}`,
    '항해 안내'
  )
}
function select(w = weapon, use = false) {
  weapon = w
  let n = use ? who?.tickets || 0 : 0
  previewStart = performance.now()
  show(
    'select',
    `<div class="tabs">${T.weapons
      .map((v, i) => btn('weapon' + i, I(glyph[i]) + v, 'weapon ' + (i === w ? 'active' : '')))
      .join('')}</div>
<canvas class="preview"></canvas>
<div class="card"><h3>${base[w]}</h3><p>${style[w]}</p><small>${T.lines
      .slice(10 * w, 10 * w + 4)
      .map((v) => v[0])
      .join('　·　')}</small></div>
<div class="row"><strong>레벨업권</strong>${money()}</div>
<div class="tabs">${btn('normal', '일반 출격', !n ? 'active' : '')}${btn(
      'all',
      '전부 사용',
      n ? 'active' : ''
    )}</div>
<p id="plan">${
      n
        ? '레벨업권 ' +
          n +
          '장 소모 · ' +
          (n + 1) +
          '레벨 시작<br>처음 ' +
          sec(n * 15) +
          ' 생략 · 첫 보스까지 ' +
          sec(180 - n * 15) +
          '<br>생략 시간은 점수와 골드에서 제외됩니다.'
        : '1레벨 시작　·　첫 보스까지 03:00'
    }</p>
<div class="stretch"></div>${btn('start' + n, I('play') + '출격 확정', 'primary')}`,
    '무기 선택'
  )
}
function preview(now) {
  let c = $('.preview')
  if (!c) return
  if (c.width !== 320) {
    c.width = 320
    c.height = 116
  }
  let g = c.getContext('2d'),
    v = ((now - previewStart) * 0.001) % 4,
    rank = Math.floor(v / 2),
    a = v % 1
  g.imageSmoothingEnabled = false
  g.fillStyle = '#0b2040'
  g.fillRect(0, 0, 320, 116)
  g.fillStyle = '#235078'
  for (let i = 0; i < 38; i++) g.fillRect((i * 43) % 320, (i * 29) % 116, 6, 2)

  g.save()
  g.scale(1, 1)
  for (let i = 0; i < 3; i++) {
    let x = 182 + (i % 2) * 44,
      y = 32 + i * 25
    g.fillStyle = '#fb7a6b'
    g.fillRect(x - 8, y - 6, 16, 14)
    g.fillRect(x - 5, y - 10, 10, 6)
    g.fillStyle = '#351333'
    g.fillRect(x - 8, y - 3, 12, 4)
    g.fillStyle = 'white'
    g.fillRect(x - 7, y - 2, 3, 2)
  }

  g.fillStyle = '#70f6e7'
  g.strokeStyle = '#70f6e7'
  g.lineWidth = 5
  function arc(x, y, r, from, to) {
    g.beginPath()
    g.arc(x, y, r, from, to)
    g.stroke()
  }
  if (!weapon) {
    arc(117, 57, 49 + 27 * a, -1.2, 1.2)
    if (rank) {
      arc(117, 57, 49 + 27 * a, 1.2, 5.1)
      g.fillRect(108 + 95 * a, 10, 19, 4)
      g.fillRect(108 + 95 * a, 98, 19, 4)
    }
  }
  if (weapon === 1)
    for (let i = rank ? -3 : 0; i <= (rank ? 3 : 0); i++)
      for (let q = 0; q < 3; q++) g.fillRect(120 + ((a + q * 0.19) % 1) * 156, 55 + i * 32 * a, 10, 4)
  if (weapon === 2) {
    arc(182, 57, 12 + a * 36, 0, T.TAU)
    if (rank)
      for (let i = 0; i < 6; i++)
        arc(182 + Math.cos(i * 1.047) * 54, 57 + Math.sin(i * 1.047) * 42, 14, 0, T.TAU)
  }
  g.fillStyle = '#fff3ca'
  g.font = 'bold 12px sans-serif'
  g.fillText(rank ? ['뒤물결 Ⅲ', '별소나기 Ⅱ', '낙성 Ⅱ'][weapon] : '기본 공격', 9, 18)
  g.restore()
  g.drawImage(keeperImage, 85, 28, 56, 68)
}
const keeperImage = document.createElement('canvas')
keeperImage.width = 28
keeperImage.height = 34
function store(q = 1) {
  amount = q
  let left = (who?.gold || 0) - 6 * q
  show(
    'store',
    `<div class="row"><strong>보유 재화</strong>${money()}</div>
<div class="card center"><div style="font-size:3.5em">${I('ticket')}</div><h2>레벨업권</h2>
<p>한 장에 6골드 · 최대 8장</p><p>시작 레벨이 1 오르고 전장이 15초 앞서갑니다.<br>출격 전 보유한 표를 모두 사용할 수 있어요.</p></div>
<div class="row">${btn('minus', '−', 'square')}<h2>${q}장</h2>${btn('plus', '＋', 'square')}</div>
${card(
  row('총액', q * 6 + ' 골드') +
    row('구매 후 잔액', left < 0 ? '부족 ' + -left + ' 골드' : left + ' 골드') +
    row('구매 후 보유', (who?.tickets || 0) + q + ' / 8장')
)}
<p class="danger center">${
      !connected
        ? '서버 연결이 필요합니다.'
        : who.tickets + q > 8
        ? '보유 한도를 초과합니다.'
        : left < 0
        ? '골드가 부족합니다.'
        : ''
    }</p>
${btn('buy', I('coin') + ' ' + q * 6 + ' 골드로 구매', 'primary')}`,
    '부두 상점'
  )
}
function guideSettings() {
  let knobs = ['music', 'sound', 'vibe']
    .map(
      (v, i) =>
        `<label class="row">${
          ['배경음', '효과음', '진동'][i]
        } <input aria-label="${v}" type="range" min="0" max="100" value="${prefs[v]}" data-option="${v}"><b>${prefs[v]}</b></label>`
    )
    .join('')
  show(
    'settings',
    card(
      knobs +
        row('화면 흔들림', btn('shake', prefs.shake ? '켜짐' : '꺼짐')) +
        row('공격 효과 줄이기', btn('low', prefs.low ? '켜짐' : '꺼짐'))
    ) +
      btn('guide', '항해 안내 다시 보기') +
      btn('account', '계정 및 개인정보') +
      btn('service', '서버 연결') +
      '<p>기기에 설정이 자동 저장됩니다.</p>',
    '설정'
  )
}
function account() {
  show(
    'account',
    `${card(
      '<h2>' +
        (who?.name || '연결 끊김') +
        '</h2>' +
        money() +
        '<p>' +
        (who?.linked
          ? '다른 기기와 연결한 기록이 있습니다.'
          : '기기를 연결하기 전에 앱이나 저장 공간을 지우면 기록을 잃을 수 있습니다.') +
        '</p>'
    )}
${btn('code', '이 계정의 연결 번호 발급')}
${btn('linkForm', '다른 기기의 기록 불러오기')}
<details><summary>개인정보 안내</summary><p>서버에 임의 기기 식별값의 해시, 표시 이름, 잔액, 결과, 진행 중인 이동과 선택 기록, 문의 내용을 저장합니다. 정산과 복구, 랭킹, 문의 대응에 사용합니다. 세계 순위에는 표시 이름과 기록, 무기, 사용한 표 수가 보입니다. 삭제 시 모든 연결 기기에 반영됩니다.</p></details>
<textarea id="question" maxlength="500" placeholder="운영자에게 보낼 내용을 입력하세요."></textarea>
${btn('support', '문의 접수')}
${btn('eraseForm', '전적 삭제', 'danger')}${btn('deleteForm', '계정 삭제', 'danger')}`,
    '계정 관리'
  )
}
function confirmView(title, copy, action, back = 'home', field = '') {
  show(
    'confirm',
    `<h2>${title}</h2><div class="card"><p>${copy}</p>${field}</div>${btn(
      action,
      '확인',
      'primary'
    )}${btn(back, '취소')}`,
    '확인',
    back,
    'panel grow'
  )
}
function build(s) {
  let stats = T.stats(s)
  return `<div class="card"><h3>${I(glyph[s.weapon])} ${T.weapons[s.weapon]}　·　${s.level}레벨</h3>
<div class="tabline">${
    s.lv
      .map((v, i) =>
        v ? '<span>' + T.lines[10 * s.weapon + i][0] + ' <b>' + v + '단계</b></span>' : ''
      )
      .join('') || '기본 공격'
  }</div>
${s.lv
  .map((v, i) => (v ? '<p>' + T.lines[s.weapon * 10 + i].slice(1, v + 1).join(' · ') + '</p>' : ''))
  .join('')}
${stats
  .map((n, i) => row(T.lines[30 + i][1] + ' · ' + s.pass[i] + '단계', n + (i < 2 ? '%' : '')))
  .join('')}</div>`
}
function summary(v) {
  return `<div class="card">${row('생존 시간', sec(v.score))}${row('점수', v.score + '점')}${row(
    '레벨업권',
    v.tickets + '장'
  )}${row('처치', v.kills + '마리')}${row('보스', v.bosses.length + '마리')}${v.bosses
    .map((b) => '<small>' + T.names[b.k] + ' · ' + sec(b.t / 30) + '</small>')
    .join('')}${row('획득 골드', I('coin') + v.earned)}</div>${build(v)}`
}
async function historyPage() {
  let h = await api('history')
  function entry(v) {
    return `<details><summary>${new Date(v.date).toLocaleDateString('ko-KR')}　${
      T.weapons[v.weapon]
    }　<b>${sec(v.score)}</b></summary>${summary(v)}</details>`
  }
  show(
    'history',
    '<h3>역대 최고</h3>' +
      (h.best.map(entry).join('') || '<p>아직 기록이 없습니다.</p>') +
      '<h3>최근 20판</h3>' +
      h.recent.map(entry).join(''),
    '내 기록'
  )
}
async function board() {
  show('board', '<div id="ranking">순위 불러오는 중…</div>', '세계 순위')
  await refresh()
}
let fetching = false
async function refresh() {
  if (fetching || screenName !== 'board') return
  fetching = true
  try {
    let { rank, rows } = await api('board', {}, 3500)
    let line = (v) =>
      `<div class="rank ${v.me ? 'me' : ''}"><b>${v.rank}</b>${v.name}<span>${T.weapons[v.weapon]} · ${
        v.tickets
      }</span><strong>${v.score}점</strong></div>`
    if (screenName === 'board')
      $('#ranking').innerHTML = `<h3>${
        rank
          ? '내 순위 ' + rank + '위' + (rank > 100 ? ' · 100위 밖' : '')
          : '첫 기록을 기다리고 있어요'
      }</h3>
${rows
  .filter((y) => rank && Math.abs(y.rank - rank) <= 2)
  .map(line)
  .join('')}
<br><h3>세계 100위</h3><small>무기 옆 숫자는 사용한 레벨업권 수입니다.</small>${
        rows
          .filter((v) => v.rank <= 100)
          .map(line)
          .join('') || '<p>등록된 기록이 없습니다.</p>'
      }`
  } catch {
    if (screenName === 'board') $('#ranking').innerHTML = '<p>연결 끊김 · 다시 연결 중</p>'
  } finally {
    fetching = false
  }
}

function stop() {
  stick = null
  input = 0
}
function bestSnap(r) {
  let local = get('checkpoint')
  return local?.id === r.id &&
    r.mine &&
    local.t >= r.snap.t &&
    local.log.length >= r.snap.log.length &&
    r.snap.log.every(([t, v], i) => local.log[i][0] === t && local.log[i][1] === v)
    ? local
    : r.snap
}
function pack() {
  return { id: run.id, t: game.t, log: game.log }
}
let saving = false
function save(remote = true) {
  if (!game || !run || game.dead || get('pending')) return
  try {
    put('checkpoint', pack())
  } catch {
    toast('저장 공간이 부족합니다. 서버 저장을 시도합니다.')
    remote = true
  }
  if (remote && connected && !saving) {
    saving = true
    api('save', pack())
      .catch((e) => {
        if (e.rejected && game && screenName === 'fight') {
          connected = false
          pause()
          toast(e.message)
        }
      })
      .finally(() => (saving = false))
  }
}
function replay(r) {
  run = r
  let snapshot = bestSnap(r)
  game = T.create(run)
  current = 0
  function advance(t) {
    while (game.t < t) {
      if (game.cards.length || game.dead) throw Error('저장 기록 오류')
      T.tick(game, current)
    }
  }
  for (let [time, v] of snapshot.log) {
    advance(time)
    if (v >= 129) T.choose(game, v - 129)
    else {
      current = v
      game.log.push([time, v])
    }
  }
  advance(snapshot.t)
  weapon = game.weapon
  if (game.dead) return finish(game.dead)
  if (game.cards.length) growth()
  else countdown()
}
function countdown() {
  readyAt = performance.now() + 2500
  show('ready', '<div class="lg center" id="count">3</div>', '', '', 'panel grow')
}
function fight() {
  stop()
  show('fight', '', '', '', '')
  last = performance.now()
  buffer = 0
  drawHud()
  combatMix()
}
let hudCache = ''
function drawHud() {
  let s = game,
    t = s.t,
    p = s.p,
    b = s.en.find((e) => e.boss)
  let max = T.stats(s)[2]
  let meter = (width, color) =>
    '<div class="meter"><i style="width:' +
    Math.min(100, width * 100) +
    '%;background:' +
    color +
    '"></i></div>'
  let note =
    s.until > t
      ? s.notice
      : t < 165
      ? '누르고 끌어 이동 · 놓으면 정지'
      : t < 340
      ? '빛 조각을 모아 성장하세요'
      : ''
  let stamp = [
    s.level,
    p.hp,
    s.xp,
    Math.floor(t / 30),
    Math.ceil(s.next - s.clock),
    b?.hp,
    b?.entry,
    b?.open,
    note,
    s.approach,
  ].join('/')
  if (stamp === hudCache && hud.firstChild) return
  hudCache = stamp
  if (!hud.firstChild)
    hud.innerHTML = '<div id="readouts"></div>' + square('pause', 'pause', '일시정지')
  $('#readouts').innerHTML = `<div class="row"><div class="hudbar">
<div class="row"><strong>${I('heart')} ${p.hp} / ${max}</strong><span class="time">${sec(
    t / 30
  )}</span><b>${Math.floor(t / 30)}점</b></div>
${meter(p.hp / max, '#ff606c')}
<div class="row"><em>${s.level}레벨</em><span style="flex:1">${meter(
    s.xp / s.need,
    'var(--mint)'
  )}</span>${s.xp}/${s.need}</div></div></div>
<div class="row"><span class="pill">${I(glyph[weapon])} ${T.weapons[weapon]}</span><span class="pill ${
    s.next - s.clock <= 10 ? 'danger' : ''
  }">다음 보스 ${sec(Math.ceil(s.next - s.clock))}</span></div>
${
  b
    ? '<div class="boss">' +
      T.names[b.k] +
      (b.entry
        ? ' 등장'
        : b.open
        ? ' · 빈틈!'
        : b.k === 26 && s.en.some((e) => e.guard)
        ? ' · 연결됨'
        : '') +
      meter(b.hp / b.max, '#ff6366') +
      '</div>'
    : ''
}
${s.approach != null ? '<div class="boss">보스 출현 임박 · 노란 화살표를 확인하세요</div>' : ''}
${note ? '<div class="pill foot">' + note + '</div>' : ''}`
}
function passive(s, n, v) {
  let pass = [...s.pass]
  pass[n] = v
  return T.stats({ pass })[n] + ['%', '%', '', '', ''][n]
}
function growth() {
  save()
  tone('up')
  buzz(32)
  let s = game,
    slots = s.lv.filter(Boolean).length
  let cards = s.cards
    .map((id, m) => {
      let skill = id < 10,
        rank = skill ? s.lv[id] : s.pass[id - 10],
        arr = T.lines[skill ? s.weapon * 10 + id : id + 20]
      let from = skill ? (rank ? arr[rank] : '') : passive(s, id - 10, rank)
      let to = skill ? arr[rank + 1] : passive(s, id - 10, rank + 1)
      return btn(
        'pick' + m,
        `<span class="badge">${Art.seal(skill ? 10 * s.weapon + id : id + 20)}</span><span><b>${
          arr[0]
        }<em>${
          skill ? (rank ? '진화 ' + rank + ' → ' + (rank + 1) + '단계' : '신규 획득') : '지속 효과'
        }</em></b>
<small>${skill ? '' : arr[1] + '　'}${
          from ? from + ' → ' : ''
        }<strong class="mint">${to}</strong></small></span>`,
        'choice'
      )
    })
    .join('')
  show(
    'growth',
    `<h3 class="center">${s.t ? '레벨 상승' : '출격 전 성장'}　·　남은 선택 ${
      s.pending
    }회</h3><h1 class="center">빛을 골라 주세요</h1>
<p class="center">${T.weapons[s.weapon]}　·　기술 ${slots} / 8</p>${cards}
${
  slots === 7
    ? '<p class="gold">마지막 칸입니다. 새 기술을 선택하면 남은 두 계열은 이번 항해에 등장하지 않습니다.</p>'
    : ''
}
${!s.t ? btn('before', '출격 보류') : ''}`,
    '',
    '',
    'panel grow'
  )
}
function pause() {
  if (!game || !['fight', 'ready', 'pause', 'confirm'].includes(screenName)) return
  save()
  ac?.suspend()
  show(
    'pause',
    '<div class="row"><h2>' +
      sec(game.t / 30) +
      '</h2><b>전장 ' +
      sec(game.clock) +
      '</b></div>' +
      btn('resume', '전투 계속', 'primary') +
      btn('quit', '항해 포기', 'danger') +
      build(game) +
      btn('later', '저장하고 홈으로'),
    '일시정지',
    'resume'
  )
}
function finish(reason) {
  stop()
  let p = put('pending', { ...pack(), reason })
  put('checkpoint', null)
  tone('hit')
  buzz(120)
  result(
    {
      reason,
      weapon: game.weapon,
      tickets: game.tickets,
      score: Math.floor(p.t / 30),
      earned: Math.floor(p.t / 300),
      level: game.level,
      kills: game.kills,
      bosses: game.bosses,
      lv: game.lv,
      pass: game.pass,
      previous: who?.best,
    },
    'pending'
  )
  sendPending()
}
let submitting = false
async function sendPending() {
  let p = get('pending')
  if (!p || submitting || p.invalid) return
  submitting = true
  try {
    let r = await api('settle', p, 67000)
    if (get('pending')?.id !== p.id) return
    put('pending', null)
    setProfile(r)
    if (screenName === 'result') result(r.result, 'ok')
    else if (screenName === 'home') {
      home()
      toast('정산 완료 · ' + r.result.earned + ' 골드 획득')
    }
  } catch (e) {
    if (e.rejected) {
      if (e.message.includes('검증 실패')) {
        put('pending', { ...p, invalid: true })
        if (screenName === 'result')
          result({ ...game, reason: p.reason, score: Math.floor(p.t / 30), earned: 0 }, 'bad')
      } else {
        put('pending', null)
        toast(e.message)
        await connect()
      }
    }
  } finally {
    submitting = false
  }
}
function result(v, status) {
  let pending = status === 'pending',
    bad = status === 'bad'
  let line = bad
    ? '기록 불인정 · 점수와 골드가 반영되지 않았습니다.'
    : pending
    ? '정산 대기 · 연결 후 자동 반영됩니다.'
    : v.previous === null || v.score > v.previous
    ? '최고 기록 갱신　' + sec(v.previous || 0) + ' → ' + sec(v.score)
    : '최고 기록 유지　' + sec(v.previous)
  let extra = bad
    ? btn('reject', '미인정 기록 닫기')
    : pending
    ? btn('send', '다시 전송')
    : btn('retry', '같은 무기로 재도전', 'primary') +
      '<div class="tabs">' +
      btn('store', '상점') +
      btn('board', '세계 순위') +
      '</div>'
  show(
    'result',
    `<h2 class="center">${
      v.reason === '포기' ? '항해 포기' : '마지막 피해 · ' + v.reason
    }</h2><div class="center lg">${sec(v.score)}</div>
<p class="center ${bad ? 'danger' : 'mint'}">${line}</p>${extra}${summary(v)}${btn('home', '항구로')}`,
    '항해 결과'
  )
}
async function launch() {
  if (needsHost()) return handle('service')
  if (get('pending')) {
    let p = get('pending')
    if (run && game && run.id === p.id)
      return result(
        { ...game, reason: p.reason, score: Math.floor(game.t / 30), earned: Math.floor(game.t / 300) },
        p.invalid ? 'bad' : 'pending'
      )
    show(
      'wait',
      '<h2>항해 ' +
        sec(p.t / 30) +
        '</h2>' +
        (p.invalid
          ? '<p>기록 불인정</p>' + btn('reject', '기록 닫기')
          : '<p>정산 대기 중입니다. 연결되면 자동으로 반영됩니다.</p>' + btn('send', '다시 전송')),
      '정산'
    )
    return
  }
  try {
    setProfile(await api('enter'))
  } catch (e) {
    if (!who?.run?.mine || e.rejected) throw e
  }
  let r = who.run
  if (r) {
    let q = bestSnap(r)
    return show(
      'existing',
      `<h2>${T.weapons[r.weapon]}　${sec(q.t / 30)}</h2><p>${
        r.mine
          ? '마지막 저장 지점에서 이어갑니다.'
          : '다른 기기의 마지막 서버 저장을 이어받습니다. 기존 기기의 미전송 진행 상황은 반영되지 않습니다.'
      }</p>
${btn(r.mine ? 'continue' : 'take', '이어가기', 'primary')}
${r.mine ? btn(q.t ? 'quit' : 'cancelForm', q.t ? '항해 포기' : '출격 취소') : ''}`,
      '진행 중인 항해'
    )
  }
  if (!get('tutorial')) {
    put('tutorial', true)
    guide()
  } else select()
}
async function handle(id) {
  if (id === 'home') {
    if (screenName === 'guide') put('tutorial', true)
    home()
    connect()
  } else if (id === 'launch') return launch()
  else if (id === 'guide') guide()
  else if (id === 'settings') guideSettings()
  else if (id === 'shake' || id === 'low') {
    prefs[id] = !prefs[id]
    put('prefs', prefs)
    guideSettings()
  } else if (id === 'store') {
    setProfile(await api('profile'))
    store()
  } else if (id === 'minus' || id === 'plus')
    store(Math.max(1, Math.min(8, amount + (id === 'plus' ? 1 : -1))))
  else if (id === 'buy') {
    if (who.tickets + amount > 8) throw Error('레벨업권은 8장까지 보유할 수 있습니다.')
    if (who.gold < amount * 6) throw Error('골드가 부족합니다.')
    let memo = get('order') || put('order', { key: key(), count: amount })
    try {
      setProfile(await api('buy', memo))
      tone('buy')
      toast('구매 완료 · 레벨업권 ' + memo.count + '장')
      put('order', null)
      store()
    } catch (e) {
      if (e.rejected) put('order', null)
      throw e
    }
  } else if (id.startsWith('weapon')) select(+id.slice(-1))
  else if (id === 'normal') select()
  else if (id === 'all') {
    if (!who?.tickets) throw Error('보유한 레벨업권이 없습니다.')
    select(weapon, true)
  } else if (id.startsWith('start')) {
    put('tutorial', true)
    let r = await api('start', { weapon, tickets: +id.slice(5) })
    setProfile(r)
    run = who.run
    game = T.create(run)
    current = 0
    save(false)
    if (game.cards.length) growth()
    else if (document.hidden) {
      fight()
      pause()
    } else fight()
  } else if (id === 'continue' || id === 'take') {
    if (id === 'take') {
      setProfile(await api('take', { id: who.run.id }))
      put('checkpoint', null)
    }
    replay(who.run)
  } else if (id === 'pause') pause()
  else if (id === 'resume') countdown()
  else if (id === 'later' || id === 'before') {
    save()
    home()
  } else if (id === 'cancelForm')
    confirmView(
      '출격을 취소할까요?',
      '전투에 들어가기 전이라 기록이 남지 않습니다. 사용한 레벨업권을 돌려드립니다.',
      'cancel',
      'launch'
    )
  else if (id === 'cancel') {
    setProfile(await api('cancel', { id: who.run.id }))
    put('checkpoint', null)
    home()
  } else if (id === 'quit')
    confirmView(
      '여기서 항해를 마칠까요?',
      '지금까지의 생존 기록과 골드를 한 번 정산합니다. 사용한 표는 돌려받을 수 없습니다.',
      'abandon',
      game ? 'pause' : 'launch'
    )
  else if (id === 'abandon') {
    if (!game) replay(who.run)
    if (!game.dead && !get('pending')) finish('포기')
  } else if (id.startsWith('pick')) {
    T.choose(game, +id.slice(-1))
    tone('up')
    if (game.cards.length) growth()
    else if (game.t === 0) {
      save()
      fight()
    } else if (document.hidden) {
      fight()
      pauseFromBackground()
    } else fight()
  } else if (id === 'retry') {
    weapon = game.weapon
    game = null
    hud.innerHTML = ''
    await handle('start0')
  } else if (id === 'send') {
    await sendPending()
    if (!get('pending') && screenName === 'wait') home()
  } else if (id === 'reject') {
    let p = get('pending')
    setProfile(await api('reject', { id: p.id }))
    put('pending', null)
    home()
  } else if (id === 'history') await historyPage()
  else if (id === 'board') await board()
  else if (id === 'account') {
    setProfile(await api('profile'))
    account()
  } else if (id === 'code') {
    let { pin } = await api('code')
    confirmView(
      '기기 연결 번호',
      '다른 기기의 계정 메뉴에서 5분 안에 한 번 입력하세요. 이 번호로 계정에 접근할 수 있습니다.',
      'account',
      'account',
      '<h3 style="user-select:text">' + pin + '</h3>'
    )
  } else if (id === 'linkForm')
    confirmView(
      '다른 계정 불러오기',
      '현재 기록과 잔액은 합쳐지지 않습니다. 연결 전에 이 기기의 다른 연결 수단이 없으면 현재 기록에 접근할 수 없게 됩니다.',
      'link',
      'account',
      '<input id="pin" autocomplete="off" placeholder="연결 번호 16자리">'
    )
  else if (id === 'link') {
    if (get('pending')) throw Error('정산을 먼저 완료해 주세요.')
    setProfile(await api('link', { pin: $('#pin').value.trim().toLowerCase() }))
    put('checkpoint', null)
    put('order', null)
    home()
    toast(who.name + ' 연결 완료')
  } else if (id === 'support') {
    let out = await api('support', { message: $('#question').value })
    $('#question').value = ''
    toast('문의 접수 번호 ' + out.case)
  } else if (id === 'eraseForm' || id === 'deleteForm')
    confirmView(
      id === 'eraseForm' ? '모든 전적을 삭제할까요?' : '계정을 삭제할까요?',
      (id === 'eraseForm'
        ? '전체 전적과 세계 순위가 영구 삭제됩니다. 골드와 표는 유지됩니다.'
        : '연결된 모든 기기의 진행 중인 항해, 잔액, 전적, 순위와 문의가 영구 삭제됩니다.') +
        ' 계속하려면 다음 이름을 입력하세요.<br><b>' +
        who.name +
        '</b>',
      id === 'eraseForm' ? 'erase' : 'delete',
      'account',
      '<input id="confirm" placeholder="표시 이름">'
    )
  else if (id === 'erase' || id === 'delete') {
    if (get('pending')) throw Error('정산을 먼저 완료해 주세요.')
    let r = await api(id, { confirm: $('#confirm').value })
    if (r.deleted) reset()
    else {
      setProfile(r)
      account()
      toast('전적 삭제 완료')
    }
  } else if (id === 'reset') reset()
  else if (id === 'service')
    confirmView(
      '항구 주소',
      '개인 테스트 서버 주소입니다. 주소를 변경하면 이 기기의 현재 계정과 저장 기록에 접근할 수 없습니다. 다른 기기에 연결해 둔 뒤 변경하세요.',
      'switch',
      'settings',
      '<input id="url" placeholder="192.168.0.5:8787 또는 https:// 주소">'
    )
  else if (id === 'switch') {
    if (who?.run || get('pending')) throw Error('항해와 정산을 먼저 마쳐 주세요.')
    let address = $('#url').value.trim()
    let endpoint = new URL(/^\d+(\.\d+){3}(:\d+)?$/.test(address) ? 'http://' + address : address)
    let local =
      endpoint.hostname === 'localhost' ||
      /^(127\.0\.0\.1|(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3})$/.test(
        endpoint.hostname
      )
    if (endpoint.protocol !== 'https:' && !(local && endpoint.protocol === 'http:'))
      throw Error('서버 주소를 확인해 주세요.')
    put('server', endpoint.origin)
    reset()
  }
}
window.beaconResume = () => {
  if (!document.hidden) {muted=false;combatMix()}
}
window.beaconBack = () => {
  if (screenName === 'fight' || screenName === 'ready') pause()
  else if (!['home', 'growth', 'pause', 'fight'].includes(screenName))
    page.querySelector('header button')?.click()
}
function reset() {
  for (let k of ['profile', 'device', 'pending', 'checkpoint', 'order', 'tutorial'])
    localStorage.removeItem(k)
  location.reload()
}
let pressed
document.addEventListener(
  'pointerdown',
  (e) => {
    pressed = e.target.closest('button')
  },
  true
)
document.addEventListener('click', (e) => {
  let button = e.target.closest('button')
  if (!button || busy || button.disabled || !button.isConnected || (e.detail && button !== pressed))
    return
  tone('tap')
  task(() => handle(button.dataset.do))
})
page.oninput = (e) => {
  let n = e.target.dataset.option
  if (!n) return
  prefs[n] = +e.target.value
  e.target.nextElementSibling.textContent = prefs[n]
  put('prefs', prefs)
  if (n === 'music') background?.setVolume(prefs.music)
  if (n === 'sound') tone('tap')
  if (n === 'vibe') buzz(34)
}
field.onpointerdown = (e) => {
  if (screenName !== 'fight' || stick || busy) return
  let rect = field.getBoundingClientRect()
  let x = (e.clientX - rect.left) / Art.unit,
    y = (e.clientY - rect.top) / Art.unit
  stick = { id: e.pointerId, x, y, mx: x, my: y }
  field.setPointerCapture(e.pointerId)
}
field.onpointermove = (e) => {
  if (!stick || stick.id !== e.pointerId) return
  let r = field.getBoundingClientRect(),
    o = { x: (e.clientX - r.left) / Art.unit, y: (e.clientY - r.top) / Art.unit }
  let radius = T.len(stick, o),
    a = T.dir(stick, o)
  input = radius < 5 ? 0 : 1 + (Math.round(((a + T.TAU) * 128) / T.TAU) % 128)
  let m = T.at(stick, a, Math.min(36, radius))
  stick.mx = m.x
  stick.my = m.y
}
field.onlostpointercapture =
  field.onpointercancel =
  field.onpointerup =
    (e) => {
      if (stick?.id === e.pointerId) stop()
    }
function pauseFromBackground() {
  stop()
  muted = true
  background?.silence()
  ac?.suspend()
  if (screenName === 'fight' || screenName === 'ready') pause()
  else if (game && !game.dead && screenName === 'growth') save()
}
window.onpagehide = pauseFromBackground
document.onvisibilitychange = () => {
  if (document.hidden) pauseFromBackground()
  else {
    muted = false
    if (screenName === 'home') connect()
  }
}
window.onblur = pauseFromBackground
window.onfocus = window.onpageshow = window.beaconResume
window.beaconPause = pauseFromBackground
function advance() {
  let s = game
  if (input !== current) {
    s.log.push([s.t, input])
    current = input
  }
  let count = s.bul.length,
    hp = s.p.hp,
    xp = s.xp,
    warning = s.approach
  for (let obj of [s.p, ...s.en, ...s.bul, ...s.loot]) {
    obj.prevX = obj.x
    obj.prevY = obj.y
  }
  T.tick(s, current)
  if (s.p.hp < hp) {
    tone('hit')
    buzz(70)
  } else if (
    s.approach !== warning ||
    s.en.some((e) => e.warn === e.full && e.warn > 0 && T.len(s.p, e) < 165)
  )
    tone('alert')
  else if (s.xp > xp && s.t % 3 === 0) tone('pick')
  else if (s.bul.length > count || s.fx.some((z) => z.life === z.max - 1 && z.type === 'arc'))
    tone('fire')
  combatMix()
  if (s.dead) finish(s.dead)
  else if (s.cards.length) growth()
  else if (s.t % 90 === 0) save(s.t % 180 === 0)
}
function frame(now) {
  if (!document.hidden) {
    if (screenName === 'fight') {
      if (now - last > 1300) {
        pause()
        last = now
        requestAnimationFrame(frame)
        return
      }
      buffer += Math.min(160, now - last)
      while (buffer >= 1000 / 30 && screenName === 'fight') {
        advance()
        buffer -= 1000 / 30
      }
      if (game && screenName === 'fight') drawHud()
    } else if (screenName === 'ready') {
      let n = Math.ceil((readyAt - now) / 840)
      if (n < 1) {
        fight()
        if(!muted) ac?.resume().catch(()=>{})
      } else $('#count').textContent = n
    }
    if (game) Art.draw(game, stick, prefs, true, screenName === 'fight' ? buffer * 0.03 : 1)
    else {
      Art.draw(null, null, prefs, false)
      if (screenName === 'home') Art.title(Math.min(Art.H * 0.156, 120))
      if (screenName === 'select') preview(now)
    }
  }
  last = now
  requestAnimationFrame(frame)
}
url = get('server', url)
Art.portrait(keeperImage)
home()
connect()
setInterval(refresh, 2350)
setInterval(() => {
  if (!document.hidden && !busy && (get('pending') || !connected) && screenName !== 'fight') connect()
}, 4500)
requestAnimationFrame(frame)
