#!/usr/bin/env bash
set -euo pipefail
prefix=$HOME/.local/share/pi-portable
[[ -x $prefix/bin/pi ]] || { echo '请先安装 Pi' >&2; exit 1; }
mkdir -p "$prefix/launch"
cat > "$prefix/launch/pi" <<'START'
#!/usr/bin/env bash
set -eu
export PATH="$HOME/.local/share/pi-portable/bin:$HOME/.local/bin:$PATH"
if [[ -z ${PI_CODEX_API_KEY:-} && -t 0 && $# == 0 ]]; then
  read -rsp 'API Key：' PI_CODEX_API_KEY
  echo
  export PI_CODEX_API_KEY
fi
exec "$HOME/.local/share/pi-portable/bin/pi" "$@"
START
chmod 755 "$prefix/launch/pi"
ln -sfn ../launch/pi "$prefix/bin/pi-start"
line='export PATH="$HOME/.local/share/pi-portable/launch:$HOME/.local/share/pi-portable/bin:$PATH"'
case ${SHELL##*/} in
  bash) rc=$HOME/.bashrc ;;
  zsh) rc=${ZDOTDIR:-$HOME}/.zshrc ;;
  fish) rc=${XDG_CONFIG_HOME:-$HOME/.config}/fish/conf.d/pi-portable.fish
        line='fish_add_path --path --prepend "$HOME/.local/share/pi-portable/launch" "$HOME/.local/share/pi-portable/bin"' ;;
  *) echo "请手动配置 PATH：$line"; exit 0 ;;
esac
mkdir -p "$(dirname "$rc")"
if ! grep -Fqx -- "$line" "$rc" 2>/dev/null; then
  printf '\n# pi-portable\n%s\n' "$line" >> "$rc"
fi
echo "已配置 $rc，重新打开终端后输入 pi。"
