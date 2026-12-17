/* Diced media: a full YouTube how-to video for every game, loaded only when the guest taps it.
   Order matches the games array in index.html. Uses youtube-nocookie.com, so nothing is sent to YouTube until the tap.
   Swap an id here to change a video. y = video id, c = channel, t = length, n = note when the video is for a similar game. */
(() => {
'use strict'
const M = [{"y": "UUCe1ilichA", "c": "Triple S Games", "t": "2:25", "n": ""}, {"y": "bgp-bIwTQgA", "c": "Banter Toys & Collectibles", "t": "1:18", "n": "Related game: What Do You Meme? • caption matching"}, {"y": "193R2h2M3Yk", "c": "Triple S Games", "t": "5:36", "n": ""}, {"y": "_hV4EyZUNGg", "c": "Triple S Games", "t": "1:50", "n": ""}, {"y": "q0qpQ8doUp8", "c": "Triple S Games", "t": "1:53", "n": ""}, {"y": "RwF9D9nHuk4", "c": "Prague Golf & Games", "t": "3:44", "n": ""}, {"y": "ZYgX9dB0Zm4", "c": "Board Game Tutorials", "t": "9:51", "n": ""}, {"y": "8Yj0Y3GKE40", "c": "Gather Together Games", "t": "8:47", "n": ""}, {"y": "mGuYHXfgDxY", "c": "Chess Talk", "t": "11:26", "n": "Standard chess rules • magnetic set shown as an example"}, {"y": "VoTJU3YU_Aw", "c": "Triple S Games", "t": "3:45", "n": ""}, {"y": "kVs39FYLQ3Q", "c": "Tabletop Duo", "t": "7:45", "n": ""}, {"y": "BldNIlw_Y_o", "c": "Triple S Games", "t": "9:09", "n": ""}, {"y": "ylZBRUJi3UQ", "c": "Triple S Games", "t": "0:20", "n": "Standard Connect 4 rules for the travel board"}, {"y": "dtFDOLp7Ixs", "c": "Board Game Network", "t": "11:07", "n": ""}, {"y": "PRwQ7JqCFuM", "c": "Gouda Games India", "t": "0:37", "n": "Publisher preview • spoken language unconfirmed"}, {"y": "Qi4MoW6NuaQ", "c": "Triple S Games", "t": "2:26", "n": ""}, {"y": "XVZrZT_WBC0", "c": "Cards and Boards (Game Review)", "t": "6:24", "n": "English review with gameplay • adult party game"}, {"y": "35tKd_fMqrU", "c": "Board Game House", "t": "2:46", "n": ""}, {"y": "O3BDwMx3FpE", "c": "Triple S Games", "t": "3:12", "n": "Original rules • check the Party Pack setup for your group"}, {"y": "DR0ANDtozxs", "c": "Triple S Games", "t": "4:28", "n": ""}, {"y": "emL0VvBnaMQ", "c": "Triple S Games", "t": "3:34", "n": ""}, {"y": "5857Sd4fdIc", "c": "Boardgaimz", "t": "1:27", "n": ""}, {"y": "ja8xxLCAeIg", "c": "Legendary Tactics", "t": "7:19", "n": ""}, {"y": "HqVI1YX0wcQ", "c": "Triple S Games", "t": "1:08", "n": ""}, {"y": "EiyMA26q9U8", "c": "subtrendy", "t": "7:47", "n": ""}, {"y": "lns9TeKVebY", "c": "Mr.Animate", "t": "5:46", "n": "Webby’s reversible board also includes Snakes and Ladders."}, {"y": "dvHqVyxdWYU", "c": "Triple S Games", "t": "5:40", "n": ""}, {"y": "XCsF91GEx3M", "c": "Triple S Games", "t": "1:44", "n": ""}, {"y": "xDnYEOsjZnM", "c": "Triple S Games", "t": "3:18", "n": ""}, {"y": "5YPSfaEGTQ0", "c": "wikiHow", "t": "1:47", "n": "Related game: Charades • acting and guessing only"}, {"y": "KyIjEqBFvQo", "c": "Shanat’s RealmO'Games", "t": "3:55", "n": "Picture-pun edition • check the logo on your copy"}, {"y": "E1AOxkenWk0", "c": "SPIELREGELN TV", "t": "6:56", "n": ""}, {"y": "ywVzrPk6h74", "c": "Secret Hitler", "t": "4:22", "n": ""}, {"y": "c32cx-oZux8", "c": "Triple S Games", "t": "2:56", "n": ""}, {"y": "SxQkMRUvCJ8", "c": "Watch It Played", "t": "12:58", "n": ""}, {"y": "ykDZTqUt4-k", "c": "Boardgaimz", "t": "2:22", "n": ""}, {"y": "dJ-dMNzSBNI", "c": "Triple S Games", "t": "1:35", "n": "Webby’s reversible board also includes Ludo."}, {"y": "RwF9D9nHuk4", "c": "Prague Golf & Games", "t": "3:44", "n": "Related game: Cards Against Humanity • adult humour"}, {"y": "kCDWbL86JJM", "c": "GameRules Studio", "t": "4:33", "n": ""}, {"y": "rue8-jvbc9I", "c": "Watch It Played", "t": "9:03", "n": ""}, {"y": "vkBMxDgteFg", "c": "Triple S Games", "t": "3:30", "n": ""}, {"y": "4QeA4nrcQV0", "c": "Triple S Games", "t": "2:13", "n": ""}, {"y": "oihdM_Rj44g", "c": "Triple S Games", "t": "2:25", "n": ""}, {"y": "ExAzxOQoMNc", "c": "Games Made Easy", "t": "21:22", "n": ""}, {"y": "3IEEUcG0nSo", "c": "Big Potato Games", "t": "2:31", "n": ""}, {"y": "3ntNilTsGog", "c": "Triple S Games", "t": "4:17", "n": ""}, {"y": "46MhYq2e540", "c": "Triple S Games", "t": "1:57", "n": "Same title • the rules and packaging may differ by edition"}, {"y": "yPWqKkMKz3E", "c": "Board Game QuickStart", "t": "7:11", "n": ""}, {"y": "4tuKq_-J1rk", "c": "GameRules Studio", "t": "4:16", "n": ""}, {"y": "3z4AZ2Hurrs", "c": "Triple S Games", "t": "2:26", "n": ""}, {"y": "MR_ughqNorg", "c": "Meeple University", "t": "7:50", "n": ""}, {"y": "bgp-bIwTQgA", "c": "Banter Toys & Collectibles", "t": "1:18", "n": ""}, {"y": "5857Sd4fdIc", "c": "Boardgaimz", "t": "1:27", "n": "Related game: Incohearent • saying nonsense phrases aloud"}]

const el = (tag, props, ...kids) => {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'class') e.className = v
    else if (k === 'text') e.textContent = v
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v)
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k))
  return e
}

function box(i) {
  const m = M[i]
  const wrap = el('div', { class: 'yt-box' })
  const open = el('button', { class: 'pill yt-btn', type: 'button' }, el('span', { class: 'yt-play', 'aria-hidden': 'true', text: '▶' }), 'Full video on YouTube · ' + m.t)
  open.addEventListener('click', () => {
    const detail = document.getElementById('detail')
    detail.querySelector('video')?.pause()
    const frame = el('iframe', {
      class: 'yt-frame', title: 'How to play ' + games[i][0] + ' (YouTube)',
      src: 'https://www.youtube-nocookie.com/embed/' + m.y + '?rel=0&playsinline=1&autoplay=1',
      allow: 'accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen',
      referrerpolicy: 'strict-origin-when-cross-origin', allowfullscreen: true, loading: 'lazy'
    })
    open.replaceWith(frame)
  })
  wrap.append(open)
  const meta = el('small', { class: 'yt-meta' }, m.c + ' · ' + m.t, m.n ? el('em', { text: m.n }) : null)
  wrap.append(meta, el('a', { class: 'yt-out', href: 'https://www.youtube.com/watch?v=' + m.y, target: '_blank', rel: 'noopener noreferrer', text: 'Open on YouTube ↗' }))
  return wrap
}

const baseShow = window.show
window.show = function (i, random) {
  baseShow(i, random)
  const w = document.getElementById('watch')
  if (w && M[i]) w.after(box(i))
}
// stop a playing YouTube video when the popup closes
const detail = document.getElementById('detail')
const stopVideo = () => { if (!detail.open) detail.querySelectorAll('.yt-frame').forEach(f => f.remove()) }
detail.addEventListener('close', stopVideo)
new MutationObserver(stopVideo).observe(detail, { attributes: true, attributeFilter: ['open'] })
})()
