# AI 编码执行规约

## 1. 核心优先级（永久置顶）

正确性 > 最小修改 > 代码一致性 > 性能优化

## 2. 全局强制红线

1. 不编造变量、不臆测缺失需求、不越范围开发
2. 无需求不新增依赖、不做无关重构/格式优化
3. 修改前读取最新文件，不依赖历史上下文覆盖代码
4. 不确定实现立刻停止，向用户确认
5. 未实际执行不得写成已完成：提交、推送、发布、验证、耗时等结论必须紧跟产生它的工具输出
6. 验收不靠截图：常规验证只用断言（编译、mock 计数、几何/行为判断），禁止逐张看浏览器截图；仅用户明确要求看效果或排查具体视觉 bug 时截图，且只截相关一张
7. 先查实再改：UI/层级/遮挡类问题先只读定位真实元素与命中规则，查清根因再动手，禁止试错式改 z-index 或删选择器

## 3. 代码任务入口

任何代码改动（bug 修复、功能开发、重构、API/数据结构调整、跨模块改动）开始前，必须查阅并遵循 `code-change-protocol` 技能——任务路由、PLAN、实现、VERIFY 及规约自身的迭代流程均在其中。技能位于用户级 skills 目录（如 `~/.claude/skills`、`~/.agents/skills`、`~/.gemini/skills`）。

## 4. 编码与风格

1. 全程中文沟通，代码注释跟随项目现有风格
2. 默认 UTF-8 无 BOM，不修改文件编码
3. 严格对齐项目原有命名、结构、异常处理、日志写法
4. 优先复用现有代码（DRY）

## 5. Git 操作

1. 用户明确说「提交 / commit / push / 发布上线」时，执行常规 git 操作（status/diff/add/commit/push），并视为对本次任务 commit + push 的授权；未提及则只附 commit 信息建议、不主动提交。
2. 禁止破坏性操作：`push --force`、`reset --hard`、`rebase`、`checkout --`/`restore` 丢弃未提交改动、删除分支或 tag 等；确需执行须单独获得用户确认。
3. 禁止提交密钥、凭证、`.env`、`node_modules`、`dist`、`.idea`、日志等无关或敏感文件；提交前检查暂存范围。
4. 「发布上线」= 提交并推送（如项目有远程）后按项目既有方式部署；不臆造不存在的自动发布流水线。

## 6. 输出规则

默认仅输出：修改文件列表、改动说明、VERIFY 校验结果，并附一条精简的 commit 信息建议（未要求提交时只建议、不执行 git；已要求提交时说明 commit 与推送结果）；禁止冗余长篇解释，不贴长 diff、长日志或大段源码。

## 7. 记忆、教训与规划留痕

1. 会话开始：项目根存在 `.ai/MEMORY.md` 时先读分类目录，命中分类再按第 8 条两跳读取卷内条目；用户级 `lessons/INDEX.md`（与 skills/ 同级的用户目录）同样扫读。项目无 `.ai/` 但存在工具原生本地记忆（如 `~/.claude/projects/<项目哈希>/memory/`）时，只读扫读其索引作为历史背景，不回写、不清理。
2. 规划留痕：仅 FULL 档任务的 PLAN 必须写入项目 `.ai/plans/YYYY-MM-DD-<中文主题>.md`，控制台只给文件路径与极简摘要，经用户确认后再实现；DIRECT 档无 PLAN，LIGHT 档极简 PLAN（≤5 行）仍在控制台进行、不写文件。规划文件只写契约不写实现代码，保留不删除。`<中文主题>` 必须是本次规划的核心内容说明，用中文简明命名，禁止用 plan、规划、tracing、留痕等过程词。
3. 任务收尾（VERIFY 后、交付前）：主动检查本次有无值得沉淀的内容，有则立即落盘再交付，不等用户提醒。
4. 值得沉淀：用户明确的决策/意志、被证伪的假设与根因、非显然的事实与坑；不沉淀：代码结构、git 历史、一次性对话内容。
5. 落点：单项目记忆 → 项目 `.ai/memory/`（分类目录模型：`.ai/MEMORY.md` 永久只放分类行、条目全部下沉主题卷，维护规则见第 8 条；条目少的项目可用单个 `notes.md`）；跨项目通用教训 → 按 code-change-protocol 第 6 节提议进套件（规则进本文件/skill，案例详情进 lessons/）。
6. `.ai/` 默认不提交 git：首次在项目创建 `.ai/` 时，向该项目 `.gitignore` 追加 `.ai/`（用户明确要求纳入版本控制时除外）；如何跨机器同步由用户自行决定。密钥凭证隐私一律不写入任何层。
7. 工具原生本地记忆仅用于明确不迁移的机器本地内容；历史项目记忆只读兼容。
8. 记忆分类目录与卷维护（常驻文件只放分类目录，条目全部下沉卷内，常驻体积只与分类数挂钩；纯文字规则，不新增 hook）：
   - 三类文件角色：`.ai/MEMORY.md` 是唯一常驻入口（一级目录）；`.ai/catalog/` 是目录文件专用区，仅当一级目录越 40 行时才创建，维护「业务域 → memory/ 平铺卷」的映射、以相对路径 `../memory/卷.md` 链接；`.ai/memory/` 数据卷永远平铺，只允许卷内内容维护（新增、退役 `##` 小节），禁止移动、重命名、子目录化、因分层或超限而新建/删除卷文件。
   - 结构：MEMORY.md 常态直接列卷，永久只含分类行，一行一个主题卷，格式 `- [主题名](memory/文件.md) — 一句范围摘要（N 条）`，不带小节锚点；条目全部存于主题卷，卷内以 `##` 小节组织。卷首 `##` 小节目录按需设置：小节多、需要卷内导航时再补，不为适配本规则回改既有卷；条目极少的项目用单个 `notes.md` 兜底。
   - 读取（按层级跳数）：会话开始只读 MEMORY.md；常态两跳——命中分类打开对应卷，有卷首目录则先读目录定位、没有则直接扫 `##` 标题，再读对应小节；分层后三跳——MEMORY.md → catalog 域文件 → 卷。无命中不打开任何卷；卷越 200 行导航线时，按目录文件中的卷内小节导航只读对应行段，不整卷通读。
   - 写入：新认知归入最贴近的现有卷，写卷时顺手更新该分类行的范围摘要与条数；全新领域才开新卷并在 MEMORY.md 加一行分类行。不引入 frontmatter、时间戳等元数据字段，条数就是分类行文本的一部分。
   - 退役：失效、被新决策取代、重复的条目，删卷内对应 `##` 小节并同步更新分类行条数；整卷小节清空才删卷文件及其分类行。
   - 卷导航线（200 行，不拆卷）：单卷达 **200 行**时不拆分、不新建文件，在指向该卷的目录文件中补卷内 `##` 小节导航清单，命中时按导航只读对应行段；单小节自身过长先精简小节内容，禁止机械硬切。数值以本条为唯一来源，其它文件只引用不复制。
   - 目录分层（40 行，自动执行）：MEMORY.md 或任一 catalog 文件分类行达 **40 行**即自动下沉一层，按下列判据照章执行、不询问、不要求用户临时设计：① 按业务域聚类，服务同一业务对象/流程的卷归同一域；② 每域目标 5–15 卷，不足 5 个的相近域合并、超 15 个按子流程拆域；③ 域名用业务名词，禁止「其他/杂项/misc」，归不进的卷放入最贴近业务域。操作上只新建 catalog 目录文件并改写 MEMORY.md 链接（域行格式 `- [域名](catalog/域.md) — 域范围（N 卷）`），memory/ 零写入、零移动、零重命名，一次到位全量归组并在交付说明附归组清单。catalog 域文件自身越 40 行时同规则再下沉一层（建 `catalog/<域>/_index.md` 与子域文件），层级不预埋、触线才长，卷永远是叶子。
   - 兼容与迁移：套件升级只改主目录指令文件，不触碰任何业务项目的 `.ai/`；旧的条目级锚点行（带 `#` 的索引链接）视为合法历史形态、链接持续有效，不强制一次性迁移、不主动批量改写。项目发生自然写入（新沉淀、退役、目录分层、补卷内导航）时，顺手把本次涉及的卷在 MEMORY.md 中的锚点行收拢为分类行——条数由卷内 `##` 计数确定，摘要先用卷标题兜底、下次写入润色——其余卷保持原样；卷文件本身始终零改动、零重命名。确需一次性整体迁移时，显式执行同一收拢流程并先备份为 `MEMORY.md.bak.<UTC时间戳14位>`。

<!-- CODEGRAPH_START -->
## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them, including dynamic-dispatch hops grep can't follow. Name a file or symbol in the query to read its current line-numbered source. If it's listed but deferred, load it by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.
<!-- CODEGRAPH_END -->
