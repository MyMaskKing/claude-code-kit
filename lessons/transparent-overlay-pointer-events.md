# 透明让位元素会劫持点击，必须配 pointer-events:none

- 规则钩子：通用工程实践（前端 / CSS 层叠上下文与命中测试）
- 首次记录：2026-10-23

## 现象

手风琴列表每行右侧有绝对定位的悬停操作组（眼睛/分享/删除等按钮，默认透明，hover 行时浮现），同时日期 chip 在 hover 时只设 `opacity:0` 视觉让位。结果 PC 端点这些按钮全部误触发"整行进详情"，而按钮各自的回调一次都没执行；按钮自身的 `e.stopPropagation()` 与行处理器里的 `e.target.closest('.todo-ops')` 双重保护全部失效。位于 chip 覆盖范围之外的按钮（如➕）正常。

## 根因

1. **`opacity < 1`（含 0）会让元素形成层叠上下文**（Stacking Context）。形成后它被当作"定位级"元素参与层叠排序：与 `position:absolute; z-index:auto` 的操作组同在 painting 的定位层，**按 DOM 顺序定上下，后插入者居上**——日期 chip 在操作组之后 append，于是透明地盖在按钮上。
2. 浏览器命中测试（hit-testing）看的是层叠顶层且 `pointer-events` 非 `none` 的元素，**与是否透明无关**。点击实际落在透明 chip 上，再冒泡到整行的 click 处理器。
3. 按钮根本没收到事件：事件处理器里的 `stopPropagation`、父级的 `closest()` 守卫对此类问题**完全无效**——它们只能处理到达了自己/后代的事件。

同类隐患不止 opacity：`visibility:hidden`（仍占层叠位置时）、全透明背景的装饰层/遮罩、`::before/::after` 覆盖层，只要物理上盖在可点击控件之上且仍参与命中，都会劫走事件。

## 规则

1. 凡"仅视觉隐藏/淡出但仍占位"来给浮层让位的元素，与可点击区域重叠时，必须同时 `pointer-events: none`（或改用 `display:none` 彻底移出渲染）。
2. 出现"点按钮触发的是旁边/父级元素行为、按钮回调没执行"的症状，第一反应查**命中元素**而不是读事件处理逻辑：控制台/CDP 用 `document.elementFromPoint(x, y)` 分别在静态、hover、`:active` 按下三态取证（hover 浮现的浮层与按下时的 transform 位移都会改变层叠结果）。
3. 真实交互取证可用系统 Chrome/Edge `--headless=new --remote-debugging-port` + CDP `Input.dispatchMouseEvent` 驱动真实鼠标事件（Node 18+ 内置 WebSocket 可直连，无需 puppeteer）；harness 放系统临时目录，不污染项目。排查纪律同 [logs-after-two-sims.md](logs-after-two-sims.md)：读代码推理连续落空就停止臆测、上探针。

## 适用边界

- 适用：hover 淡出让位、透明遮罩/装饰层、绝对定位浮层与正常流元素同域重叠的前端场景（任意框架，纯 CSS 机理）。
- 不适用：`display:none`（不参与命中测试）；隐藏后物理上不再与控件重叠；元素本身就需要接收事件（如透明热区、自定义拖拽层）——这些不要加 `pointer-events:none`。
