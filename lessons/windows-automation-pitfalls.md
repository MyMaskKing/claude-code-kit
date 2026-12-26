# Windows 上用 PowerShell + ffmpeg 做自动化构建的三个坑

- 规则钩子：通用工程实践（Windows 自动化 / 渲染、合成、批处理脚本）
- 首次记录：2026-10-19

## 现象

在 Windows 上用 PowerShell 5.1 脚本驱动 ffmpeg / Node 做视频渲染、音频合成等自动化时，连续出现三类"报错信息与真实原因完全不相干"的问题：

1. 无 BOM 的 `.ps1` 脚本（内含中文注释/字符串）报诡异语法错误，如 `Unexpected token '}'`、`Missing closing '}'`，且错误行号落在正确的代码行；把中文删掉或脚本存成 UTF-8 **带 BOM** 后立刻正常。
2. ffmpeg 滤镜写 `psnr=stats_file=C:\Users\...\tile.log` 时静默不生成统计文件，Node 再去读该文件报 ENOENT；命令本身 exit 0、无任何报错。
3. PowerShell 双引号字符串里拼 ffmpeg 滤镜参数（如 `"zoompan=z=$z:x=..."`），ffmpeg 报 `Undefined constant or missing '(' in '=1080x1920'`，实际拿到的参数里 `:x`、`:s` 整段消失。

## 根因

1. **Windows PowerShell 5.1 对无 BOM 的 `.ps1` 按系统 ANSI 代码页（简体中文为 GBK）解析**，不是 UTF-8。UTF-8 的中文注释被按 GBK 错位解码后，多字节序列会"吞掉"后面的 ASCII 标点（引号、括号），导致后续整段解析错乱。`.ps1` 之外，用 `-Encoding UTF8` 显式读取的 JSON/数据文件不受影响。
2. **lavfi 选项解析器把选项值里的 `:` 当参数分隔符、`\` 当转义符**。Windows 盘符路径 `C:\...` 同时踩中两个；正斜杠替换、冒号转义在 ffmpeg 9 上仍不稳定。
3. **PowerShell 双引号里 `$变量名:` 是 PSDrive 限定符语法**（如 `$env:PATH`）。`"z=$z:x=..."` 中的 `$z:x` 被当成"驱动器 x 上的变量 z"解析（求值为空），`:x` 一并消失。

## 规则

1. `.ps1` / 任何要被 Windows PowerShell 5.1 解析的脚本**保持纯 ASCII**：中文文案、配置全部外置为 JSON/数据文件，读取时显式 `-Encoding UTF8`；不要依赖"文件存成 UTF-8"。
2. 让 ffmpeg 滤镜生成附属文件（`stats_file`、`psnr`/`ssim` 日志等）时，**以输出目录为 cwd，选项值只写裸文件名**；跨平台 POSIX 下行为不变。
3. 双引号字符串内变量后紧跟冒号时，一律用 **`${var}` 定界**：`"z=${z}:x=...:d=${frames}:s=..."`。
4. 附带一条：向原生 exe 传大量参数时，.NET 泛型 `List[string].AddRange(@(...))` 会因 `Object[]` 转换失败报错，用 foreach 逐个 `[string]` Add。

## 适用边界

- 适用：Windows + PowerShell 5.1 自动化；ffmpeg/ffprobe 的 lavfi 滤镜参数；Node `spawnSync` 调 ffmpeg。
- 不适用：PowerShell 7（pwsh，默认 UTF-8 无 BOM 也能正确解析）；路径只作为 ffmpeg 普通参数（`-i`、输出路径）时冒号不是问题。
- 判断脚本是否受编码影响的最快方法：用 `[System.Management.Automation.Language.Parser]::ParseFile/ParseInput` 拿语法错误位置，若错误随中文注释有无而消长，即为本坑，不要在报错行本身找原因。
