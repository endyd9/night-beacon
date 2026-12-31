const Art = (() => {
  const canvas = document.querySelector('canvas'),
    ctx = canvas.getContext('2d')
  let W, H, unit
  function size() {
    let box = canvas.getBoundingClientRect()
    unit = box.width / 390
    W = 390
    H = box.height / unit
    canvas.width = Math.round(W * 2)
    canvas.height = Math.round(H * 2)
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.imageSmoothingEnabled = false
  }
  size()
  window.addEventListener('resize', size)
  const ink = '#061027',
    ice = '#68fff1',
    gold = '#ffcb58',
    red = '#ff5770',
    white = '#fff5d1'
  let C = ctx
  function box(x, y, w, h, col) {
    C.fillStyle = col
    C.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
  }
  function dot(x, y, r, col) {
    for (let j = -r; j <= r; j++) {
      let w = Math.round(Math.sqrt(r * r - j * j))
      box(x - w, y + j, w * 2 + 1, 1, col)
    }
  }
  function line(x, y, X, Y, c, w = 1) {
    C.strokeStyle = c
    C.lineWidth = w
    C.beginPath()
    C.moveTo(x, y)
    C.lineTo(X, Y)
    C.stroke()
  }
  function ring(o, r, color, width = 2, a = 0, b = Tide.TAU) {
    C.beginPath()
    C.strokeStyle = color
    C.lineWidth = width
    C.arc(o.x, o.y, Math.max(r, 0.1), a, b)
    C.stroke()
  }
  function star(x, y, r, col) {
    box(x, y - r, 1, 2 * r + 1, col)
    box(x - r, y, 2 * r + 1, 1, col)
    if (r >= 3) box(x - 1, y - 1, 3, 3, col)
  }
  function seed(n) {
    return ((Math.imul(n ^ 12345, 1140671485) + 12820163) >>> 0) / 4294967296
  }
  const hero = [
    '......kkk.....',
    '.....kyyyk....',
    '...kkkwwwkk...',
    '..kwwwwwwwwk..',
    '..kwtttttttwk.',
    '.kwttbbbbbbtk.',
    '.kwtbkkkkkkbk.',
    '.kwbkkykkykkk.',
    '..kbkkwkkwkk..',
    '..krrrrrrrok..',
    '.kttwrrrttwk..',
    '.ktwtttbbtwkk.',
    'kwtbbbyybbkoyk',
    'kkbbbtwbtbkwwk',
    '..kkkkkkkkkyyk',
    '...kbbk.kbbkk.',
    '...kkk..kkk...',
  ]
  const palette = {
    k: ink,
    y: gold,
    w: '#fff9d8',
    t: '#64e5d6',
    b: '#29618b',
    r: '#f14c43',
    o: '#ff9438',
  }
  function keeper(x, y, z, t, moving = false) {
    C.save()
    C.translate(Math.round(x), Math.round(y))
    C.scale(z, z)
    for (let i = 0; i < 11; i++) {
      let v = Math.round(Math.sin(i * 0.5 + t * 0.11) * 1.25)
      box(-5 - i, v - 1, 1, 4, ink)
      box(-5 - i, v, 1, i < 8 ? 2 : 1, i < 6 ? '#ff7442' : '#f04251')
    }
    hero.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (palette[v])
          box(
            i - 7,
            j - 10 + (moving && j >= 15 && Math.sin(t * 0.62) * (i - 6) > 0 ? -1 : 0),
            1,
            1,
            palette[v]
          )
      })
    )
    C.restore()
  }
  const icons = {
    coin: [
      '..yyyy..',
      '.ywwwyo.',
      'ywoyyoyo',
      'ywoywoyo',
      'yyoywoyo',
      'yyoyyoyo',
      '.oyyyoo.',
      '..oooo..',
    ],
    ticket: [
      '......tttt',
      '.....twwwt',
      '....twtwwb',
      '...twttwb.',
      '..twwtwb..',
      '.twtwwb...',
      'ttwwtb....',
      'twwtb.....',
      'tttb......',
    ],
    cup: [
      '.yyyyyyyy.',
      'yywwwyyyyy',
      'y.yyoyyy.y',
      'yyyyoyyyyy',
      '..yyyyyy..',
      '...oyyo...',
      '....yy....',
      '...oyyo...',
      '..yyyyyy..',
    ],
    shop: [
      '...rrr....',
      '..wryrw...',
      '.wwryrww..',
      'wrwryrwrw.',
      'bbbbbbbbb.',
      '.ytwwwty..',
      '.ytwkwty..',
      '.yyyyyyy..',
    ],
    log: [
      '.yyyyyyyb.',
      '.ywwwwwwb.',
      '.ywbbbtwb.',
      '.ywwwwwwb.',
      '.ywbbbbwb.',
      '.ywwwwwwb.',
      '.ywwbbwwb.',
      '.yyyyyyyb.',
    ],
    gear: [
      '...wwww...',
      '.wwttttww.',
      '.wtwwwwtw.',
      'wtwb..bwtw',
      'wtw....wtw',
      'wtwb..bwtw',
      '.wtwwwwtw.',
      '.wwttttww.',
      '...wwww...',
    ],
    person: [
      '...tttt...',
      '..twwwwt..',
      '..twwwwt..',
      '...tttt...',
      '..........',
      '..tttttt..',
      '.twwwwwwt.',
      '.twwwwwwt.',
    ],
    sword: [
      '.........tw',
      '........tww',
      '.......twwt',
      '......twwt.',
      '.....twwt..',
      '..y.twwt...',
      '..oywwt....',
      '...byy.....',
      '..br.oy....',
      '.br...y....',
      'yo.........',
    ],
    gun: [
      '...y.......',
      '..bwb..ttyy',
      '..wwwtttwww',
      'bwwwwwwwwbb',
      'bbttbbbbb..',
      '..obb.wb...',
      '..yo.bb....',
      '.yyo.......',
      '.oo........',
    ],
    lamp: [
      '....yy....',
      '...y..y...',
      '..yyyyyy..',
      '.otttttto.',
      '..ywwwwo..',
      '..ywwywo..',
      '..ywyywo..',
      '..ywwwwo..',
      '.otttttto.',
      '..oooooo..',
    ],
    heart: ['.rr..rr.', 'rwwrrrrr', 'rwrrrrrr', 'rrrrrrrr', '.rrrrrr.', '..rrrr..', '...rr...'],
    play: [
      'k......',
      'kk.....',
      'kkkk...',
      'kkkkkk.',
      'kkkkkkk',
      'kkkkkk.',
      'kkkk...',
      'kk.....',
      'k......',
    ],
    pause: ['ww.ww', 'ww.ww', 'ww.ww', 'ww.ww', 'ww.ww', 'ww.ww', 'ww.ww'],
    back: ['...tt', '..tt.', '.tt..', 'ttttt', '.tt..', '..tt.', '...tt'],
    help: ['.wwww.', 'ww..ww', '...ww.', '..ww..', '..ww..', '......', '..ww..'],
    crown: ['y...y...y', 'yy.yyy.yy', 'ywyyyyyyy', '.yyyyyyy.', '.ooooooo.', '.yyyyyyy.'],
  }
  // One mask per skill. The outline and highlights use the same palette as the HUD.
  const seals = [
    '7ec08080c07e0018',
    '3c42819d99423c00',
    '1818997e1899ff18',
    '0c1c381c3870e040',
    '003c4299a5817e18',
    '021c386c1c387040',
    '1c3e3e1a12244080',
    '18183c7e18db1818',
    'ff81819999422418',
    'c3663c18183c66c3',
    '1881422418181800',
    '818181ff18181818',
    '0609142041824488',
    '18427e99997e4218',
    '18003c7e5a7e2400',
    '8181bdff18181818',
    '995a3cff3c5a9900',
    '040e3e7c38502442',
    '0018187e7e187eff',
    '103878fe78381000',
    '1028584c8c863c18',
    '3c42819da581423c',
    '0f1e3c187e183060',
    '185a3cff3c5a1800',
    '3c7e429942423c18',
    '245a3c187e181800',
    '183c24427e81ff00',
    '7e4224181824427e',
    '0103071e3c7cfc78',
    'c060381c0e060301',
    '1008187c18181800',
    '7e42425a5a243c18',
    '6699bd8181422418',
    '081c3e0c3e0c1800',
    '8142424242663c00',
  ]
  let cache = {}
  function seal(id) {
    if (cache[id]) return cache[id]
    let m = seals[id],
      c = document.createElement('canvas')
    c.width = c.height = 12
    let old = C
    C = c.getContext('2d')
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        if (parseInt(m.slice(2 * y, 2 * y + 2), 16) & (128 >> x))
          box(
            x + 2,
            y + 2,
            1,
            1,
            y < 2 ? white : id < 10 ? ice : id < 20 ? gold : id < 30 ? '#e4a5ff' : red
          )
      }
    C = old
    cache[id] = '<img class="icon" alt="" src="' + c.toDataURL() + '">'
    return cache[id]
  }
  function icon(key) {
    let out = document.createElement('canvas')
    out.width = out.height = 14
    let old = C
    C = out.getContext('2d')
    let rows = icons[key]
    rows.forEach((row, y) =>
      [...row].forEach((v, x) => {
        if (palette[v])
          box(
            x + Math.floor((14 - rows[0].length) / 2),
            y + Math.floor((14 - rows.length) / 2),
            1,
            1,
            palette[v]
          )
      })
    )
    C = old
    return out.toDataURL()
  }
  const sky = document.createElement('canvas')
  sky.width = 224
  sky.height = 448
  function harbor() {
    C = sky.getContext('2d')
    let grad = C.createLinearGradient(0, 0, 0, 258)
    ;['#050c26', '#122253', '#17457d', '#348a9e', '#ffc376'].forEach((v, n) =>
      grad.addColorStop(n / 4, v)
    )
    box(0, 0, 224, 448, grad)
    for (let i = 0; i < 165; i++)
      box(seed(i) * 224, seed(i * 37) * 214, 1, 1, i % 4 ? '#76a9ca' : white)
    for (let [x, y, r] of [
      [18, 56, 3],
      [53, 33, 2],
      [202, 105, 3],
      [106, 162, 2],
      [75, 136, 3],
      [128, 26, 1],
      [160, 63, 2],
      [34, 149, 1],
    ])
      star(x, y, r, white)
    for (let n = 0; n < 4; n++)
      for (let i = 0; i < 12; i++) {
        let x = [-10, 168, 25, 124][n] + i * 6,
          y = [118, 135, 177, 203][n],
          h = 3 + Math.floor(seed(i * n + 55) * 8)
        box(x, y - h, 20, h, '#315788')
        box(x, y - h, 13, 2, '#527799')
        box(x - 10, y + 3, 64, 1, '#4582a1')
      }
    for (let i = 34; i >= 27; i--) dot(158, 155, i, ['#ffce7344', '#ffe89950', '#ffda8330'][i % 3])
    dot(158, 155, 26, '#ffe492')
    dot(158, 154, 24, white)
    for (let n = 0; n < 18; n++)
      box(125 + seed(n + 29) * 53, 142 + seed(n + 49) * 35, 1 + (n % 6), 1, '#f9e8b2')
    for (let m = 0; m < 3; m++)
      for (let i = 0; i < 224; i++) {
        let h = Math.floor(
          14 + 13 * m + 10 * Math.sin(i * 0.042 + m * 22) + 7 * Math.sin(i * 0.12) + 3 * seed(i)
        )
        box(i, 213 - h, 1, h + 4, ['#377692', '#29527b', '#193657'][m])
      }
    for (let x of [21, 48, 86, 131, 205]) {
      let h = 12 + seed(x * 2) * 22
      box(x, 208 - h, 3, h, '#193657')
      box(x - 2, 210 - h, 7, 4, '#193657')
      box(x, 209 - h, 2, 2, gold)
    }
    let sea = C.createLinearGradient(0, 210, 0, 305)
    sea.addColorStop(0, '#27a5ad')
    sea.addColorStop(1, '#091333')
    box(0, 210, 224, 239, sea)
    for (let i = 0; i < 600; i++) {
      let y = Math.floor(210 + seed(i + 620) * 80),
        x = seed(2 * i) * 224
      box(
        x,
        y,
        (i % 15) + 1,
        1,
        Math.abs(x - 150) < seed(i) * 28
          ? ['#ffe083', '#ff975b', '#fff7c6'][i % 3]
          : ['#00ddd2', '#3c95b1', '#16335a', '#0b2652'][i % 4]
      )
    }
    for (let i = 0; i < 149; i++) {
      let h = Math.round(i * 0.2)
      box(i, 156 - h, 1, h + 7, '#fff8bd32')
    }
    for (let i = 0; i < 52; i++) {
      let x = 186 + i - 26,
        y = 196 + Math.floor(Math.abs(i - 27) * 0.58 + seed(i + 241) * 6)
      box(x, y, 1, 225 - y, '#0a193b')
      box(x, y, 1, 4, '#226078')
      if (i % 6 < 3) box(x, y + 4, 1, 7, '#184064')
    }
    for (let i = 0; i < 42; i++) {
      let w = 5 + Math.floor(i / 12)
      box(184 - w, 160 + i, 2 * w + 1, 1, '#621e3b')
      box(185 - w, 160 + i, w, 1, i % 17 < 9 ? '#ffe7ae' : '#fa613f')
      box(184, 160 + i, w - 2, 1, i % 17 < 9 ? '#c48a70' : '#a72845')
    }
    for (let y of [170, 187, 196]) box(181, y, 2, 4, ink)
    box(175, 160, 19, 3, ink)
    box(177, 151, 15, 10, ink)
    for (let x of [178, 183, 188]) box(x, 152, 3, 7, gold)
    box(174, 149, 21, 2, ink)
    box(184, 141, 1, 9, ink)
    for (let i = 0; i < 7; i++) box(183 - i, 143 + i, 3 + i * 2, 1, i < 2 ? gold : '#e85343')
    dot(183, 155, 9, '#ffae4380')
    dot(183, 155, 5, '#fff9b8')
    star(183, 155, 10, '#fffed3')
    for (let i = 0; i < 6; i++) {
      let x = 93 + i * 6,
        y = 176 + (i % 3) * 5
      line(x - 3, y, x, y + 2, ink)
      line(x, y + 2, x + 3, y - 1, ink)
    }
    for (let x = 0; x < 135; x++) {
      let y = 235 + Math.round(seed(x + 544) * 3) + Math.max(0, Math.floor((x - 89) / 5) * 3)
      box(x, y, 1, 105, '#081129')
      box(x, y, 1, 3, '#3bb6a6')
      box(x, y + 3, 1, 5, '#23577a')
      if (x % 9 < 5) box(x, y + 9, 1, 5, '#132a50')
    }
    for (let i = 0; i < 43; i++) {
      let x = seed(i) * 84,
        y = 237 + Math.floor(seed(i * 5) * 4)
      box(x, y - (i % 12), 1, i % 12, '#42d2b8')
      if (i % 5 === 0) box(x - 1, y - (i % 12), 3, 2, gold)
    }
    for (let x of [8, 27, 115, 129]) {
      box(x, 222 + (x % 6), 5, 27, '#0a1731')
      box(x, 222 + (x % 6), 5, 2, '#417387')
      box(x, 231, 5, 2, '#b47455')
    }
    for (let q = 0; q < 4; q++) line(q * 7, 229 + q, 28, 226, ink, 2)
    C = ctx
  }
  harbor()
  function cover(t) {
    let scale = W / 224,
      y = Math.min(H * 0.67, 538) / 260
    C.save()
    C.scale(scale, y)
    C.drawImage(sky, 0, 0)
    for (let n = 0; n < 35; n++) {
      let x = (seed(n) * 224 + Math.floor(t / 5)) % 224
      box(x, 212 + n * 2, (n % 6) + 2, 1, n % 3 ? '#7cfff377' : white)
    }
    keeper(77, 212, 2.5, t)
    for (let n = 0; n < 24; n++)
      star(8 + seed(n + 61) * 202, (225 + seed(n + 615) * 208 - t * 0.23) % 240, n % 7 ? 0 : 1, gold)
    C.restore()
    let fade = C.createLinearGradient(0, 223 * y, 0, H * 0.7)
    fade.addColorStop(0, '#07132b00')
    fade.addColorStop(1, '#07132b')
    box(0, 223 * y, W, H, fade)
  }
  function symbol(key) {
    return '<img alt="" class="icon" src="' + icon(key) + '">'
  }

  // The mask rows encode paired fins, shell, eyes and feet, each pixel a 2x2 cell.
  const masks = [
    '0018003c007e007e003c006600420000',
    '00420024005a00ff007e00bd00a50000',
    '0018003c007e00ff007e003c006600c3',
    '003c007e00ff00ff00ff007e003c0024',
    '008100c30066003c007e00ff00660042',
    '0018007e0042007e003c003c007e00ff',
    '0018007e00ff00ff007e005a00420081',
    '0024005a00ff00ff00ff00ff007e0024',
    '0018000c003c007e00ff00ff007e003c',
    '00180018007e007e0018007e003c0024',
    '0003000f003e007c00f8007000600040',
    '0024005a003c00ff00ff003c005a0024',
    '00240024002400ff00ff007e007e00ff',
    '0018003c007e00ff00bd007e00ff00c3',
    '0018007e005a007e005a007e005a00ff',
    '007c00c6008200c000700038001c000e',
    '003c006600c300db00db00c30066003c',
    '008100c300e7007e003c0018003c0066',
    '007e00ff00bd00db00ff007e005a0066',
    '006600ff00ff006600ff00ff006600ff',
    '007e00810099009900f900010081007e',
    '000100030046006c003c0018003c0066',
    '0018005a003c00e700e7003c005a0018',
    '0010001e001f001c0010007c00380044',
    '008100c300ff007e007e003c003c0018',
    '003c006600c30081008100c30066003c',
    '009900db007e003c007e00ff00bd0081',
    '0018003c007e003c0042000000000000',
  ]
  const sprites = masks.map((m, k) => {
    let out = document.createElement('canvas')
    out.width = out.height = 14
    let old = C
    C = out.getContext('2d')
    let tone =
      ['#ff7068', '#ffb359', '#bf84ff', '#6a97ee', '#ff8caf', '#e39d67'][Math.floor(k / 4)] || '#ff8455'
    for (let pass of [0, 1])
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++)
          if (parseInt(m.slice(y * 4, y * 4 + 4), 16) & (128 >> x)) {
            if (!pass) {
              box(x + 2, y + 3, 3, 1, ink)
              box(x + 3, y + 2, 1, 3, ink)
            } else box(x + 3, y + 3, 1, 1, y < 2 ? white : y < 5 ? tone : '#9b365e')
          }
    box(5, 6, 4, 2, ink)
    box(k === 2 ? 6 : 5, 6, k === 2 ? 2 : 1, 1, white)
    box(8, 6, 1, 1, white)
    C = old
    return out
  })
  function title(y) {
    let chars = [
      '1000100100/1000100100/1111100111/1000100100/1111100100/0000000000/0111111110/0100000010/0100000010/0111111110',
      '0111111110/0100000000/0111111110/0000000000/1111111111/0000000000/0011111100/0110000110/0110000110/0011111100',
      '1111101010/1000001010/1000001010/1000001010/1000001110/1000001010/1000001010/1000001010/1111101010/0000001010',
    ]
    C.save()
    C.translate(195, y)
    C.scale(7, 7)
    for (let pass = 0; pass < 4; pass++)
      chars.forEach((str, n) =>
        str.split('/').forEach((row, j) =>
          [...row].forEach((u, i) => {
            if (u === '1') {
              let x = n * 11 + i - 16
              if (!pass) {
                box(x - 0.55, j - 0.55, 2.1, 3, ink)
                box(x - 0.33, j, 1.66, 2.8, ink)
              } else if (pass === 1) box(x, j + 0.92, 1.03, 1.06, '#82502b')
              else if (pass === 2) box(x, j + 0.5, 1.04, 1.1, '#fea837')
              else box(x, j, 1.01, 1.02, j < 5 ? '#fffde4' : '#ffe598')
            }
          })
        )
      )
    C.restore()
  }
  function arrow(o, col) {
    let angle = Math.atan2(o.y - H / 2, o.x - W / 2)
    let d = Math.min(171 / Math.abs(Math.cos(angle)), (H / 2 - 110) / Math.abs(Math.sin(angle)))
    C.save()
    C.translate(195 + Math.cos(angle) * d, H / 2 + Math.sin(angle) * d)
    C.rotate(angle)
    for (let j = -6; j <= 6; j++) box(-Math.abs(j), j, 5, 1, col)
    C.restore()
  }
  function render(s, stick, prefs) {
    let p = s.p,
      t = s.t,
      [power, def, max, speed, reach] = Tide.stats(s),
      w = s.weapon
    let shake = prefs.shake && t - p.hurt < 6 ? Math.sin(t * 2) * 4 : 0
    box(0, 0, W, H, '#081734')
    C.save()
    let x = 195 - p.x + shake,
      y = H * 0.48 - p.y
    C.translate(x, y)
    box(-500, -500, 1000, 1000, '#112848')
    for (let i = 0; i < 1000; i++) {
      let u = (i % 32) * 32 - 500,
        v = Math.floor(i / 32) * 32 - 500
      if (Math.abs(u - p.x) > 240 || Math.abs(v - p.y) > H * 0.6) continue
      let r = seed(i)
      if (r < 0.17) box(u, v, 32, 32, '#102441')
      if (i % 9 === 0 || r > 0.8) {
        box(u, v, 12, 2, '#204567')
        box(u + 10, v - 2, 6, 2, '#204567')
      }
      if (i % 57 === 0) {
        box(u, v, 3, 7, '#258782')
        box(u - 4, v - 3, 3, 11, '#276078')
        box(u + 4, v + 4, 4, 4, '#20a699')
      }
    }
    for (let o of [...Tide.rocks, ...s.walls]) {
      let l = o.x - o.w / 2,
        v = o.y - o.h / 2
      if (o.wait > 0) {
        box(l, v, o.w, o.h, '#ff556766')
        continue
      }
      box(l, v, o.w, o.h, ink)
      box(l + 2, v + 1, o.w - 4, o.h - 8, o.i == null ? '#873d5a' : '#20415f')
      box(l + 1, v, o.w - 2, 4, o.i == null ? red : '#318595')
      for (let z = 5; z < o.w - 6; z += 14) box(l + z, v + 5, 9, 5, '#315571')
      if (o.i % 3 === 0) {
        box(o.x - 7, o.y - 20, 14, 25, ink)
        box(o.x - 9, o.y - 24, 18, 5, '#387584')
        box(o.x - 4, o.y - 17, 8, 7, gold)
        star(o.x, o.y - 13, 5, white)
      } else if (o.i % 3 === 1)
        for (let q of [-9, 0, 9]) {
          box(o.x + q, o.y - 11 + q * 0.47, 5, 16, '#ec6264')
          box(o.x + q, o.y - 12 + q * 0.47, 5, 4, '#ffb46c')
        }
      else ring(o, 9, '#67a6b5', 4)
    }
    for (let o of s.loot) {
      if (o.heal) {
        dot(o.x, o.y, 9, '#117653')
        star(o.x, o.y, 6, white)
      } else {
        box(o.x - 4, o.y - 4, 8, 8, '#158592')
        box(o.x - 2, o.y - 3, 4, 5, ice)
        box(o.x - 1, o.y - 2, 2, 3, white)
      }
    }
    for (let z of s.zones) {
      if (z.type === 'fire') continue
      if (z.type === 'ring') {
        ring(z, z.r, red, 7, z.gap + z.width, z.gap + Tide.TAU - z.width)
        for (let q of [-1, 1])
          ring(z, z.r, ice, 7, z.gap + q * z.width - 0.05, z.gap + q * z.width + 0.05)
        continue
      }
      if (z.points) {
        z.points.forEach((o, i) => {
          star(o.x, o.y, 9, gold)
          if (s.lv[6] > 1) {
            let b = z.points[(i + 1) % z.points.length]
            line(o.x, o.y, b.x, b.y, ice, 2)
          }
        })
        continue
      }
      let col = z.bad ? red : ['mine', 'flame', 'flower'].includes(z.type) ? gold : ice
      C.globalAlpha = z.bad ? 0.24 : prefs.low ? 0.04 : 0.13
      dot(z.x, z.y, Math.round(z.r), col)
      C.globalAlpha = 1
      ring(z, z.r, col, z.bad ? 2 : 1)
      if (z.wait > 0) ring(z, z.r * (0.5 + 0.5 * Math.sin(t * 0.22)), col)
      if (z.type === 'mine') star(z.x, z.y, 6, gold)
    }
    for (let e of s.en) {
      if (e.hidden && !e.warn) continue
      let { x: X, y: Y, r, k } = e
      if (Math.abs(X - p.x) > 195 || Math.abs(Y - p.y) > H * 0.4) {
        if (e.warn || e.boss || e.dash || e.run) arrow({ x: X + x, y: Y + y }, red)
        if (!e.warn) continue
      }
      if (e.end) line(X, Y, e.end.x, e.end.y, red, 2)
      if (e.guard) {
        let parent = s.en.find((m) => m.id === e.guard)
        if (parent) line(X, Y, parent.x, parent.y, '#eb99ff', 3)
      }
      if (e.warn) {
        let pt = e.aim
        if (k === 22)
          for (let q = 0; q < 2; q++) {
            let to = Tide.at(e, e.gap + ((q ? 1.5 : -0.5) * Tide.TAU) / 18, 145)
            line(X, Y, to.x, to.y, ice, 2)
          }
        if (e.radius) {
          ring(pt, e.radius, red, 2)
          ring(pt, (e.radius * e.warn) / e.full, white)
        } else {
          let dest = Tide.at(e, e.angle, [2, 4, 17, 21, 24].includes(k) ? 325 : 370)
          line(X, Y, dest.x, dest.y, '#ff515147', k === 24 ? 44 : 16)
          line(X, Y, dest.x, dest.y, red, 2)
        }
        star(X, Y - 18, 4, red)
      }
      if (e.hidden) continue
      if (e.boss && e.entry > 0) {
        ring(e, 32 + e.entry, red, 4, t * 0.13, t * 0.13 + 5)
        ring(e, 34 + e.entry * 1.6, gold, 2, -t * 0.1, -t * 0.1 + 4)
      }
      let z = e.boss ? 6 : e.r < 10 ? 1.6 : 2.65
      C.save()
      C.translate(Math.round(X), Math.round(Y + Math.sin(t * 0.22 + e.id) * 1.8))
      if (e.boss) C.rotate(e.k === 24 ? e.angle - 1.57 || 0 : Math.sin(t * 0.11) * 0.13)
      if (e.entry) C.scale(1 + e.entry / 52, 1 + e.entry / 52)
      if (e.warn) C.scale(1.1, 0.81)
      C.drawImage(sprites[k], -7 * z, -7 * z, 14 * z, 14 * z)
      if (e.flash > t) {
        C.globalAlpha = 0.66
        dot(0, 0, Math.round(r * 0.76), white)
        C.globalAlpha = 1
      }
      C.restore()
      if (e.k === 24 && e.open) star(X, Y - r - 8, 6, ice)
      if (k === 5 || k === 12 || k === 9 || k === 19 || k === 22) {
        let v = Tide.at(e, e.a, 12)
        line(X, Y, v.x, v.y, ink, 3)
        dot(v.x, v.y, 2, e.warn ? red : gold)
      }
      if (k === 3 && !e.open) ring(e, r + 4, '#88d7ff', 4, e.a - 1, e.a + 1)
      if (e.guardUntil > t || e.freeze > t) ring(e, r, ice, 2)
      if (e.weak > t || e.cut > t) star(X, Y - r - 3, 3, gold)
      if (e.hp < e.max && !e.boss) {
        box(X - 10, Y - r - 7, 20, 2, ink)
        box(X - 10, Y - r - 7, (20 * e.hp) / e.max, 2, red)
      }
    }
    for (let z of s.fx) {
      C.globalAlpha = ((prefs.low ? 0.38 : 0.85) * z.life) / z.max
      let r = z.r * (1 - (0.45 * z.life) / z.max)
      if (z.type === 'bolt') {
        line(z.x, z.y, z.x - 8, z.y - 55, gold, 4)
        line(z.x - 8, z.y - 55, z.x + 10, z.y - 115, white, 3)
      } else if (z.type === 'arc') {
        ring(z, r, ice, 9, z.ang - z.w, z.ang + z.w)
        ring(z, r + 5, white, 3, z.ang - z.w, z.ang + z.w)
      } else if (z.type === 'dust') {
        for (let q = 0; q < 5; q++) {
          let pt = Tide.at(z, q * 1.26, r)
          box(pt.x, pt.y, 4, 4, gold)
        }
      } else ring(z, r, z.type === 'heal' ? '#92f282' : z.type === 'speed' ? red : ice, 3)
      C.globalAlpha = 1
    }
    for (let o of s.bul) {
      if (o.bad) {
        if (Math.abs(o.x - p.x) > 190 || Math.abs(o.y - p.y) > H * 0.4) {
          if (Math.cos(Tide.dir(o, p) - o.ang) > 0.84) arrow({ x: o.x + x, y: o.y + y }, red)
          continue
        }
        dot(o.x, o.y, 6, ink)
        dot(o.x, o.y, 5, red)
        dot(o.x, o.y, 2, white)
      } else {
        let b = Tide.at(o, o.ang, -(o.type === 'lance' ? 33 : 10))
        line(b.x, b.y, o.x, o.y, o.type === 'ice' ? ice : gold, 4)
        box(o.x - 2, o.y - 2, 4, 4, white)
        if (o.type === 'axe') ring(o, 9, ice, 3, t * 0.6, t * 0.6 + 4)
      }
    }
    if (!w && s.lv[1])
      for (let q = 0; q < Math.min(s.lv[1], 2); q++) {
        let pt = Tide.at(
          p,
          t * 0.13 + q * Math.PI,
          53 + (s.lv[1] === 3 ? (57 * (1 - Math.cos(t * 0.055))) / 2 : 0)
        )
        star(pt.x, pt.y, 10, ice)
      }
    if (w === 1)
      for (let q = 0; q < Math.min(s.lv[5], 2); q++) {
        let pt = Tide.at(p, q ? 0 : Math.PI, 37)
        box(pt.x - 6, pt.y - 6, 12, 12, ice)
        box(pt.x - 3, pt.y - 3, 6, 6, ink)
      }
    if (w === 2 && s.lv[3]) ring(p, 90, '#93ccff88')
    if (p.wall > t) {
      let m = s.lv[8] === 1 ? 1.1 : 2.1
      ring(p, 48, ice, 4, p.a - m, p.a + m)
    }
    if (p.shield > t) ring(p, 23, gold, 3)
    dot(p.x, p.y, 15, '#05102299')
    keeper(p.x, p.y, 2, t, !!(p.dx || p.dy))
    if (t - p.hurt < 6) ring(p, 20, red, 3)
    box(p.x - 14, p.y + 16, 28, 4, ink)
    box(p.x - 13, p.y + 17, (26 * p.hp) / max, 2, '#6bffaa')
    C.restore()
    if (s.approach != null) {
      let b = Tide.at({ x: 195, y: H / 2 }, s.approach, 900)
      arrow(b, gold)
    }
    if (stick) {
      ring(stick, 37, '#d9fffc7a')
      dot(stick.mx, stick.my, 13, '#e6ffff87')
    }
  }
  function draw(s, stick, prefs, playing, alpha = 1) {
    if (!playing) {
      cover(performance.now() * 0.03)
      return
    }
    const staged = []
    function interpolate(o) {
      if (o.prevX == null || alpha >= 1 || Math.abs(o.x - o.prevX) + Math.abs(o.y - o.prevY) > 48)
        return
      staged.push([o, o.x, o.y])
      o.x = o.prevX + (o.x - o.prevX) * alpha
      o.y = o.prevY + (o.y - o.prevY) * alpha
    }
    interpolate(s.p)
    for (let group of [s.en, s.bul, s.loot]) for (let o of group) interpolate(o)
    try {
      render(s, stick, prefs)
    } finally {
      for (let [o, x, y] of staged) {
        o.x = x
        o.y = y
      }
    }
  }
  function portrait(c) {
    C = c.getContext('2d')
    keeper(15, 20, 2, 0)
    C = ctx
  }
  return {
    seal,
    portrait,
    draw,
    keeper,
    symbol,
    title,
    icon,
    ctx,
    cover,
    get unit() {
      return unit
    },
    get H() {
      return H
    },
    get W() {
      return W
    },
  }
})()
