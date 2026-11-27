/**
 * 把 theme.css 前缀化后内联进 client.js。
 *
 * 皮肤要能「关掉」，所以每条规则都挂到 html[data-win11='1'] 下面：
 *   body            → html[data-win11='1'] body
 *   body[a=b]       → html[data-win11='1'] body[a=b]
 *   *::-webkit-x    → html[data-win11='1'] *::-webkit-x
 *   @media (...)    → 保持原样，内部规则递归前缀
 *
 * theme.css 本身保持无前缀（preview.html 直接引用它做样张）。
 *
 *   node build.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const PREFIX = "html[data-win11='1']"

/** 给一条选择器加前缀（已是 html[...] 开头或 :root 变量块时跳过）。 */
function prefixSelector(selector) {
  const sel = selector.trim()
  if (sel === '') return sel
  if (sel.startsWith('@')) return sel
  if (/^html\[data-win11/.test(sel)) return sel
  if (/^:root\b/.test(sel)) return sel
  if (/^(from|to|\d+%)$/.test(sel)) return sel
  return `${PREFIX} ${sel}`
}

/** 深度感知的选择器前缀化：只处理「块开始前的那段选择器」。 */
function prefixCss(css) {
  let out = ''
  let buf = ''
  let depth = 0

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i]

    if (ch === '{') {
      const head = buf
      const isAtRule = head.trim().startsWith('@')
      if (isAtRule) {
        out += head + '{'
      } else if (depth === 0) {
        const parts = head.split(',')
        out += parts.map(prefixSelector).join(', ') + '{'
      } else {
        // 嵌套块（@media / @supports 内部）：同样前缀
        const parts = head.split(',')
        out += parts.map(prefixSelector).join(', ') + '{'
      }
      buf = ''
      depth += 1
      continue
    }

    if (ch === '}') {
      out += buf + '}'
      buf = ''
      depth = Math.max(0, depth - 1)
      continue
    }

    if (ch === ';' && depth === 0) {
      out += buf + ';'
      buf = ''
      continue
    }

    buf += ch
  }

  return out + buf
}

const rawCss = readFileSync(join(root, 'theme.css'), 'utf8')
// 注释单独保留（避免注释里出现 { } 干扰解析）
const comments = []
const stripped = rawCss.replace(/\/\*[\s\S]*?\*\//g, (m) => {
  comments.push(m)
  return `/*__c${comments.length - 1}__*/`
})

const prefixed = prefixCss(stripped).replace(/\/\*__c(\d+)__\*\//g, (_, idx) => comments[Number(idx)])

const template = readFileSync(join(root, 'client.template.js'), 'utf8')
if (!template.includes('__WIN11_CSS__')) throw new Error('client.template.js 缺少 __WIN11_CSS__ 占位符')

const out = template.replace('__WIN11_CSS__', JSON.stringify(prefixed))
writeFileSync(join(root, 'client.js'), out, 'utf8')
writeFileSync(join(root, '_prefixed.css'), prefixed, 'utf8')

const ruleCount = (prefixed.match(/\{/g) || []).length
console.log(`client.js 已生成：${out.length} 字节（CSS ${prefixed.length} 字节，${ruleCount} 个块）`)
console.log(`前缀命中：${(prefixed.match(/html\[data-win11='1'\]/g) || []).length} 处`)
