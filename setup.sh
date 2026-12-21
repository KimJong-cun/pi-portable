#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
die() { echo "$*" >&2; exit 1; }
[[ $(uname -s) == Linux ]] || die '仅支持 Linux'
[[ ! -e $HOME/.pi/agent && ! -L $HOME/.pi/agent ]] || die '请先备份并移走 ~/.pi/agent，未执行安装。'
[[ $EUID != 0 ]] || die '请以普通用户运行 bash setup.sh，不要 sudo 整个脚本。'
case $(uname -m) in
  x86_64) arch=x64; cpu=x86_64
    node_sha=41cd79bb7877c81605a9e68ec4c91547774f46a40c67a17e34d7179ef11729df
    rtk_sha=de84bd34266d0bcf78b7a33c94e603611ad29df3eacf8cc24cec411466d141c9 ;;
  aarch64|arm64) arch=arm64; cpu=aarch64
    node_sha=e7adfca03d9173276114a6f2219df1a7d25e1bfd6bbd771d3f839118a2053094
    rtk_sha=ecea6d948997175637c118f5a083353276cd7f5e9e83b14bf687083121473167 ;;
  *) die '需要 x86_64 或 ARM64' ;;
esac
for cmd in git curl python3 ssh tar xz sha256sum; do
  if ! command -v "$cmd" >/dev/null; then
    if command -v apt-get >/dev/null; then
      sudo apt-get update
      sudo apt-get install -y git curl python3 openssh-client tar xz-utils ca-certificates coreutils
    elif command -v dnf >/dev/null; then
      sudo dnf install -y git curl python3 openssh-clients tar xz ca-certificates coreutils
    else die "缺少 $cmd，请先安装基础工具"; fi
    break
  fi
done
read -rp 'HTTPS API 地址（不含密钥）：' PI_CODEX_BASE_URL
[[ $PI_CODEX_BASE_URL =~ ^https://[^@?#[:space:]]+$ ]] || die '服务地址无效'
export PI_CODEX_BASE_URL
prefix=$HOME/.local/share/pi-portable
mkdir -p "$prefix/bin" "$HOME/.local/bin"
export PATH="$prefix/bin:$HOME/.local/bin:$PATH"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
fetch() {
  curl --proto '=https' --proto-redir '=https' -fsSL --retry 2 "$1" -o "$tmp/archive"
  printf '%s  %s\n' "$2" "$tmp/archive" | sha256sum -c -
}
if ! node -e 'process.exit(Number(parseInt(process.versions.node)<24))' 2>/dev/null || ! command -v npm >/dev/null; then
  fetch "https://nodejs.org/dist/v24.14.0/node-v24.14.0-linux-$arch.tar.xz" "$node_sha"
  tar -xJf "$tmp/archive" --strip-components=1 -C "$prefix"
  hash -r
fi
if ! command -v rtk >/dev/null; then
  fetch "https://github.com/rtk-ai/rtk/releases/download/v1.4.0/rtk-$cpu-unknown-linux-musl.tar.gz" "$rtk_sha"
  tar -xzf "$tmp/archive" -C "$tmp"
  install -m755 "$(find "$tmp" -type f -name rtk -print -quit)" "$prefix/bin/rtk"
fi
npm install -g --prefix "$prefix" @earendil-works/pi-coding-agent@1.10.0 @officecli/officecli@1.0.165 memory-brain@0.1.0 pyright@1.1.414 typescript@6.0.3 typescript-language-server@6.1.0 bash-language-server@5.8.1 vscode-langservers-extracted@4.10.0
rtk --version
officecli --version
command -v memory-brain
node install.mjs
cat > "$prefix/bin/pi-start" <<'START'
#!/usr/bin/env bash
set -eu
export PATH="$HOME/.local/share/pi-portable/bin:$HOME/.local/bin:$PATH"
if [[ -z ${PI_CODEX_API_KEY:-} ]]; then
  read -rsp 'API Key：' PI_CODEX_API_KEY
  echo
  export PI_CODEX_API_KEY
fi
exec pi "$@"
START
chmod 755 "$prefix/bin/pi-start"
cd "$HOME"
"$prefix/bin/pi-start"
