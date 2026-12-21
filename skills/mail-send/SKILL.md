---
name: mail-send
description: Use when 用户要求发送邮件、发信、邮件通知，或需要在部署/任务完成后通过已配置的 mailrelay HTTP 网关通知指定邮箱；支持 Claude Code、Codex、Gemini 等工具共用。
---

# 发送邮件（mailrelay）

通过本机统一配置的 mailrelay 网关发送纯文本或 HTML 邮件。不要在对话、仓库或命令参数中暴露 token；脚本会自动读取配置。

## 用法

在本 skill 所在目录执行（将 `<SKILL_DIR>` 替换为实际路径）：

```bash
node "<SKILL_DIR>/scripts/send-mail.mjs" \
  --to "recipient@example.com" \
  --subject "任务完成通知" \
  --text "任务已完成并部署上线。"
```

正文较长或含换行时，优先从 stdin 读取纯文本，避免各 Shell 的引号转义差异：

```bash
node "<SKILL_DIR>/scripts/send-mail.mjs" \
  --to "recipient@example.com" \
  --subject "任务完成通知" \
  --stdin < message.txt
```

HTML 正文使用 `--html "<p>...</p>"`；也可同时传 `--text` 作为纯文本备选。`--to` 支持逗号、分号或空白分隔的多个收件人。省略 `--to` 时使用配置中的 `defaultTo`。

成功时输出 `邮件已发送` 与 messageId；失败时退出码非 0，如实报告错误，不要伪称已送达。

## 配置

脚本按以下顺序读取：

1. 环境变量 `MAILRELAY_URL`、`MAILRELAY_TOKEN`、`MAILRELAY_TO`；
2. `MAILRELAY_CONFIG` 指定的 JSON 文件；
3. `~/.config/mailrelay/config.json`；
4. Windows 下 `%APPDATA%\mailrelay\config.json`；
5. `~/.mailrelay.json`。

配置文件格式：

```json
{
  "url": "https://mailrelay.example.com/send",
  "token": "mr_xxxxxxxx",
  "defaultTo": "recipient@example.com"
}
```

`token` 可空（仅限无需鉴权的兼容网关）。配置文件必须保存在仓库之外，禁止把真实 token 写入 skill、项目 `.ai/`、提交或日志。

若提示未配置，向用户说明需要 `url` 与 `token`，不要猜测或编造邮件网关地址。用户明确要求立即发送且已给出收件人、主题、正文时直接执行；内容或收件人不清时先确认。
