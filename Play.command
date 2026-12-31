#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  if [[ -f "$HOME/.nvm/nvm.sh" ]]; then
    set +u
    source "$HOME/.nvm/nvm.sh"
    set -u
  fi
fi
if ! command -v node >/dev/null || ! command -v python3 >/dev/null; then
  print "Python 3.10 이상과 Node.js 18 이상을 설치한 뒤 다시 실행하세요."
  exit 1
fi
export BEACON_HOST=0.0.0.0
export BEACON_PORT=8787
host_ip=$(ipconfig getifaddr en0 || ipconfig getifaddr en1 || true)
print "밤등대 · Mac에서 http://127.0.0.1:8787"
if [[ -n "$host_ip" ]]; then
  print "같은 Wi-Fi의 휴대폰에서 http://$host_ip:8787"
fi
print "게임 중에는 이 창을 열어 두세요. 종료는 Control+C입니다."
exec python3 server.py
