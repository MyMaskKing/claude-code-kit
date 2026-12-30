# 通用教训案例库

跨项目复用的教训详情。规则正文在 `agent.md` 与 `code-change-protocol`，本目录只存现象、根因与适用边界。会话开始扫读本索引，命中当前任务再读全文；新增案例必须同步登记本表，并在规则正文留指针。

| 规则钩子 | 案例 | 一句话 |
|------|------|------|
| code-change-protocol §4 VERIFY | [跑写入类脚本先查目标](check-target-before-write.md) | 缺省参数可能直写真实环境，跑前核对重定向变量/缺省目标/cwd，先沙盒后真实 |
| code-change-protocol §4 VERIFY | [两次推测冲突必须取证](logs-after-two-sims.md) | 连续 2 次与真实反馈冲突就停止臆测，第 3 次必须上日志探针或真机日志 |
| 通用工程实践（Windows 自动化 / ffmpeg 滤镜 / .ps1 脚本） | [PowerShell+ffmpeg 自动化三坑](windows-automation-pitfalls.md) | .ps1 无 BOM 按 GBK 解析（中文外置 JSON）；lavfi 路径冒号被当分隔符（cwd+裸文件名）；`$var:` 被当 PSDrive（用 `${var}`） |
| 通用工程实践（前端 / CSS 层叠与命中测试） | [透明让位元素劫持点击](transparent-overlay-pointer-events.md) | `opacity:0` 形成层叠上下文、按 DOM 序盖在 absolute 浮层上透明劫击；视觉让位必须配 `pointer-events:none`，排查用 elementFromPoint 三态取证 |
| 全局规约 §2 红线 / code-change-protocol §3-§4 | [耗时与 token 浪费：截图验收、猜根因返工、大任务书](efficiency-and-rework.md) | 验收只用断言不截图；UI 遮挡先查实再改；脚本报错先判脚本；一轮只做 15 分钟可验收小目标 |
