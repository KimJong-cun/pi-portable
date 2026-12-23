使用官方 npm 包 `@earendil-works/pi-coding-agent@1.10.0`，未修改 Pi 核心。与官方基础安装不同：固定版本、预装配置和第三方扩展、调整用户 PATH；Linux 使用独立 npm 前缀及启动脚本，Windows 使用 npm 全局命令。Windows 重开终端后先按下方说明设置会话密钥，再运行 `pi`。

## Linux 一键安装（Bash，x86_64 / ARM64）

登录 GitHub 下载私有仓库并解压，在仓库目录执行 `bash setup.sh`。已登录 gh 的电脑也可直接执行：

```bash
gh repo clone KimJong-cun/pi-portable && cd pi-portable && bash setup.sh
```

面向现代 glibc 系统（如 Ubuntu 22.04+、Debian 12+）。用普通用户运行，缺少基础工具时通过 sudo 调用 apt 或 dnf。其他发行版需提前安装 Git、curl、Python 3、OpenSSH 客户端、tar、xz、coreutils 和 CA 证书。已有 `~/.pi/agent` 请先备份移走。

自动补装 Node.js 24、RTK，下载归档校验 SHA-256，安装与 Windows 相同的 npm 工具、配置和技能。工具放在 `~/.local/share/pi-portable`，按 `$SHELL` 向 Bash、Zsh 或 Fish 的用户启动配置添加 PATH。按提示输入 HTTPS 服务地址和密钥，首次启动联网加载扩展。重开终端后直接启动：

```bash
pi
```

旧版 Linux 已安装用户在仓库执行 `git pull --ff-only && bash configure-path.sh`，无需重装。若已有同名命令，可用 `type -a pi` 检查优先级。交互式运行 `pi` 时若未设置 `PI_CODEX_API_KEY`，启动器会提示输入；带参数时直接透传，请预设环境变量。密钥不写入文件。第三方工具可用性取决于平台；MATLAB、clangd 另装。下方手动安装说明仅适用于 Windows。

## Windows x64 一键安装

登录 GitHub 后克隆私有仓库，双击 `setup.cmd`。也可在已登录 gh 且有 Git 的 PowerShell 中运行：

```powershell
gh repo clone KimJong-cun/pi-portable
if ($LASTEXITCODE -eq 0) { .\pi-portable\setup.cmd }
```

需有 WinGet 和 OpenSSH 客户端。关闭 Pi，若已有 `~/.pi/agent`，请先备份并移走。脚本检测 Node（已装旧版需手动升级到 24+）、Git、Python，缺失时通过 WinGet 安装；随后全局安装或调整 Pi、OfficeCLI、Pyright、TypeScript、Bash、HTML/CSS/JSON 等语言服务版本，缺少 RTK 时下载并校验 SHA-256。安装可能需要确认系统提示。MATLAB 和 clangd 需另装。

按提示输入 HTTPS 服务地址和密钥。脚本自动启动 Pi，首次启动联网拉取剩余扩展和技能，留意安装警告。密钥仅在本次进程有效。下次启动见下方密钥命令。失败后若已生成 agent 目录，先检查并移走再重试。

## 手动安装 Pi（不装外部工具）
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

首次启动联网下载 settings.json 列出的 npm 和 Git 扩展，包含 pi-context 提供的第 6 个 Skill。其余 5 个 Skill、RTK、Subagent、定制 LSP、主题、AGENTS.md 和子代理提示词随仓库复制。LSP 已改用当前用户目录。可用 `pi list` 核对包，在 Pi 输入 `/skill:` 检查技能。项目级 `project-settings.json` 仅为 ccMyPiSetupDone 标志，按需合并到项目 `.pi/settings.json`。

按需另装 RTK >= 0.25、Python 3、officecli、OpenSSH 和各语言服务器。第三方工具授权需重新配置。不迁移登录、会话、信任记录、记忆数据、SSH 私钥或缓存。Git 扩展跟随上游版本。

## 长期记忆：Hindsight

直接使用 [Hindsight 官方仓库](https://github.com/hindsightai/hindsight) 和 [官方 Pi 集成](https://www.npmjs.com/package/@vectorize-io/hindsight-coding-agents)。本仓库不打包第三方源码、模型、密钥或记忆数据库。基础安装不会自动上传会话。

先按官方说明部署记忆服务。若本地服务监听 `127.0.0.1:9077`，在完成 Pi 基础安装后执行以下命令并重启 Pi；其他端口请替换为实际地址：

```sh
npx @vectorize-io/hindsight-coding-agents install pi --server self-hosted --api-url http://127.0.0.1:9077
```

该命令仅安装并连接官方扩展，不启动服务。启用前请确认记忆写入范围和模型提供商：即使数据库在本地，远程模型也可能接收会话内容并产生费用。

## 可选项目 DLC

新版 setup 自动安装 `pi-dlc` 命令，不预装论文 Agent。旧用户在更新后的 pi-portable 仓库根目录执行 `npm install -g --install-links --ignore-scripts .`。需要 Node.js 24+、Git 及 [pi-dlc 私有仓库](https://github.com/KimJong-cun/pi-dlc) 的 Git HTTPS 读取权限。PowerShell 如限制脚本，使用 `pi-dlc.cmd`。

进入**目标项目根目录**执行，按需选择，不要在全局 Pi 目录运行：

```sh
pi-dlc list
pi-dlc install 会议agent
pi-dlc install 期刊agent
pi-dlc installed
pi-dlc update 会议agent
pi-dlc remove 会议agent
```

安装后重启 Pi，使用项目范围的 `ei-paper-writer` 或 `paper-writer`。期刊配置在 `.pi/paper-writer/project.md`。只安装选定包的 `.pi` 内容，不改项目 AGENTS.md。已有非托管同名文件会中止安装，不自动接管旧项目。更新或卸载保留用户改动，保留的文件可能需要手动整理后才能重装。`.pi/dlc` 为管理记录，请勿手动删除。变更前的被替换/删除文件备份在 `~/.pi/dlc-backups/`。一次只运行一条管理命令。仅安装已审查可信的技能。
