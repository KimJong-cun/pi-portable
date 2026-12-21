# Pi 跨电脑部署
Windows PowerShell，先安装 Node.js 24、Git 和 GitHub CLI，并确认账号有此私有仓库权限。先关闭 Pi。已有 `~/.pi/agent` 时脚本拒绝覆盖，请先备份并移走；回滚时移走新目录，恢复原目录即可。

```powershell
gh auth login
gh repo clone KimJong-cun/pi-portable
cd pi-portable
npm install -g @earendil-works/pi-coding-agent@1.10.0
$env:PI_CODEX_BASE_URL = Read-Host '输入原服务的 HTTPS API 根地址（含所需路径，不含密钥）'
node install.mjs
```
安装成功后，在同一终端执行：
```powershell
$env:PI_CODEX_API_KEY = [Net.NetworkCredential]::new('', (Read-Host 'API Key' -AsSecureString)).Password
pi
```
每个新终端需重新设置密钥。仅使用可信服务，需兼容 OpenAI Responses 和 `agent/models.json` 中的模型；换模型请同步调整 `settings.json`。不要将真实密钥写入仓库。

首次启动联网下载 settings.json 列出的 npm 和 Git 扩展，包含 pi-context 提供的第 7 个 Skill。其余 6 个 Skill、RTK、Subagent、定制 LSP、主题、AGENTS.md 和子代理提示词随仓库复制。LSP 已改用当前用户目录。可用 `pi list` 核对包，在 Pi 输入 `/skill:` 检查技能。项目级 `project-settings.json` 仅为 ccMyPiSetupDone 标志，按需合并到项目 `.pi/settings.json`。

按需另装 RTK >= 0.25、Python 3、officecli、memory-brain CLI、OpenSSH 和各语言服务器。第三方工具授权需重新配置。不迁移登录、会话、信任记录、记忆数据、SSH 私钥或缓存。Git 扩展跟随上游版本。
