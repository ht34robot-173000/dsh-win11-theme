# dsh-win11-theme

把 DSH Web GUI（整个软件：侧栏、会话流、composer、设置页、菜单、弹窗）换成
**Windows 11 (Fluent)** 的样子：Mica 底、4px 控件圆角 / 8px 卡片圆角、发丝描边、
Win11 细滚动条、Segoe UI Variable 字体、Fluent 三档阴影、Accent 焦点环。

## 怎么实现

DSH 客户端颜色全走 `--dsw-*` 设计 token（`dsh-client-ui-theme` 定义 `body` 与
`body[data-ds-dark-theme]` 两套调色板）。本插件钩住宿主 `webserver/index-inject`，
把 `theme.css` 作为一条 `<style>` 塞进每次返回的 index HTML —— 首帧就是 Win11，
不依赖客户端 bundle 的加载顺序，也不改任何 React 组件。

`theme.css` 只做两件事：

1. **覆盖 token**：表面 / 描边 / 文本 / 品牌色 / 交互态 / 状态色 / 阴影 / 圆角 / 字体 / 滚动条；
2. **少量元素级细节**：Mica 渐变底、`::selection`、`::-webkit-scrollbar`、输入控件的
   1px 描边 + 2px 焦点环、`[role=dialog|menu|listbox]` 的 8px 圆角 + Fluent 阴影、`hr` 发丝线。

**不改任何布局尺寸**，侧栏 / 聊天流 / composer / 设置页 / 弹窗都不会被挤坏；
浅色与深色两套同时生效，跟随「设置 → 通用 → 外观」里的 light / dark / system。

## 安装（已完成）

```powershell
# 插件目录已经在 desktop 档案里做了目录联接
$DSH_HOME\profiles\desktop\node_modules\dsh-win11-theme  ->  <插件源码目录>

# $DSH_HOME\profiles\desktop\cordis.patch.yml 末尾已追加：
#   - id: dsh-win11-theme
#     name: dsh-win11-theme
#     config:
#       enabled: true
```

**重启 dsh（关掉 DeepSeek Harness 再打开）生效。**

## 本地预览

```powershell
cd <插件源码目录>
python -m http.server 3100 --bind 0.0.0.0
# 浏览器打开 http://<本机IP>:3100/preview.html，右上角勾「深色」切换两套配色
```

`preview.html` 用的是从 `dsh-client-ui-theme` 里原样抽出的 token（`_tokens.css`）
加本插件的 `theme.css`，所以颜色/圆角/阴影与实际生效值一致。

## 微调

- 只想改强调色：改 `theme.css` 里 `--win11-accent` / `--dsw-alias-brand-primary` /
  `--dsw-alias-button-primary-fill` 三处（浅色、深色各一份）。
- 觉得圆角太大/太小：`--dsw-radius-sm|md|lg|xl|panel` 五档。
- 想连字体都不要：删掉 `--dsw-font-family` 那一段，会退回系统栈。
- 临时关掉：`config.enabled: false` 或删掉 `cordis.patch.yml` 里那三行，重启。

## 取值依据

- 圆角：控件 4px、卡片/浮层 8px（Fluent 2 规范）
- 表面：浅色 Mica `#F3F3F3` / 深色 `#202020`，卡片 `#FFFFFF` / `#2B2B2B`
- 描边：发丝 `rgba(0,0,0,.0578)` / `rgba(255,255,255,.0698)`
- Accent：浅色 `#0F6CBD`（主按钮 `#0067C0`）、深色 `#4CC2FF`
- 阴影：`0 2px 4px` / `0 8px 16px` / `0 16px 32px` 三档
- 字体：`Segoe UI Variable Text` → `Segoe UI` → 微软雅黑 UI 回退

## 参考的现成项目

- [windows-ui](https://github.com/virtualvivek/windows-ui)（npm `windows-ui-fabric`）— Win11 组件 CSS，控件圆角/描边/悬停取值可对照
- [Fluent-Web-Framework](https://github.com/Spejik/Fluent-Web-Framework) — Fluent 2 的 Web 实现
- [Firefox-WinUI](https://github.com/lockframe/firefox-winui) — 把现成应用整包改成 WinUI 的 CSS 覆盖思路（与本插件同构：只覆盖变量）
- [winui-vue](https://www.npmjs.com/package/@kldhsh123/winui-vue) — WinUI 3 的 Vue 组件与配色
- [QTWin11](https://github.com/witalihirsch/QTWin11) — Qt 端 Win11 深/浅色补丁，跨框架换肤参照

（没有直接引入这些库：DSH 的 token 体系已经自带调色板，套用一个完整组件库反而会打架；
这里是按 Win11 规范填 token，属于「借用取值，不借代码」。）
