/**
 * dsh-win11-theme — 浏览器侧（client bundle）。
 *
 * 目标：把 Win11 (Fluent) 皮肤做成「可切换」的，而不是一开机就写死。
 * - 样式表按需插入/移除（html[data-win11='1'] 前缀控制）
 * - 设置 → 通用 → 「Win11 皮肤」一行原生 Switch（primitives 的 Switch）
 * - 侧栏底部同时给一个快捷圆形按钮（和手机远控那个并列），点一下也能切
 */
window.__ModuleLoader__.load({
  id: 'dsh-win11-theme',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement

    const KEY = 'dsh.win11.skin'
    const STYLE_SELECTOR = 'style[data-plugin-css="dsh-win11-theme/ui.css"]'

    /* @css:theme.css */
    const CSS = __WIN11_CSS__
    /* @endcss */

    function isOn() {
      try {
        const raw = localStorage.getItem(KEY)
        if (raw === '1') return true
        if (raw === '0') return false
        // 首次安装：跟随一次系统，Windows 用户默认打开
        return /Windows/i.test(navigator.userAgent || '')
      } catch {
        return false
      }
    }

    function apply(on) {
      if (typeof document === 'undefined') return
      document.documentElement.dataset.win11 = on ? '1' : ''
      const existing = document.querySelector(STYLE_SELECTOR)
      if (on && !existing) {
        const tag = document.createElement('style')
        tag.dataset.plugin = 'dsh-win11-theme'
        tag.dataset.pluginCss = 'dsh-win11-theme/ui.css'
        tag.textContent = CSS
        document.head.appendChild(tag)
      } else if (!on && existing) {
        existing.remove()
      }
    }

    const listeners = new Set()
    let state = isOn()
    apply(state)

    function setSkin(next) {
      state = Boolean(next)
      try { localStorage.setItem(KEY, state ? '1' : '0') } catch { /* ignore */ }
      apply(state)
      for (const fn of listeners) {
        try { fn(state) } catch { /* one bad listener must not block others */ }
      }
    }

    /**
     * 换肤用圆形扩散（学「无界工作台」）：View Transitions 快照 + clip-path circle，
     * 从被点的按钮位置把新皮肤「画」出来。不支持 VT（老 Electron）或系统要求减少
     * 动态效果时直接瞬切。
     */
    function setSkinWithReveal(next, originEl) {
      const reduced = typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (typeof document.startViewTransition !== 'function' || reduced) {
        setSkin(next)
        return
      }
      const rect = originEl && typeof originEl.getBoundingClientRect === 'function'
        ? originEl.getBoundingClientRect()
        : null
      const x = rect && rect.width > 0 ? rect.left + rect.width / 2 : window.innerWidth / 2
      const y = rect && rect.height > 0 ? rect.top + rect.height / 2 : window.innerHeight / 2
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      ) + 8
      const transition = document.startViewTransition(() => setSkin(next))
      try {
        transition.ready.then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
            { duration: 520, easing: 'cubic-bezier(0.2, 0, 0, 1)', pseudoElement: '::view-transition-new(root)' },
          )
        }).catch(() => {})
      } catch { /* ready 被打断时忽略 */ }
    }

    function useSkin() {
      const [on, setOn] = React.useState(state)
      React.useEffect(() => {
        listeners.add(setOn)
        setOn(state)
        return () => listeners.delete(setOn)
      }, [])
      return [on, setSkin]
    }

    /* ── 设置 → 通用：一行原生开关 ─────────────────────────────── */
    function SkinSettingsRow() {
      const [on, toggle] = useSkin()
      return h('div', { className: 'dsh-win11-settings-row' }, [
        h('div', { key: 'copy', className: 'dsh-win11-settings-copy' }, [
          h('div', { key: 'title', className: 'dsh-win11-settings-title' }, 'Win11 皮肤'),
          h('div', { key: 'desc', className: 'dsh-win11-settings-desc' }, 'Fluent 圆角 / Mica 底 / Segoe UI Variable'),
        ]),
        h(primitives.Switch, {
          key: 'switch',
          checked: on,
          onChange: (next) => toggle(next),
          label: 'Win11 皮肤',
          title: on ? '关闭 Win11 皮肤' : '开启 Win11 皮肤',
        }),
      ])
    }

    /* ── 侧栏底部：快捷切换按钮（与手机远控按钮并列）──────────── */
    function SkinSidebarButton() {
      const [on, toggle] = useSkin()
      return h('button', {
        type: 'button',
        className: `mp-trigger dsh-win11-trigger${on ? ' is-on' : ''}`,
        'aria-pressed': on ? 'true' : 'false',
        'aria-label': 'Win11 皮肤',
        title: on ? 'Win11 皮肤：开（点击关闭）' : 'Win11 皮肤：关（点击开启）',
        onClick: () => toggle(!on),
      }, h('span', {
        'aria-hidden': 'true',
        style: { display: 'block', width: 16, height: 16, borderRadius: 4, background: 'currentColor', opacity: on ? 0.92 : 0.5 },
      }))
    }

    const SKIN_CSS = `
.dsh-win11-settings-row{display:flex;align-items:center;gap:12px;width:100%;padding:10px 0;box-sizing:border-box}
.dsh-win11-settings-copy{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}
.dsh-win11-settings-title{font-size:13px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}
.dsh-win11-settings-desc{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.dsh-win11-trigger.is-on{color:var(--dsw-alias-brand-primary)}
`

    if (typeof document !== 'undefined' && !document.querySelector('style[data-plugin-css="dsh-win11-theme/row.css"]')) {
      const tag = document.createElement('style')
      tag.dataset.plugin = 'dsh-win11-theme'
      tag.dataset.pluginCss = 'dsh-win11-theme/row.css'
      tag.textContent = SKIN_CSS
      document.head.appendChild(tag)
    }

    const inject = ['slots']

    function apply_plugin(ctx) {
      try {
        ctx.slots.inject('settings.general.item', () => {
          let dispose
          try {
            dispose = ctx.slots.register({
              name: 'settings.general.item',
              id: 'win11-skin',
              order: 90,
            }, SkinSettingsRow)
          } catch { dispose = undefined }
          return () => { if (dispose) dispose() }
        })
      } catch { /* 没有设置插槽时，至少保留侧栏按钮 */ }
      try {
        ctx.slots.inject('sidebar.footer.action', () => {
          let dispose
          try {
            dispose = ctx.slots.register({ name: 'sidebar.footer.action', id: 'win11-skin' }, SkinSidebarButton)
          } catch { dispose = undefined }
          return () => { if (dispose) dispose() }
        })
      } catch { /* 旧版本的 sidebar 插槽不存在时忽略 */ }
    }

    exports.apply = apply_plugin
    exports.inject = inject
    exports.setWin11Skin = setSkin
    exports.isWin11Skin = () => state

    /* ── 键盘切换：Ctrl+Alt+W 一键开/关（不用去设置里翻）───────────── */
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', (event) => {
        if (!event.ctrlKey || !event.altKey) return
        if (String(event.key).toLowerCase() !== 'w') return
        event.preventDefault()
        setSkin(!state)
      }, true)
    }

    return module.exports
  },
})
