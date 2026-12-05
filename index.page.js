import { createWidget, widget, prop, align, event } from '@zos/ui'
import { localStorage } from '@zos/storage'
import { getDeviceInfo } from '@zos/device'
import { Vibrator, VIBRATOR_SCENE_SHORT_LIGHT, VIBRATOR_SCENE_SHORT_STRONG, VIBRATOR_SCENE_DURATION } from '@zos/sensor'
import { getLanguage } from '@zos/settings'

// Teruyan Challenge - Amazfit GTS 4 (390x450, Zepp OS) port prototype
// Original: Pickle's web version (index.html, canvas 760x420 endless runner)
// Port: game logic carried over; rendering rebuilt with hmUI widgets.

let SW = 390
let SH = 450
let WATER_Y = 398

let langCode = -1
try { langCode = getLanguage() } catch (e) {}
const LANG = langCode === 2 ? 'en' : 'ja'
const STR = {
  ja: { title: 'てるやんチャレンジ', sub: 'エンドレス水上アスレチック', start: 'タップでスタート！',
    wSunny: '☀ 晴れ', wRain: '🌧 雨', wSnow: '❄ 雪', wThunder: '⚡ 雷',
    mSunny: '☀ ぽかぽか晴れ！', mRain: '🌧 雨が降ってきた！', mSnow: '❄ 雪が降ってきた！', mThunder: '⚡ 雷はジャンプでかわせ！',
    takeshiDown: 'たけし撃退！', fallSea: '海にドボン！', hitLaser: '赤いレーザーにヒット！', hitTakeshi: 'たけしに邪魔された！', hitBolt: '落雷に当たった！',
    coinRain: 'コイン雨！つかめー！', takeshiRush: 'たけしラッシュ！踏めー！',
    itemHeart: 'ハート +1！', itemMagnet: '🧲 コイン磁石！',
    overScore: 'スコア ', overScoreSuffix: '点！', newBest: '🎉 自己ベスト更新！', bestIs: 'ベスト: ', bestSuffix: '点',
    retry: 'タップでもう一回！', changeChar: 'キャラを変える',
    stats: (c, t, m) => 'コイン' + c + '・たけし' + t + '・最高コンボ' + m },
  en: { title: 'Teruyan Challenge', sub: 'Endless Water Athletic', start: 'Tap to Start!',
    wSunny: '☀ Sunny', wRain: '🌧 Rain', wSnow: '❄ Snow', wThunder: '⚡ Storm',
    mSunny: '☀ Sunny and warm!', mRain: '🌧 Rain is falling!', mSnow: '❄ Snow is falling!', mThunder: '⚡ Jump to dodge!',
    takeshiDown: 'Takeshi Down!', fallSea: 'Splashed into the sea!', hitLaser: 'Hit the red laser!', hitTakeshi: 'Takeshi got you!', hitBolt: 'Struck by lightning!',
    coinRain: 'Coin Rain!', takeshiRush: 'Takeshi Rush!',
    itemHeart: 'Heart +1!', itemMagnet: '🧲 Coin Magnet!',
    overScore: 'Score: ', overScoreSuffix: '!', newBest: '🎉 New Best!', bestIs: 'Best: ', bestSuffix: '',
    retry: 'Play Again!', changeChar: 'Change Character',
    stats: (c, t, m) => 'Coins ' + c + ' · Takeshi ' + t + ' · Combo ' + m }
}
const L = STR[LANG]
const CHAR_ORDER = ['teruyan', 'ameyan', 'hareyan', 'sumayan']
const CHAR_STATS = {
  teruyan: { name: LANG === 'ja' ? 'てるやん' : 'Teruyan', pw: 39, tw: 96, speedMul: 1.0, jump1: -12.0, jump2: -10.5, gravity: 0.54, scoreMul: 1.0, sunBonus: 80, hearts: 3, trait: LANG === 'ja' ? 'バランス型（太陽+80）ハート3' : 'Balanced (Sun +80) · Hearts 3' },
  ameyan: { name: LANG === 'ja' ? 'あめやん' : 'Ameyan', pw: 36, tw: 89, speedMul: 0.96, jump1: -11.4, jump2: -10.2, gravity: 0.42, scoreMul: 1.0, sunBonus: 50, hearts: 2, trait: LANG === 'ja' ? 'ふわっと滞空 ハート2' : 'Floaty (falls slowly) · Hearts 2' },
  hareyan: { name: LANG === 'ja' ? 'はれやん' : 'Hareyan', pw: 47, tw: 116, speedMul: 1.0, jump1: -13.6, jump2: -11.8, gravity: 0.56, scoreMul: 1.0, sunBonus: 50, hearts: 2, trait: LANG === 'ja' ? '大ジャンプ ハート2' : 'Big jumps (highest) · Hearts 2' },
  sumayan: { name: LANG === 'ja' ? 'すまやん' : 'Sumayan', pw: 32, tw: 81, speedMul: 3.0, jump1: -12.4, jump2: -10.8, gravity: 0.62, scoreMul: 1.5, sunBonus: 50, hearts: 1, trait: LANG === 'ja' ? '爆速3倍＆スコア1.5倍 ハート1' : 'Fast x3 & Score x1.5 · Hearts 1' }
}
const CHAR_SRC = {
  teruyan: 'image/p_teruyan.png',
  ameyan: 'image/p_ameyan.png',
  hareyan: 'image/p_hareyan.png',
  sumayan: 'image/p_sumayan.png'
}
const TITLE_SRC = {
  teruyan: 'image/t_teruyan.png',
  ameyan: 'image/t_ameyan.png',
  hareyan: 'image/t_hareyan.png',
  sumayan: 'image/t_sumayan.png'
}

const WEATHERS = [
  { id: 'sunny', name: L.wSunny, sky: 0x38bdf8, msg: L.mSunny },
  { id: 'rain', name: L.wRain, sky: 0x64748b, msg: L.mRain },
  { id: 'snow', name: L.wSnow, sky: 0x94a3b8, msg: L.mSnow },
  { id: 'thunder', name: L.wThunder, sky: 0x312e81, msg: L.mThunder }
]

const PLAT_COLORS = { solid: 0x22c55e, bounce: 0xeab308, moveY: 0xf59e0b, fade: 0xa855f7 }

let charId = 'teruyan'
let state = 'title' // title | play | over
let score = 0
let combo = 0
let best = 0
try { best = Number(localStorage.getItem('teruyan_endless_best') || 0) } catch (e) {}

let frame = 0
let weatherIdx = 0
let bannerText = ''
let bannerTimer = 0
let overReason = ''
let newBest = false

let player = { x: 54, y: 180, vy: 0, w: 39, h: 56, jumps: 0, onGround: false, coyote: 0 }
let platforms = []
let lasers = []
let coins = []
let bolts = []
let takeshis = []
let drops = []
let floatInfo = { text: '', x: 0, y: 0, life: 0 }
let runCoins = 0
let runTakeshi = 0
let runMaxCombo = 0
let items = []
let hearts = 3
let graceTimer = 0
let magnetTimer = 0
let eventType = null
let lastEventType = null
let rushSpawnTimer = 0
let rushY = 225
let eventTimer = 0
let nextEventAt = 1100
let nextSpawnX = 0
let lastY = 225
let timerId = null
let overBtnTs = 0

function initDrops() {
  drops = []
  for (let i = 0; i < 8; i++) {
    drops.push({ x: Math.random() * SW, y: Math.random() * WATER_Y, s: 3 + Math.random() * 5 })
  }
}
initDrops()

// ---------- widgets ----------
let W_SKY, W_WATER, W_CLOUDS = [], W_PLATS = [], W_COINS = [], W_LASERS = [], W_BOLTS = [], W_TAKESHIS = [], W_DROPS = [], W_ITEMS = [], W_LIFE = []
let W_PLAYER, W_SCORE, W_WEATHER, W_BANNER_BG, W_BANNER, W_FLOAT
let W_TITLE, W_SUB, W_CHARIMG, W_CHARNAME, W_BEST, W_START, W_OVER_TITLE, W_OVER_SUB, W_OVER_HINT, W_DEBUG
let W_SCORE_BG, W_WEATHER_BG, W_OVER_BTN1, W_OVER_BTN2, W_OVER_CHAR

const MAX_PLAT = 8, MAX_COIN = 20, MAX_LASER = 2, MAX_BOLT = 2, MAX_TAKESHI = 5, MAX_ITEM = 3

function textWidget(x, y, w, h, size, color, alignH) {
  return createWidget(widget.TEXT, {
    x, y, w, h, color, text_size: size,
    align_h: alignH || align.CENTER_H, align_v: align.CENTER_V, text: ''
  })
}

Page({
  build() {
    try {
      const info = getDeviceInfo()
      if (info && info.width > 0 && info.height > 0) {
        SW = info.width
        SH = info.height
        WATER_Y = SH - 52
      }
    } catch (e) {}
    W_SKY = createWidget(widget.FILL_RECT, { x: 0, y: 0, w: SW, h: WATER_Y, color: WEATHERS[0].sky })
    W_WATER = createWidget(widget.FILL_RECT, { x: 0, y: WATER_Y, w: SW, h: SH - WATER_Y, color: 0x0284c7 })

    for (let i = 0; i < 3; i++) {
      W_CLOUDS.push(createWidget(widget.FILL_RECT, { x: 0, y: 0, w: 84, h: 20, radius: 10, color: 0xffffff }))
    }
    for (let i = 0; i < MAX_PLAT; i++) {
      W_PLATS.push(createWidget(widget.FILL_RECT, { x: -100, y: -100, w: 10, h: 16, radius: 4, color: 0x22c55e }))
    }
    for (let i = 0; i < MAX_LASER; i++) {
      W_LASERS.push(createWidget(widget.FILL_RECT, { x: -100, y: -100, w: 6, h: 34, color: 0xef4444 }))
    }
    for (let i = 0; i < MAX_COIN; i++) {
      W_COINS.push(createWidget(widget.FILL_RECT, { x: -100, y: -100, w: 14, h: 14, radius: 7, color: 0xfde047 }))
    }
    for (let i = 0; i < MAX_TAKESHI; i++) {
      W_TAKESHIS.push(createWidget(widget.IMG, { x: -100, y: -100, w: 40, h: 50, src: 'image/p_takeshi.png' }))
    }
    for (let i = 0; i < MAX_ITEM; i++) {
      W_ITEMS.push(createWidget(widget.FILL_RECT, { x: -100, y: -100, w: 26, h: 26, radius: 13, color: 0xfacc15 }))
    }
    for (let i = 0; i < 3; i++) {
      W_LIFE.push(createWidget(widget.FILL_RECT, { x: -100, y: -100, w: 14, h: 14, radius: 7, color: 0xef4444 }))
    }
    for (let i = 0; i < MAX_BOLT; i++) {
      W_BOLTS.push(createWidget(widget.FILL_RECT, { x: -100, y: -100, w: 4, h: WATER_Y, color: 0xfacc15 }))
    }
    for (let i = 0; i < 8; i++) {
      W_DROPS.push(createWidget(widget.FILL_RECT, { x: -100, y: -100, w: 2, h: 10, color: 0xbae6fd }))
    }

    W_PLAYER = createWidget(widget.IMG, { x: player.x, y: player.y, w: player.w, h: player.h, src: CHAR_SRC[charId] })

    W_SCORE_BG = createWidget(widget.FILL_RECT, { x: -300, y: -300, w: 10, h: 10, radius: 0, color: 0x000000 })
    W_WEATHER_BG = createWidget(widget.FILL_RECT, { x: -300, y: -300, w: 10, h: 10, radius: 0, color: 0x000000 })
    W_SCORE = textWidget(25, 68, 185, 30, 24, 0xffffff, align.LEFT)
    W_WEATHER = textWidget(240, 68, 125, 30, 22, 0xffffff, align.RIGHT)
    W_BANNER_BG = createWidget(widget.FILL_RECT, { x: 45, y: 104, w: 300, h: 40, radius: 20, color: 0x0f172a })
    W_BANNER = textWidget(45, 104, 300, 40, 22, 0xfbbf24)
    W_FLOAT = textWidget(0, 0, 190, 28, 20, 0xffffff)
    W_DEBUG = textWidget(15, SH - 26, 160, 22, 16, 0xffffff, align.LEFT)

    // title screen
    W_TITLE = textWidget(15, 62, 360, 46, LANG === 'en' ? 30 : 36, 0x0f172a)
    W_SUB = textWidget(15, 112, 360, 28, LANG === 'en' ? 18 : 20, 0xfbbf24)
    W_CHARIMG = createWidget(widget.IMG, { x: 147, y: 148, w: 96, h: 140, src: TITLE_SRC[charId] })
    W_CHARNAME = textWidget(15, 296, 360, 60, 22, 0x0f172a)
    W_BEST = textWidget(15, 360, 360, 28, 20, 0x0f172a)
    W_START = textWidget(15, 392, 360, 36, 26, 0xfbbf24)

    // game over screen
    W_OVER_TITLE = textWidget(15, 106, 360, 44, 32, 0xffffff)
    W_OVER_SUB = textWidget(15, 158, 360, 88, 20, 0xffffff)
    W_OVER_BTN1 = createWidget(widget.FILL_RECT, { x: -300, y: -300, w: 10, h: 10, radius: 0, color: 0x000000 })
    W_OVER_BTN2 = createWidget(widget.FILL_RECT, { x: -300, y: -300, w: 10, h: 10, radius: 0, color: 0x000000 })
    W_OVER_HINT = textWidget(45, 292, 300, 44, 24, 0x0f172a)
    W_OVER_CHAR = textWidget(45, 348, 300, 44, 24, 0xffffff)

    const onTap = () => {
      if (Date.now() - overBtnTs < 600) return
      if (state === 'play') doJump()
      else if (state === 'title') startGame()
    }
    const retryTap = () => {
      if (state !== 'over') return
      overBtnTs = Date.now()
      startGame()
    }
    const charTap = () => {
      if (state !== 'over') return
      overBtnTs = Date.now()
      state = 'title'
      render()
    }
    W_OVER_BTN1.addEventListener(event.CLICK_DOWN, retryTap)
    W_OVER_HINT.addEventListener(event.CLICK_DOWN, retryTap)
    W_OVER_BTN2.addEventListener(event.CLICK_DOWN, charTap)
    W_OVER_CHAR.addEventListener(event.CLICK_DOWN, charTap)
    W_SKY.addEventListener(event.CLICK_DOWN, onTap)
    W_WATER.addEventListener(event.CLICK_DOWN, onTap)
    // TEXT labels absorb taps, so the title/HUD texts need the same handler
    // or taps on them never reach the sky/water underneath (start felt unresponsive).
    W_TITLE.addEventListener(event.CLICK_DOWN, onTap)
    W_SUB.addEventListener(event.CLICK_DOWN, onTap)
    W_CHARNAME.addEventListener(event.CLICK_DOWN, onTap)
    W_BEST.addEventListener(event.CLICK_DOWN, onTap)
    W_START.addEventListener(event.CLICK_DOWN, onTap)
    W_DEBUG.addEventListener(event.CLICK_DOWN, onTap)
    W_SCORE.addEventListener(event.CLICK_DOWN, onTap)
    W_WEATHER.addEventListener(event.CLICK_DOWN, onTap)
    W_BANNER.addEventListener(event.CLICK_DOWN, onTap)
    W_CHARIMG.addEventListener(event.CLICK_DOWN, () => {
      if (state === 'play') return
      const i = CHAR_ORDER.indexOf(charId)
      charId = CHAR_ORDER[(i + 1) % CHAR_ORDER.length]
      state = 'title'
      render()
    })

    render()
    timerId = setInterval(() => {
      if (state === 'play') { step(); step() }
      render()
    }, 33)
  },

  onDestroy() {
    if (timerId) { clearInterval(timerId); timerId = null }
  }
})

// ---------- game logic (mirrors the web version, watch geometry) ----------
function spawnSegment() {
  const diff = Math.min(1, score / 8000)
  const gap = 26 + Math.random() * (20 + diff * 18)
  const x = nextSpawnX + gap
  const roll = Math.random()

  let w = 95 + Math.random() * 55 - diff * 25
  w = Math.max(62, w)
  if (charId === 'sumayan') w += 36
  const dy = (Math.random() - 0.5) * 84
  let y = Math.max(150, Math.min(300, lastY + dy))
  lastY = y

  let kind = 'solid'
  if (roll < 0.18) {
    kind = 'bounce'
    w = 64
    y = Math.max(210, Math.min(300, y))
    lastY = y
  } else if (score > 300 && roll < 0.35) {
    kind = 'moveY'
    w = 72
  } else if (score > 600 && roll < 0.50) {
    kind = 'fade'
    w = 70
  }

  platforms.push({ x, y, baseY: y, w, h: 16, kind, timer: 0, gone: false, phase: Math.random() * 6 })

  if (kind === 'bounce') {
    for (let i = 0; i < 4; i++) {
      coins.push({ x: x + 6 + i * 20, y: y - 58 + Math.sin(i * 0.7) * 9, sun: i === 3 })
    }
  } else if (Math.random() > 0.2) {
    const cnt = 2 + Math.floor(Math.random() * 2)
    for (let i = 0; i < cnt; i++) {
      coins.push({ x: x + 14 + i * 20, y: y - 34 - (i % 2) * 8, sun: Math.random() > 0.75 })
    }
  }

  if (kind === 'solid' && items.length < 2 && Math.random() < 0.09) {
    // heart items are rare, and only appear while a heart is missing
    const heartDrop = hearts < CHAR_STATS[charId].hearts && Math.random() < 0.12
    items.push({ x: x + w / 2, y: y - 42, type: heartDrop ? 'heart' : 'magnet' })
  }

  if (score >= 600 && kind === 'solid' && w >= 88 && Math.random() < 0.30 + diff * 0.25) {
    lasers.push({ x: x + w * 0.55, y: y - 34, w: 6, h: 34, blink: Math.random() > 0.35, period: 95 })
  } else if (score >= 200 && kind === 'solid' && w >= 78 && Math.random() < 0.38 + diff * 0.2) {
    takeshis.push({ x: x + w * 0.62, y: y - 50, w: 40, h: 50, vx: -0.9, vy: 0, stomped: false })
  }

  nextSpawnX = x + w
}

function startGame() {
  state = 'play'
  score = 0
  combo = 0
  frame = 0
  weatherIdx = 0
  bannerText = WEATHERS[0].msg
  bannerTimer = 90
  newBest = false
  runCoins = 0
  runTakeshi = 0
  runMaxCombo = 0
  items = []
  hearts = CHAR_STATS[charId].hearts
  graceTimer = 0
  magnetTimer = 0
  eventType = null
  lastEventType = null
  eventTimer = 0
  nextEventAt = 500 + Math.floor(Math.random() * 300)
  lastY = 225
  player = { x: 54, y: 180, vy: 0, w: CHAR_STATS[charId].pw, h: 56, jumps: 0, onGround: false, coyote: 0 }
  platforms = [
    { x: 10, y: 250, baseY: 250, w: 200, h: 16, kind: 'solid', timer: 0, gone: false, phase: 0 },
    { x: 235, y: 225, baseY: 225, w: 110, h: 16, kind: 'solid', timer: 0, gone: false, phase: 0 }
  ]
  lasers = []
  bolts = []
  takeshis = []
  coins = [{ x: 258, y: 190, sun: false }, { x: 282, y: 190, sun: true }]
  floatInfo.life = 0
  nextSpawnX = 345
  while (nextSpawnX < SW + 220) spawnSegment()
  delete sentCache['player']; setImg('player', W_PLAYER, player.x, player.y, player.w, player.h, CHAR_SRC[charId])
}

function doJump() {
  if (state !== 'play') return
  const st = CHAR_STATS[charId]
  const canFirst = player.onGround || player.coyote > 0
  if (canFirst && player.jumps === 0) {
    player.vy = st.jump1
    player.jumps = 1
    player.onGround = false
    player.coyote = 0
  } else if (player.jumps < 2) {
    player.vy = st.jump2
    player.jumps = 2
    player.onGround = false
  }
}

function addScore(pts, x, y, label) {
  const st = CHAR_STATS[charId]
  const finalPts = Math.round(pts * st.scoreMul)
  score += finalPts
  if (label) floatInfo = { text: label + ' +' + finalPts, x: Math.max(0, Math.min(SW - 190, x - 80)), y: Math.max(36, y - 30), life: 14 }
}

function step() {
  frame++
  const st = CHAR_STATS[charId]
  const spdBase = (3.3 + Math.min(4.7, score / 2200)) * 1.6 * st.speedMul
  // takeshi rush runs in slow motion (0.6x) so stomps are skill, not luck
  const spd = eventType === 'rush' ? spdBase * 0.6 : spdBase

  // passive score scales with speed: the faster the run, the faster points tick in
  if (frame % 14 === 0) score += Math.round((1 + spd * 0.35) * st.scoreMul)

  const nextWeather = Math.floor(frame / 840) % WEATHERS.length
  if (nextWeather !== weatherIdx) {
    weatherIdx = nextWeather
    bannerText = WEATHERS[weatherIdx].msg
    bannerTimer = 110
  }
  if (bannerTimer > 0) bannerTimer--

  // item effect timers
  if (graceTimer > 0) graceTimer--
  if (magnetTimer > 0) magnetTimer--

  // random events: coin rain / takeshi rush
  if (!eventType && frame >= nextEventAt && score >= 150) {
    // alternate rain / rush (first one is random) so a rush is guaranteed regularly
    eventType = lastEventType === 'rain' ? 'rush' : lastEventType === 'rush' ? 'rain' : (Math.random() < 0.5 ? 'rain' : 'rush')
    lastEventType = eventType
    eventTimer = 300
    bannerText = eventType === 'rain' ? L.coinRain : L.takeshiRush
    bannerTimer = 110
    if (eventType === 'rain' && items.length < 3) {
      // coin rain always comes with a magnet item, so the rain can be vacuumed up
      items.push({ x: SW - 30, y: lastY - 42, type: 'magnet' })
    }
    if (eventType === 'rush') {
      // the whole rush runs on one line: the height of the player's platform
      rushY = lastY
      for (const p of platforms) {
        if (player.x + player.w - 8 > p.x && player.x + 8 < p.x + p.w && Math.abs((player.y + player.h) - p.y) < 14) { rushY = p.y; break }
      }
      rushSpawnTimer = 10
    }
  }
  if (eventType) {
    eventTimer--
    if (eventType === 'rain' && frame % 9 === 0) {
      coins.push({ x: 10 + Math.random() * (SW - 20), y: -12, sun: Math.random() > 0.8, vy: 2.4 + Math.random() * 1.2 })
    }
    if (eventType === 'rush') {
      // spawn rhythm = stomp-bounce airtime, so bounces chain from one takeshi to the next
      rushSpawnTimer--
      if (rushSpawnTimer <= 0) {
        takeshis.push({ x: SW + 30, y: rushY - 50, w: 40, h: 50, vx: -0.9, vy: 0, stomped: false })
        rushSpawnTimer = Math.round(21 / st.gravity)
      }
    }
    if (eventTimer <= 0) {
      eventType = null
      nextEventAt = frame + 900 + Math.floor(Math.random() * 600)
    }
  }

  const curW = WEATHERS[weatherIdx].id
  drops.forEach(d => {
    if (curW === 'rain' || curW === 'thunder') {
      d.y += d.s * 2.2
      d.x -= 2.2
    } else if (curW === 'snow') {
      d.y += d.s * 0.45
      d.x += Math.sin(frame * 0.03 + d.y * 0.05) * 0.8 - 0.6
    }
    if (d.y > WATER_Y) { d.y = -10; d.x = Math.random() * SW }
    if (d.x < 0) d.x = SW
    if (d.x > SW) d.x = 0
  })

  if (curW === 'thunder' && frame % 150 === 0) {
    bolts.push({ x: SW - 30 + Math.random() * 40, warn: 55, strike: 14 })
  }
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]
    b.x -= spd
    if (b.warn > 0) {
      b.warn--
    } else {
      b.strike--
      // lightning only hits a grounded player: jumping dodges it
      if (Math.abs((player.x + player.w / 2) - b.x) < 12 && graceTimer <= 0 && player.onGround) { if (hitPlayer(L.hitBolt)) return }
      if (b.strike <= 0) bolts.splice(i, 1)
    }
    if (b.x < -20) bolts.splice(i, 1)
  }

  for (let i = platforms.length - 1; i >= 0; i--) {
    const p = platforms[i]
    p.x -= spd
    if (p.kind === 'moveY') {
      p.y = p.baseY + Math.sin(frame * 0.04 + p.phase) * 26
    } else if (p.kind === 'fade' && p.timer > 0) {
      p.timer++
      if (p.timer > 70) p.gone = true
    }
    if (p.x + p.w < -60) platforms.splice(i, 1)
  }
  nextSpawnX -= spd
  while (nextSpawnX < SW + 200) spawnSegment()

  const prevBottom = player.y + player.h
  if (player.onGround) player.coyote = 7
  else if (player.coyote > 0) player.coyote--

  player.vy += st.gravity
  const maxFall = charId === 'ameyan' ? 7.6 : 12
  if (player.vy > maxFall) player.vy = maxFall
  player.y += player.vy
  player.onGround = false

  for (const p of platforms) {
    if (p.gone) continue
    const withinX = player.x + player.w - 8 > p.x && player.x + 8 < p.x + p.w
    if (withinX && player.vy >= 0 && prevBottom <= p.y + 10 && player.y + player.h >= p.y) {
      player.y = p.y - player.h
      player.vy = 0
      player.onGround = true
      player.jumps = 0
      if (p.kind === 'bounce') {
        player.vy = -16.0
        player.onGround = false
        player.jumps = 1
        addScore(15, player.x + 20, player.y, 'JUMP!')
      } else if (p.kind === 'fade' && p.timer === 0) {
        p.timer = 1
      }
    }
  }

  for (let i = lasers.length - 1; i >= 0; i--) {
    const l = lasers[i]
    l.x -= spd
    if (l.x < -30) { lasers.splice(i, 1); continue }
    if (l.blink && (frame % l.period) > l.period * 0.55) continue
    if (graceTimer <= 0 && player.x + 10 < l.x + l.w && player.x + player.w - 10 > l.x && player.y + 8 < l.y + l.h && player.y + player.h - 6 > l.y) {
      if (hitPlayer(L.hitLaser)) return
      break
    }
  }

  for (let i = takeshis.length - 1; i >= 0; i--) {
    const t = takeshis[i]
    t.x -= spd
    if (t.stomped) {
      t.y += t.vy
      t.vy += 0.6
      if (t.y > SH + 60) takeshis.splice(i, 1)
      continue
    }
    t.x += t.vx
    if (t.x < -50) { takeshis.splice(i, 1); continue }
    const hitX = player.x + player.w - 8 > t.x && player.x + 8 < t.x + t.w
    const hitY = player.y + player.h - 5 > t.y && player.y + 6 < t.y + t.h
    if (hitX && hitY) {
      if (player.vy > 0 && (player.y + player.h - player.vy) <= t.y + 14) {
        runTakeshi++
        // (vibration is game-over only, per Masaki)
        t.stomped = true
        t.vy = -8
        player.vy = -10.5
        player.jumps = 1
        addScore(eventType === 'rush' ? 500 : 300, t.x + t.w / 2, t.y, L.takeshiDown)
      } else if (graceTimer <= 0) {
        takeshis.splice(i, 1)
        if (hitPlayer(L.hitTakeshi)) return
        continue
      }
    }
  }

  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i]
    if (c.vy) {
      // coin-rain coins fall from the sky
      c.y += c.vy
      c.x -= spd * 0.35
      if (c.y > WATER_Y + 6) { coins.splice(i, 1); continue }
    } else {
      c.x -= spd
    }
    if (magnetTimer > 0) {
      const mdx = (player.x + player.w / 2) - c.x
      const mdy = (player.y + player.h / 2) - c.y
      const md2 = mdx * mdx + mdy * mdy
      if (md2 < 19600 && md2 > 1) {
        const md = Math.sqrt(md2)
        c.x += mdx / md * 4.5
        c.y += mdy / md * 4.5
      }
    }
    const dx = (player.x + player.w / 2) - c.x
    const dy = (player.y + player.h / 2) - c.y
    if (dx * dx + dy * dy < 620) {
      combo++
      runCoins++
      if (combo > runMaxCombo) runMaxCombo = combo
      const pts = (c.sun ? st.sunBonus : 25) + Math.min(50, combo * 3)
      addScore(pts, c.x, c.y - 8, c.sun ? '☀' : '★')
      coins.splice(i, 1)
      continue
    }
    if (c.x < -30) { coins.splice(i, 1); combo = 0 }
  }

  // items: scroll, collect
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i]
    it.x -= spd
    if (it.x < -30) { items.splice(i, 1); continue }
    const idx = (player.x + player.w / 2) - it.x
    const idy = (player.y + player.h / 2) - it.y
    if (idx * idx + idy * idy < 900) {
      if (it.type === 'heart') {
        hearts = Math.min(CHAR_STATS[charId].hearts, hearts + 1)
        floatInfo = { text: L.itemHeart, x: Math.max(0, Math.min(SW - 190, it.x - 80)), y: Math.max(36, it.y - 30), life: 40 }
      } else {
        magnetTimer = 120
        floatInfo = { text: L.itemMagnet, x: Math.max(0, Math.min(SW - 190, it.x - 80)), y: Math.max(36, it.y - 30), life: 40 }
      }
      items.splice(i, 1)
    }
  }

  if (player.y + player.h > WATER_Y + 10) { gameOver(L.fallSea); return }

  if (floatInfo.life > 0) floatInfo.life--
}

let vibObj = null
let lastBuzzAt = 0
function buzz(mode) {
  const now = Date.now()
  if (now - lastBuzzAt < 200) return
  lastBuzzAt = now
  try {
    if (!vibObj) vibObj = new Vibrator()
    vibObj.start({ mode })
  } catch (e) {}
}
// a hit costs one heart; game over only when the last heart is gone.
// callers gate on graceTimer, so back-to-back hits cannot drain hearts at once.
function hitPlayer(reason) {
  hearts--
  if (hearts <= 0) { gameOver(reason); return true }
  buzz(VIBRATOR_SCENE_SHORT_STRONG)
  graceTimer = 90
  return false
}
function gameOver(reason) {
  buzz(VIBRATOR_SCENE_DURATION)
  state = 'over'
  overReason = reason
  newBest = score > best
  if (newBest) {
    best = score
    try { localStorage.setItem('teruyan_endless_best', String(best)) } catch (e) {}
  }
}

function skyFor(id, sc) {
  if (id === 'sunny') return sc < 1500 ? 0x38bdf8 : sc < 3500 ? 0xfb923c : 0x1e3a8a
  if (id === 'rain') return sc < 3500 ? 0x64748b : 0x334155
  if (id === 'snow') return sc < 3500 ? 0x94a3b8 : 0x64748b
  return 0x312e81
}

// ---------- render ----------
// v1.0.6: per-slot send cache - the UI bridge is the bottleneck, so a widget
// update is only sent when its rounded value actually changed since last send.
const sentCache = {}
function setRect(slot, w, x, y, ww, hh, color, radius) {
  const o = { x: Math.round(x), y: Math.round(y), w: Math.round(ww), h: Math.round(hh), radius: radius || 0, visible: true }
  if (color !== undefined) o.color = color
  const key = o.x + '|' + o.y + '|' + o.w + '|' + o.h + '|' + o.radius + '|' + (color === undefined ? '' : color)
  if (sentCache[slot] === key) return
  sentCache[slot] = key
  w.setProperty(prop.MORE, o)
}
function setImg(slot, w, x, y, ww, hh, src) {
  const key = Math.round(x) + '|' + Math.round(y) + '|' + ww + '|' + hh + '|' + src
  if (sentCache[slot] === key) return
  sentCache[slot] = key
  w.setProperty(prop.MORE, { x: Math.round(x), y: Math.round(y), w: ww, h: hh, src, visible: true })
}
function hide(w) { w.setProperty(prop.VISIBLE, false) }
function parkRect(slot, w) { setRect(slot, w, -300, -300, 10, 10, 0x000000, 0) }
function parkImg(slot, w, src, ww, hh) { setImg(slot, w, -300, -300, ww, hh, src) }
function setText(w, text) { w.setProperty(prop.MORE, { text }) }

// The watch UI bridge is slow: only send a widget update when its value changed.
const ui = {
  state: '', charId: '', sky: -1, score: '', weather: '',
  bannerOn: false, bannerText: '', floatOn: false, floatKey: '', lives: -2,
  playerOn: false, cloud2Off: false, dropsOn: false,
  plats: [], coins: [], lasers: [], bolts: [], takeshis: [], items: []
}

let renderCount = 0
function render() {
  renderCount++
  const inGame = state === 'play'
  const wInfo = WEATHERS[weatherIdx]
  const stateChanged = ui.state !== state
  const charChanged = ui.charId !== charId

  // sky: color changes only with weather / state
  const skyColor = inGame || state === 'over' ? skyFor(wInfo.id, score) : WEATHERS[0].sky
  if (ui.sky !== skyColor) {
    ui.sky = skyColor
    setRect('sky', W_SKY, 0, 0, SW, WATER_Y, skyColor, 0)
  }

  // clouds: always moving
  for (let i = 0; i < 3; i++) {
    if (state === 'title' && i === 2) {
      if (!ui.cloud2Off) { ui.cloud2Off = true; parkRect('cloud2', W_CLOUDS[i]) }
      continue
    }
    ui.cloud2Off = false
    const cx = (((i * 170 - frame * 0.35) % (SW + 110)) + SW + 110) % (SW + 110) - 55
    setRect('cloud' + i, W_CLOUDS[i], cx, 34 + (i % 3) * 26, 84, 20, 0xffffff, 10)
  }

  // platforms
  for (let i = 0; i < MAX_PLAT; i++) {
    const p = platforms[i]
    const vis = inGame && p && !p.gone && !(p.kind === 'fade' && p.timer > 0 && Math.floor(p.timer / 4) % 2 === 0)
    if (!vis) { if (ui.plats[i]) { ui.plats[i] = false; parkRect('plat' + i, W_PLATS[i]) } continue }
    ui.plats[i] = true
    setRect('plat' + i, W_PLATS[i], p.x, p.y, p.w, p.h, PLAT_COLORS[p.kind], 4)
  }
  // lasers
  for (let i = 0; i < MAX_LASER; i++) {
    const l = lasers[i]
    const vis = inGame && l && !(l.blink && (frame % l.period) > l.period * 0.55)
    if (!vis) { if (ui.lasers[i]) { ui.lasers[i] = false; parkRect('laser' + i, W_LASERS[i]) } continue }
    ui.lasers[i] = true
    setRect('laser' + i, W_LASERS[i], l.x, l.y, l.w, l.h)
  }
  // coins
  for (let i = 0; i < MAX_COIN; i++) {
    const c = coins[i]
    if (!inGame || !c) { if (ui.coins[i]) { ui.coins[i] = false; parkRect('coin' + i, W_COINS[i]) } continue }
    ui.coins[i] = true
    const s = c.sun ? 18 : 14
    setRect('coin' + i, W_COINS[i], c.x - s / 2, c.y - s / 2, s, s, c.sun ? 0xf59e0b : 0xfde047, Math.round(s / 2))
  }
  // items
  for (let i = 0; i < MAX_ITEM; i++) {
    const it = items[i]
    if (!inGame || !it) { if (ui.items[i]) { ui.items[i] = false; parkRect('item' + i, W_ITEMS[i]) } continue }
    ui.items[i] = true
    setRect('item' + i, W_ITEMS[i], it.x - 13, it.y - 13, 26, 26, it.type === 'heart' ? 0xec4899 : 0xef4444, 13)
  }
  // takeshis
  for (let i = 0; i < MAX_TAKESHI; i++) {
    const t = takeshis[i]
    if (!inGame || !t) { if (ui.takeshis[i]) { ui.takeshis[i] = false; parkImg('takeshi' + i, W_TAKESHIS[i], 'image/p_takeshi.png', 38, 50) } continue }
    ui.takeshis[i] = true
    setImg('takeshi' + i, W_TAKESHIS[i], t.x, t.y, 38, 50, 'image/p_takeshi.png')
  }
  // bolts
  for (let i = 0; i < MAX_BOLT; i++) {
    const b = bolts[i]
    const vis = inGame && b && !(b.warn > 0 && Math.floor(b.warn / 5) % 2 !== 0)
    if (!vis) { if (ui.bolts[i]) { ui.bolts[i] = false; parkRect('bolt' + i, W_BOLTS[i]) } continue }
    ui.bolts[i] = true
    if (b.warn > 0) setRect('bolt' + i, W_BOLTS[i], b.x - 2, 0, 4, WATER_Y, 0xfacc15)
    else setRect('bolt' + i, W_BOLTS[i], b.x - 5, 0, 10, WATER_Y, 0xfef08a)
  }
  // drops
  const curW = wInfo.id
  const showDrops = inGame && (curW === 'rain' || curW === 'thunder' || curW === 'snow')
  if (!showDrops) {
    if (ui.dropsOn) { ui.dropsOn = false; for (let i = 0; i < 8; i++) parkRect('drop' + i, W_DROPS[i]) }
  } else {
    const dropsWasOn = ui.dropsOn
    ui.dropsOn = true
    // rain/snow is the heaviest load: 8 drops, refreshed every other render
    if (!dropsWasOn || renderCount % 2 === 0) {
      for (let i = 0; i < 8; i++) {
        const d = drops[i]
        if (curW === 'snow') setRect('drop' + i, W_DROPS[i], d.x, d.y, 5, 5, 0xffffff)
        else setRect('drop' + i, W_DROPS[i], d.x, d.y, 2, 10, 0xbae6fd)
      }
    }
  }

  // player
  if (inGame) {
    ui.playerOn = true
    setImg('player', W_PLAYER, player.x, player.y, player.w, player.h, CHAR_SRC[charId])
  } else if (ui.playerOn) {
    ui.playerOn = false
    parkImg('player', W_PLAYER, CHAR_SRC[charId], player.w, player.h)
  }

  // HUD
  if (inGame) {
    setRect('scorebg', W_SCORE_BG, 10, 66, 205, 34, 0x0f172a, 17)
    setRect('weatherbg', W_WEATHER_BG, 230, 66, 150, 34, 0x0f172a, 17)
  } else {
    parkRect('scorebg', W_SCORE_BG)
    parkRect('weatherbg', W_WEATHER_BG)
  }
  if (inGame) {
    const sTxt = 'SCORE ' + score
    if (ui.score !== sTxt) { ui.score = sTxt; setText(W_SCORE, sTxt); W_SCORE.setProperty(prop.VISIBLE, true) }
    if (ui.weather !== wInfo.name) { ui.weather = wInfo.name; setText(W_WEATHER, wInfo.name); W_WEATHER.setProperty(prop.VISIBLE, true) }
  } else if (ui.score !== '' || ui.weather !== '') {
    ui.score = ''; ui.weather = ''
    hide(W_SCORE); hide(W_WEATHER)
  }
  // banner
  const bOn = inGame && bannerTimer > 0
  if (bOn) {
    if (!ui.bannerOn || ui.bannerText !== bannerText) {
      ui.bannerOn = true; ui.bannerText = bannerText
      setText(W_BANNER, bannerText)
      setRect('bannerbg', W_BANNER_BG, 45, 104, 300, 40, 0x0f172a, 20)
      W_BANNER.setProperty(prop.VISIBLE, true)
    }
  } else if (ui.bannerOn) {
    ui.bannerOn = false
    parkRect('bannerbg', W_BANNER_BG); hide(W_BANNER)
  }
  // hearts (lives) pips under the score
  if (inGame) {
    if (ui.lives !== hearts) {
      ui.lives = hearts
      for (let i = 0; i < 3; i++) {
        if (i < hearts) setRect('life' + i, W_LIFE[i], 16 + i * 19, 106, 14, 14, 0xef4444, 7)
        else parkRect('life' + i, W_LIFE[i])
      }
    }
  } else if (ui.lives !== -1) {
    ui.lives = -1
    for (let i = 0; i < 3; i++) parkRect('life' + i, W_LIFE[i])
  }
  // float score popup
  const fOn = inGame && floatInfo.life > 0
  if (fOn) {
    const key = floatInfo.text + '@' + Math.round(floatInfo.x) + ',' + Math.round(floatInfo.y)
    if (!ui.floatOn || ui.floatKey !== key) {
      ui.floatOn = true; ui.floatKey = key
      W_FLOAT.setProperty(prop.MORE, { x: Math.round(floatInfo.x), y: Math.round(floatInfo.y), text: floatInfo.text, visible: true })
    }
  } else if (ui.floatOn) {
    ui.floatOn = false
    hide(W_FLOAT)
  }

  // title / game-over sections: only when state or character changed
  if (stateChanged || charChanged) {
    const isTitle = state === 'title'
    const isOver = state === 'over'
    if (isTitle) {
      setText(W_TITLE, L.title)
      setText(W_SUB, L.sub)
      setText(W_CHARNAME, CHAR_STATS[charId].name + '\n' + CHAR_STATS[charId].trait)
      setText(W_BEST, 'BEST ' + best)
      setText(W_START, L.start)
      setText(W_DEBUG, SW + 'x' + SH + ' L' + langCode)
      setImg('charimg', W_CHARIMG, (SW - CHAR_STATS[charId].tw) / 2, 148, CHAR_STATS[charId].tw, 140, TITLE_SRC[charId])
    }
    if (isOver) {
      setText(W_OVER_TITLE, L.overScore + score + L.overScoreSuffix)
      setText(W_OVER_SUB, overReason + '\n' + L.stats(runCoins, runTakeshi, runMaxCombo) + '\n' + (newBest ? L.newBest : L.bestIs + best + L.bestSuffix))
      setText(W_OVER_HINT, L.retry)
      setText(W_OVER_CHAR, L.changeChar)
      setRect('btn1', W_OVER_BTN1, 45, 292, 300, 44, 0xf59e0b, 22)
      setRect('btn2', W_OVER_BTN2, 45, 348, 300, 44, 0x0f172a, 22)
    } else {
      parkRect('btn1', W_OVER_BTN1)
      parkRect('btn2', W_OVER_BTN2)
    }
    W_TITLE.setProperty(prop.VISIBLE, isTitle)
    W_SUB.setProperty(prop.VISIBLE, isTitle)
    W_BEST.setProperty(prop.VISIBLE, isTitle)
    W_START.setProperty(prop.VISIBLE, isTitle)
    W_OVER_TITLE.setProperty(prop.VISIBLE, isOver)
    W_OVER_SUB.setProperty(prop.VISIBLE, isOver)
    W_OVER_HINT.setProperty(prop.VISIBLE, isOver)
    W_OVER_CHAR.setProperty(prop.VISIBLE, isOver)
    W_CHARNAME.setProperty(prop.VISIBLE, isTitle)
    W_DEBUG.setProperty(prop.VISIBLE, isTitle)
    if (!isTitle) parkImg('charimg', W_CHARIMG, TITLE_SRC[charId], CHAR_STATS[charId].tw, 140)
    ui.state = state
    ui.charId = charId
  }
}
