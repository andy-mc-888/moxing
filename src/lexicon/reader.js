const byId = id => document.getElementById(id)
const search = byId('search'), group = byId('group'), results = byId('results')
const reader = byId('reader'), entry = byId('entry')
const kinds = ['全部', '通用', '游戏', '典籍', '提案']
const names = {通用:'通用名物', 游戏:'游戏设定', 典籍:'典籍原型', 提案:'创作提案'}
const normalize = text => text.normalize('NFKC').trim().toLowerCase()
let kind = '全部', current, matches
const index = new Map(entries.map(e => [e, {
  title:normalize(e.term), aliases:e.aliases.map(normalize),
  body:normalize([e.term,...e.aliases,e.group,e.meaning,e.art,e.lineSpeaker,e.lineRole,e.line,e.lineKind,e.basis].join(' '))
}]))

function tag(parent, type, text, className) {
  const node = document.createElement(type)
  if (text) node.textContent = text
  if (className) node.className = className
  parent.append(node)
  return node
}
function action(parent, text, run, cls) {
  const b = tag(parent, 'button', text, cls)
  b.onclick = run
  return b
}

function updateGroups() {
  const previous = group.value
  group.replaceChildren(new Option('全部分类', ''))
  const groups = new Set(entries.filter(e => kind === '全部' || e.kind === kind).map(e => e.group))
  for (const name of groups) group.add(new Option(name,name))
  group.value = groups.has(previous) ? previous : ''
  for (const b of byId('filters').children) b.setAttribute('aria-pressed', b.textContent === kind)
}

function filter(selectFirst = true) {
  const query = normalize(search.value), words = query.split(/\s+/)
  function rank(item) {
    if (item.title === query) return 0
    if (item.aliases.includes(query)) return 1
    if (item.title.startsWith(query)) return 2
    if (item.title.includes(query)) return 3
    return item.aliases.some(a => a.includes(query)) ? 4 : 5
  }
  matches = entries.filter(e => (kind === '全部' || e.kind === kind) &&
    (!group.value || group.value === e.group) && words.every(w => index.get(e).body.includes(w)))
  if (query) {
    const scores = new Map(matches.map(e => [e,rank(index.get(e))]))
    matches.sort((a,b) => scores.get(a) - scores.get(b))
  }
  results.replaceChildren()
  results.scrollTop = 0
  byId('count').textContent = matches.length.toLocaleString('zh-CN') + ' 条'
  if (!matches.length) {
    tag(results, 'p', '没有匹配的词条')
    action(results, '清除筛选', resetSearch, 'reset')
    entry.replaceChildren()
    tag(entry, 'p', '可以换个叫法试试，例如“剑柄末端”或“驾驶舱盖”。')
    current = undefined
    history.replaceState(null, '', location.href.split('#')[0])
    return
  }
  const fragment = document.createDocumentFragment()
  for (const e of matches) {
    const link = tag(fragment, 'a', '', 'row')
    link.href = hash(e)
    tag(link,'strong',e.term)
    tag(link,'small',e.group)
  }
  results.append(fragment)
  if (selectFirst) show(matches[0])
}
function resetSearch() {
  kind = '全部'
  group.value = search.value = ''
  updateGroups()
  filter()
}
function hash(e) {
  return '#' + encodeURIComponent(e.term) + '~' + encodeURIComponent(e.kind)
}
function followLink() {
  const [term, type] = decodeURIComponent(location.hash.slice(1)).split('~')
  const e = entries.find(e => e.term === term && (!type || e.kind === type)) || matches[0]
  if (!e) return
  if (!matches.includes(e)) {
    kind = '全部'
    group.value = search.value = ''
    updateGroups()
    filter(false)
  }
  show(e)
}

async function copy(button, value) {
  const before = button.textContent
  let ok = false
  try {
    await navigator.clipboard.writeText(value)
    ok = true
  } catch {
    const box = tag(document.body, 'textarea', '', 'clipboard')
    box.value = value
    box.select()
    ok = document.execCommand('copy')
    box.remove()
    button.focus({preventScroll:true})
  }
  button.textContent = ok ? '已复制' : '请选中文本复制'
  button.disabled = true
  setTimeout(() => {button.textContent = before; button.disabled = false}, 1300)
}
function section(title, value, label) {
  const area = tag(entry, 'section', '', 'detail')
  const h = tag(area, 'h2', title)
  action(h, label, event => copy(event.currentTarget, value), 'copy')
  tag(area, 'p', value)
}
function refs(title, ids) {
  if (!ids.length) return
  const area = tag(entry, 'section', '', 'sources')
  tag(area, 'h2', title)
  for (const id of ids) {
    const {title,url} = sources[id]
    const internet = /^https?:/.test(url)
    const link = tag(area,'a',title + ' ↗')
    link.href = internet ? url : '../' + url
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    if (!internet) tag(link,'code',url)
  }
}

function show(e) {
  current = e
  const active = results.children[matches.indexOf(e)]
  results.querySelector('[aria-current]')?.removeAttribute('aria-current')
  active.setAttribute('aria-current','true')
  const offset = active.offsetTop - results.scrollTop
  if (offset < 0 || offset + active.offsetHeight > results.clientHeight) {
    results.scrollTop = active.offsetTop - results.clientHeight / 2
  }
  if (location.hash !== hash(e)) history.replaceState(null, '', hash(e))
  document.title = e.term + ' · 墨行名物录'
  entry.replaceChildren()
  reader.scrollTop = 0
  const head = tag(entry,'div','','meta')
  tag(head,'span',names[e.kind],'stamp')
  tag(head,'span',e.group)
  if (e.basis === '创作释义') tag(head,'span','创作释义')
  const sourceType = names[e.kind] + (e.basis === '创作释义' ? ' · 创作释义' : '')
  const copyText = [e.term + '（' + sourceType + '）',e.meaning]
  if (e.aliases.length) copyText.push('相关叫法　' + e.aliases.join('、'))
  if (e.art) copyText.push('画法与应用　' + e.art)
  const lineTitle = e.lineKind === '原句' ? ['游戏原句',e.lineSpeaker || e.lineRole].filter(Boolean).join(' · ') : '文案示例'
  if (e.line) copyText.push(lineTitle + '　' + e.line)
  if (e.refs.length) copyText.push(...e.refs.map(id => sources[id].title + '　' + sources[id].url))
  action(head,'复制词条',event => copy(event.currentTarget, copyText.join('\n')), 'copy')
  const title = tag(entry,'div','','heading')
  tag(title,'h1',e.term)
  for (const other of entries.filter(x => x.term === e.term && x !== e)) {
    tag(title,'a','另见' + names[other.kind] + ' →','other').href = hash(other)
  }
  if (e.aliases.length) tag(entry,'p',e.aliases.join('　·　'),'aliases')
  tag(entry,'p',e.meaning,'meaning')
  if (e.picture) {
    const picture = action(entry, '', () => {
      byId('large').src = pictures[e.picture]
      byId('large').alt = e.term
      byId('original').href = '../' + e.picture
      byId('zoom').showModal()
    }, 'picture')
    const img = tag(picture,'img')
    img.src = pictures[e.picture]
    img.alt = e.term + ' · 查看配图'
  } else if (diagrams[e.group]) diagram(e)
  if (e.art) section('画法与应用',e.art,'复制画法')
  if (e.line) section(lineTitle,e.line,'复制文案')
  refs('出处',e.refs)
  refs('延伸参考',e.related)
}

// 标线从物件的坐标引出，标签直接跳到对应条目。
const diagrams = {
  '剑与剑装': {
    caption: '双刃剑 · 宽面朝上',
    shapes: `<path fill="#cadbd9" d="M221 68 L545 71 Q588 72 640 85 Q588 98 545 99 L221 102Z"/>
      <path fill="#789397" d="M222 85H640Q588 98 545 99L222 102Z"/>
      <path stroke="#fff9e9" stroke-width="2" d="M221 85H631"/>
      <path fill="#6b4036" d="M119 75H204V95H119Z"/>
      <path fill="url(#wrap)" d="M123 75H201V95H123Z" stroke="none"/>
      <path fill="#c5a15b" d="M196 62L206 58L224 69L224 101L206 112L196 108L201 95V75Z"/>
      <path stroke="#a03320" stroke-width="5" d="M108 86Q89 71 77 87" fill="none"/>
      <path fill="#b63a27" stroke="#8d3327" d="M80 81Q49 79 19 101Q53 94 81 93Z"/>
      <circle cx="81" cy="87" r="6" fill="#c38743"/>
      <path fill="#d3a864" d="M101 67Q114 63 124 74V96Q114 107 101 103Z"/>`,
    labels: [['剑穗',53,90,51,133],['剑首',109,74,96,24],['剑柄',159,89,151,133],
      ['剑格',211,71,216,24],['剑脊',333,85,311,133],['剑身',402,76,402,24],['剑刃',495,99,482,133],['剑尖',630,85,598,24]]
  },
  '毛笔形制与笔毫': {
    caption: '御笔 · 笔杆朝前，笔锋在后',
    shapes: `<path fill="#283c3a" d="M192 70H614V100H192Z"/>
      <path d="M230 76H610" stroke="#809892" stroke-width="2"/>
      <path fill="#88b8aa" d="M614 70H622Q639 70 639 85Q639 100 622 100H614Z"/>
      <path fill="#e1b571" d="M608 69H615V101H608Z"/>
      <path fill="url(#ink)" d="M19 85C71 84 99 49 176 61V109C99 121 71 86 19 85Z"/>
      <path fill="none" stroke="#635e50" d="M24 85Q119 61 168 67M34 85Q117 102 167 99M71 86L163 82"/>
      <path fill="#bd9656" d="M168 58Q204 65 218 68V102Q204 105 168 112Z"/>
      <path fill="#e1b571" d="M167 58H175V112H167ZM212 67H222V103H212Z"/>`,
    labels: [['笔锋',26,85,45,24],['笔腹',104,92,89,133],['笔毫',115,71,135,24],
      ['笔根',163,99,177,133],['笔斗',190,71,235,24],['笔杆',383,91,383,133],['尾塞',627,83,593,24]]
  },
  '战机与飞行器': {
    caption: '战机侧视 · 分体式座舱盖闭合状态',
    shapes: `<path fill="#cecabc" d="M419 68L532 30H568L543 79Z"/>
      <path fill="#a62d1d" stroke="none" d="M497 49L561 39L558 45L487 55Z"/>
      <path fill="#44423d" d="M558 79L610 82L623 86V97L610 101L558 102Z"/>
      <path fill="#e7e4d8" d="M18 96Q100 79 150 76Q204 60 289 66L476 65L585 76L589 101L408 104L279 112L208 110L170 105L93 103Z"/>
      <path fill="#526b71" d="M131 78Q170 50 207 50Q247 48 282 66L211 69Z"/>
      <path d="M184 53L198 70" stroke="#fdf3d8" stroke-width="4"/>
      <path fill="#b13323" stroke="none" d="M112 89L198 77L303 71L370 74L258 78L186 85Z"/>
      <path fill="#92a09d" d="M248 88L351 82L395 105L262 110Z"/>
      <path fill="#243636" d="M248 88L281 88L293 106L262 110Z"/>
      <path fill="#fbf5e8" d="M312 89L455 80L584 97L450 95Z"/>
      <path fill="#c3c6bd" d="M546 83L596 80L641 89L594 90Z"/>`,
    labels: [['机鼻',60,93,61,133],['风挡',165,67,132,24],['座舱盖',221,58,243,24],
      ['进气口',270,98,229,133],['机身',335,73,345,24],['机翼',433,89,407,133],
      ['垂直尾翼',516,56,467,18],['喷口',612,96,583,133]]
  }
}
function diagram(e) {
  const {caption, shapes, labels} = diagrams[e.group]
  const figure = tag(entry, 'figure')
  figure.innerHTML = `<svg viewBox="0 0 660 155" role="group" aria-label="${caption}">
    <defs>
      <linearGradient id="ink"><stop stop-color="#0c1c1a"/><stop offset=".34" stop-color="#393d38"/><stop offset=".63" stop-color="#ecdfc9"/><stop offset="1" stop-color="#faf1de"/></linearGradient>
      <pattern id="wrap" width="10" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
        <path d="M0 0V18" stroke="#b88e52" stroke-width="3"/>
      </pattern>
    </defs>
    <g stroke="#403325" stroke-linejoin="round" stroke-width="1.5">${shapes}</g>
    ${labels.map(([term,x,y,lx,ly]) => `
      <a href="#${term}" ${term === e.term ? 'aria-current="true"' : ''}>
        <path d="M${x} ${y} L${lx} ${ly + (ly < y ? 16 : -12)}" stroke="currentColor" opacity=".78"/>
        <circle cx="${x}" cy="${y}" r="3" fill="currentColor" stroke="#fffbef"/>
        <text x="${lx}" y="${ly+8}" text-anchor="middle" fill="currentColor">${term}</text>
      </a>`).join('')}
    </svg>`
  tag(figure,'figcaption',caption + '　·　点部位名称查词')
}
for (const name of kinds) {
  action(byId('filters'),name,() => {
    kind = name
    group.value = ''
    updateGroups()
    filter()
  })
}
search.oninput = () => filter()
group.onchange = () => filter()
window.onhashchange = followLink
document.addEventListener('keydown', event => {
  if (byId('zoom').open || event.isComposing) return
  if (event.key === '/' && document.activeElement !== search) {
    event.preventDefault()
    search.select()
  }
  if (document.activeElement !== search || !matches.length || !['ArrowUp','ArrowDown'].includes(event.key)) return
  event.preventDefault()
  const next = matches.indexOf(current) + (event.key === 'ArrowDown' ? 1 : -1)
  if (matches[next]) show(matches[next])
})
byId('close').onclick = () => byId('zoom').close()
byId('zoom').onclick = event => {if (event.target === byId('zoom')) byId('zoom').close()}
updateGroups()
filter(false)
followLink()
