/**
 * dsh-win11-theme — 宿主侧。
 *
 * 皮肤走「宿主注入样式表」这条路：钩住 webserver 的 index-inject 钩子，把 theme.css
 * 作为一条 <style> 塞进每次返回的 index HTML，所以首帧就是 Win11 的样子，
 * 不依赖客户端 bundle 的加载时序，也不用改任何 React 组件。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-win11-theme'

const HERE = dirname(fileURLToPath(import.meta.url))

function loadThemeCss() {
  try {
    return readFileSync(join(HERE, 'theme.css'), 'utf8')
  } catch {
    return ''
  }
}

export function apply(ctx, config = {}) {
  if (config.enabled === false) return
  const css = loadThemeCss()
  if (css === '') return

  ctx.on('webserver/index-inject', (table) => {
    table.push({ kind: 'style', text: css })
  }, { prepend: true })
}
