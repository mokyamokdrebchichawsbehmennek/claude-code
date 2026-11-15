#!/data/data/com.termux/files/usr/bin/bash
# Run this INSIDE Termux, ONCE, to let Claude Code connect over ssh. The setup
# is permanent: sshd restarts by itself whenever Termux is opened, and at boot
# when the Termux:Boot app is installed. Running it again is harmless.
#
#   bash termux-setup.sh "ssh-ed25519 AAAA... you@computer"
#
# The argument is the PUBLIC key of the computer that runs Claude Code
# (the content of ~/.ssh/id_ed25519.pub). Without an argument the script only
# installs and starts sshd and prints the connection details.

set -euo pipefail

if [ -z "${PREFIX:-}" ] || [[ "$PREFIX" != *com.termux* ]]; then
  echo "This script must run inside Termux." >&2
  exit 1
fi

if ! command -v sshd >/dev/null 2>&1; then
  pkg install -y openssh
fi

if [ $# -ge 1 ]; then
  key="$1"
  case "$key" in
    ssh-*|ecdsa-*|sk-*) ;;
    *) echo "That does not look like an ssh public key." >&2; exit 1 ;;
  esac
  mkdir -p "$HOME/.ssh"
  chmod 700 "$HOME/.ssh"
  touch "$HOME/.ssh/authorized_keys"
  chmod 600 "$HOME/.ssh/authorized_keys"
  if ! grep -qxF -- "$key" "$HOME/.ssh/authorized_keys"; then
    printf '%s\n' "$key" >> "$HOME/.ssh/authorized_keys"
    echo "Public key added to ~/.ssh/authorized_keys"
  else
    echo "Public key already authorized"
  fi
fi

# Make the setup permanent, so that nothing has to be typed in Termux again.
start_cmd='pgrep -x sshd >/dev/null 2>&1 || sshd'

# 1. Each time the Termux app is opened, start sshd if it is not running.
marker='# claude-code termux plugin: start sshd'
touch "$HOME/.bashrc"
if ! grep -qF -- "$marker" "$HOME/.bashrc"; then
  printf '\n%s\n%s\n' "$marker" "$start_cmd" >> "$HOME/.bashrc"
  echo "sshd will now start whenever Termux is opened"
fi

# 2. With the Termux:Boot app installed, start sshd when the phone boots,
#    without opening Termux at all.
mkdir -p "$HOME/.termux/boot"
cat > "$HOME/.termux/boot/claude-code-sshd" <<BOOT
#!/data/data/com.termux/files/usr/bin/sh
termux-wake-lock 2>/dev/null
$start_cmd
BOOT
chmod +x "$HOME/.termux/boot/claude-code-sshd"

eval "$start_cmd"

# Keep Termux alive while the screen is off, when the helper is available.
command -v termux-wake-lock >/dev/null 2>&1 && termux-wake-lock || true

ip_addr="$(ip -4 -o addr show scope global 2>/dev/null | awk '{print $4}' | cut -d/ -f1 | head -n1 || true)"

echo
echo "sshd is running. On the computer that runs Claude Code, set:"
echo "  export TERMUX_HOST=${ip_addr:-<phone ip address>}"
echo "  export TERMUX_PORT=8022"
echo "  export TERMUX_USER=$(whoami)"
echo
echo "Nothing more to do in Termux. After a phone restart, opening the Termux"
echo "app once is enough; with the Termux:Boot app installed, not even that."
