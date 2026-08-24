// docx → HTML 转换器：保留表格（含合并单元格）、文字高亮、字体颜色、加粗/斜体/下划线/删除线、
// 标题层级、对齐方式、列表缩进。直接解析 word/document.xml，比 mammoth 保真度更高。
import JSZip from 'jszip'

const HL_COLORS = {
  yellow: '#ffe066', green: '#9be29b', cyan: '#9bd9e2', magenta: '#f0a8d8', blue: '#a8c8f0',
  red: '#f2a9a9', darkYellow: '#d4b106', lightGray: '#e2e2e2', darkGray: '#b8b8b8',
  black: '#4d4d4d', white: '#ffffff', darkBlue: '#8ea9db', darkCyan: '#8ab8be',
  darkGreen: '#a9c99e', darkMagenta: '#c591c0', darkRed: '#cf8b8b',
}

function decodeXml(s) {
  return s
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&')
}

const attr = (xml, tag, name = 'val') => {
  const m = xml.match(new RegExp(`<w:${tag}[^>]*w:${name}="([^"]+)"`))
  return m ? m[1] : null
}
const hasTag = (xml, tag) => new RegExp(`<w:${tag}[ />]`).test(xml)

// ---------- run（文本片段） ----------
function runHtml(runXml) {
  const rPr = runXml.match(/<w:rPr>[\s\S]*?<\/w:rPr>/)?.[0] || ''
  let pieces = []
  for (const m of runXml.matchAll(/<w:(t|br|tab)\b([^>]*)(?:\/>|>([\s\S]*?)<\/w:\1>)/g)) {
    if (m[1] === 'br') pieces.push('<br/>')
    else if (m[1] === 'tab') pieces.push('&nbsp;&nbsp;&nbsp;&nbsp;')
    else pieces.push(decodeXml(m[3] || ''))
  }
  let text = pieces.join('')
  if (!text) return ''
  // 特殊符号（如 Wingdings 项目符号）
  if (rPr && /w:ascii="Wingdings"/i.test(rPr)) return /F0B7|F0A7|F0B7/.test(text) ? '&#8226; ' : ''
  const style = []
  if (rPr) {
    const hl = attr(rPr, 'highlight')
    if (hl && HL_COLORS[hl]) style.push(`background-color:${HL_COLORS[hl]};padding:0 2px;border-radius:2px`)
    const shd = attr(rPr, 'shd', 'fill')
    if (!hl && shd && shd !== 'auto' && /^[0-9a-fA-F]{6}$/.test(shd)) style.push(`background-color:#${shd}`)
    const color = attr(rPr, 'color')
    if (color && color !== 'auto' && /^[0-9a-fA-F]{6}$/.test(color)) style.push(`color:#${color}`)
    if (hasTag(rPr, 'u')) style.push('text-decoration:underline')
    if (hasTag(rPr, 'strike')) style.push('text-decoration:line-through')
    if (hasTag(rPr, 'sz')) { const sz = attr(rPr, 'sz'); if (sz) style.push(`font-size:${Math.round(Number(sz) / 2)}pt`) }
  }
  if (style.length) text = `<span style="${style.join(';')}">${text}</span>`
  if (rPr && hasTag(rPr, 'b')) text = `<strong>${text}</strong>`
  if (rPr && hasTag(rPr, 'i')) text = `<em>${text}</em>`
  return text
}

// ---------- 段落 ----------
function paraHtml(pXml) {
  const pPr = pXml.match(/<w:pPr>[\s\S]*?<\/w:pPr>/)?.[0] || ''
  let inner = ''
  for (const m of pXml.matchAll(/<w:r(?:\s[^>]*)?>[\s\S]*?<\/w:r>|<w:r\s*\/>/g)) inner += runHtml(m[0])
  const jc = attr(pPr, 'jc') // left/center/right/both
  const align = jc === 'center' ? 'center' : jc === 'right' ? 'right' : jc === 'both' ? 'justify' : null
  const style = []
  if (align) style.push(`text-align:${align}`)
  if (hasTag(pPr, 'numPr') || /w:ascii="Wingdings"/i.test(pXml)) style.push('margin-left:1.6em;list-style:none')
  const styleAttr = style.length ? ` style="${style.join(';')}"` : ''
  // 标题：pStyle 形如 Heading1 / Heading 1 / 1 / 标题 1
  const pStyle = attr(pPr, 'pStyle') || ''
  const hm = /^(?:heading\s*|-)?([1-6])$|^heading\s*([1-6])/i.exec(pStyle.trim())
  if (hm) { const lv = hm[1] || hm[2]; return `<h${lv}${styleAttr}>${inner || '&nbsp;'}</h${lv}>` }
  if (pStyle === 'Title') return `<h1${styleAttr}>${inner || '&nbsp;'}</h1>`
  if (!inner.trim()) return '<p style="min-height:1em"></p>'
  return `<p${styleAttr}>${inner}</p>`
}

// ---------- 表格 ----------
function cellInner(cellXml) {
  let inner = ''
  const body = cellXml.replace(/<w:tcPr>[\s\S]*?<\/w:tcPr>/, '')
  body.replace(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>|<w:p\s*\/>/g, (m) => {
    if (m.startsWith('<w:tbl>')) { inner += tblHtml(m); return m }
    inner += paraHtml(m); return m
  })
  return inner.trim() ? inner : '&nbsp;'
}

function tblHtml(tblXml) {
  // 1. 解析所有行/单元格（记录跨列与垂直合并标记）
  const rows = []
  for (const tr of tblXml.matchAll(/<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/g)) {
    const cells = []
    for (const tc of tr[1].matchAll(/<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/g)) {
      const tcPr = tc[1].match(/<w:tcPr>[\s\S]*?<\/w:tcPr>/)?.[0] || ''
      cells.push({
        xml: tc[1], tcPr,
        span: Math.max(1, Number(attr(tcPr, 'gridSpan') || 1)),
        vRestart: /<w:vMerge[^>]*w:val="restart"/.test(tcPr),
        vCont: /<w:vMerge(?:\s[^>]*)?\/>/.test(tcPr) && !/<w:vMerge[^>]*w:val="restart"/.test(tcPr),
      })
    }
    rows.push(cells)
  }
  // 2. 计算垂直合并 restart 单元格的 rowspan（向下数连续的 continuation 单元格）
  const cellAt = (row, col) => {
    let c = 0
    for (const cell of rows[row]) { if (c === col) return cell; c += cell.span }
    return null
  }
  for (let r = 0; r < rows.length; r++) {
    let col = 0
    for (const c of rows[r]) {
      if (c.vRestart) {
        let rowspan = 1
        for (let rr = r + 1; rr < rows.length; rr++) {
          const below = cellAt(rr, col)
          if (below && below.vCont) rowspan++
          else break
        }
        c.rowspan = rowspan
      }
      col += c.span
    }
  }
  // 3. 序列化
  let html = '<table>'
  for (const row of rows) {
    html += '<tr>'
    for (const c of row) {
      if (c.vCont) continue // 合并的延续单元格不渲染
      let attrs = ''
      if (c.span > 1) attrs += ` colspan="${c.span}"`
      if (c.rowspan > 1) attrs += ` rowspan="${c.rowspan}"`
      const shd = attr(c.tcPr, 'shd', 'fill')
      const cellStyle = shd && shd !== 'auto' && /^[0-9a-fA-F]{6}$/.test(shd) ? ` style="background-color:#${shd}"` : ''
      html += `<td${attrs}${cellStyle}>${cellInner(c.xml)}</td>`
    }
    html += '</tr>'
  }
  return html + '</table>'
}

export async function docxToHtml(filePath, fs) {
  const data = fs.readFileSync(filePath)
  const zip = await JSZip.loadAsync(data)
  const xml = await zip.file('word/document.xml').async('string')
  let html = ''
  xml.replace(/<w:tbl>[\s\S]*?<\/w:tbl>|<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>|<w:p\s*\/>/g, (m) => {
    html += m.startsWith('<w:tbl>') ? tblHtml(m) : paraHtml(m)
    return m
  })
  if (!html.trim()) throw new Error('空文档')
  return html
}
