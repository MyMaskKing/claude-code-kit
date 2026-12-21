#!/usr/bin/env node
/**
 * mailrelay 发信 CLI（Node >= 18，零依赖）
 *
 * 配置见同目录 ../SKILL.md。任何情况下都不打印 token。
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function usage() {
  console.log(`用法:
  node send-mail.mjs --to a@example.com --subject "主题" --text "正文"
  node send-mail.mjs --to a@example.com --subject "主题" --html "<p>正文</p>"
  node send-mail.mjs --subject "主题" --stdin < message.txt

选项:
  --to <地址>        收件人；多个地址用逗号/分号分隔，也可用配置 defaultTo
  --subject <主题>   邮件主题，默认“AI 助手通知”
  --text <正文>      纯文本正文
  --html <HTML>      HTML 正文；可与 --text 同时提供纯文本备选
  --stdin            从标准输入读取纯文本正文
  --config <路径>    指定 JSON 配置文件
  --help             显示帮助`);
}

function parseArgs(argv) {
  const out = {};
  const valueOpts = new Set(['to', 'subject', 'text', 'html', 'config']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') { out.help = true; continue; }
    if (arg === '--stdin') { out.stdin = true; continue; }
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      if (!valueOpts.has(key)) throw new Error(`未知选项: ${arg}`);
      if (i + 1 >= argv.length) throw new Error(`选项 ${arg} 缺少值`);
      out[key] = argv[++i];
      continue;
    }
    throw new Error(`未知参数: ${arg}`);
  }
  return out;
}

function configCandidates(explicitPath) {
  if (explicitPath) return [path.resolve(explicitPath)];
  if (process.env.MAILRELAY_CONFIG) return [path.resolve(process.env.MAILRELAY_CONFIG)];
  const home = os.homedir();
  const list = [
    path.join(home, '.config', 'mailrelay', 'config.json'),
    path.join(home, '.mailrelay.json')
  ];
  if (process.env.APPDATA) list.splice(1, 0, path.join(process.env.APPDATA, 'mailrelay', 'config.json'));
  return [...new Set(list)];
}

function loadConfig(explicitPath) {
  const candidates = configCandidates(explicitPath);
  let fileConfig = {};
  let loadedPath = '';
  for (const file of candidates) {
    if (!fs.existsSync(file)) continue;
    let parsed;
    try { parsed = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (err) { throw new Error(`邮件配置文件解析失败 (${file}): ${err.message}`); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error(`邮件配置文件必须是 JSON 对象: ${file}`);
    }
    fileConfig = parsed;
    loadedPath = file;
    break;
  }
  if ((explicitPath || process.env.MAILRELAY_CONFIG) && !loadedPath) {
    throw new Error(`指定的邮件配置文件不存在: ${candidates[0]}`);
  }
  return {
    url: (process.env.MAILRELAY_URL || fileConfig.url || '').trim(),
    token: process.env.MAILRELAY_TOKEN != null ? process.env.MAILRELAY_TOKEN : (fileConfig.token || ''),
    defaultTo: (process.env.MAILRELAY_TO || fileConfig.defaultTo || '').trim()
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { usage(); return; }

  const cfg = loadConfig(args.config);
  if (!cfg.url) {
    throw new Error('未配置 mailrelay URL。请设置 MAILRELAY_URL，或在 ~/.config/mailrelay/config.json 配置 url。');
  }
  let url;
  try {
    url = new URL(cfg.url);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('仅支持 http/https');
  } catch (err) {
    throw new Error(`mailrelay URL 无效: ${err.message}`);
  }

  const to = (args.to || cfg.defaultTo || '').trim();
  if (!to) throw new Error('缺少收件人：请传 --to，或在配置中设置 defaultTo。');

  let text = args.text || '';
  if (args.stdin) {
    if (args.text) throw new Error('--stdin 与 --text 不能同时使用');
    text = fs.readFileSync(0, 'utf8');
  }
  const html = args.html || '';
  if (!text.trim() && !html.trim()) throw new Error('邮件正文不能为空：请使用 --text、--html 或 --stdin。');

  const payload = {
    to,
    subject: (args.subject || 'AI 助手通知').slice(0, 300)
  };
  if (text) payload.content = text;
  if (html) payload.html = html;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {})
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (err) {
    throw new Error(`无法连接邮件网关: ${err.name === 'AbortError' ? '请求超时（20 秒）' : err.message}`);
  } finally {
    clearTimeout(timer);
  }

  const raw = await res.text();
  let result = {};
  try { result = raw ? JSON.parse(raw) : {}; } catch { /* 非 JSON 响应按 HTTP 状态处理 */ }
  if (!res.ok || result.success === false) {
    const detail = result.error || raw.slice(0, 500) || res.statusText;
    throw new Error(`邮件网关返回 ${res.status}: ${detail}`);
  }
  console.log(`邮件已发送${result.messageId ? `，messageId: ${result.messageId}` : ''}`);
}

main().catch(err => {
  console.error(`发送失败: ${err.message}`);
  process.exitCode = 1;
});
