#!/bin/bash
# Local secret store for this project: your macOS login Keychain, never a file in the repo.
#
#   npm run secrets -- set NAME      store or replace NAME: paste it twice (hidden). It's checked before it's
#                                    saved (right prefix, plausible length) and never lands in argv, history or a file.
#   npm run secrets -- set NAME --clipboard
#                                    the same, read from the clipboard instead (copy it first); the clipboard is cleared
#   npm run secrets -- rm NAME       delete NAME
#   npm run secrets -- list          which names are stored (names only, never values)
#   npm run secrets -- import FILE   one-time move of NAME=VALUE lines from FILE (prints names only)
#   bash scripts/secrets.sh run [--with NAME]... -- CMD [ARGS...]
#                                    run CMD with the NEXT_PUBLIC_* values exported, plus each --with
#                                    NAME (least privilege: only `npm run seed` gets the secret key)
#
# Names are the ones listed in .env.example. Variables already set in the environment win, and where
# there is no Keychain (CI, Cloudflare builds) `run` just executes CMD with the host's own variables.
# Rotation steps and the rest: docs/SECRETS.md
set -eu

SERVICE="dev.shan-portfolio.env"
SECURITY=/usr/bin/security # absolute path: npm puts node_modules/.bin first on PATH
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

usage() {
  awk 'NR == 1 { next } /^#/ { sub(/^# ?/, ""); print; next } { exit }' "$0"
}

names() {
  sed -n 's/^\([A-Z][A-Z0-9_]*\)=.*/\1/p' "$ROOT/.env.example"
}

known() {
  for n in $(names); do
    if [ "$n" = "$1" ]; then return 0; fi
  done
  return 1
}

require_known() {
  if ! known "$1"; then
    echo "secrets: $1 isn't listed in .env.example; add it there first." >&2
    exit 2
  fi
}

has_keychain() {
  [ "$(uname -s)" = "Darwin" ] && [ -x "$SECURITY" ]
}

require_keychain() {
  if ! has_keychain; then
    echo "secrets: no macOS Keychain here; this command only works on your Mac." >&2
    exit 1
  fi
}

lookup() {
  "$SECURITY" find-generic-password -s "$SERVICE" -a "$1" -w 2>/dev/null
}

# Why VALUE can't be NAME; prints nothing when it looks right. Catches half-pastes and the wrong thing copied.
problem() {
  case "$2" in *\"* | *\'* | *\\*) echo "it contains quotes or a backslash"; return ;; esac
  case "$1" in
    NEXT_PUBLIC_SUPABASE_ANON_KEY)
      case "$2" in sb_publishable_?????????????????????*) ;; *) echo "a publishable key starts with sb_publishable_ and is about 46 characters" ;; esac ;;
    SUPABASE_SERVICE_ROLE_KEY)
      case "$2" in sb_secret_?????????????????????*) ;; *) echo "a secret key starts with sb_secret_ and is about 41 characters" ;; esac ;;
    NEXT_PUBLIC_SUPABASE_URL)
      case "$2" in https://*.supabase.co) ;; *) echo "it should look like https://<project-ref>.supabase.co" ;; esac ;;
    NEXT_PUBLIC_SITE_URL)
      case "$2" in https://?* | http://localhost*) ;; *) echo "it should start with https://" ;; esac ;;
    *) if [ -z "$2" ]; then echo "it's empty"; fi ;;
  esac
}

# Saves VALUE as NAME through security's interactive mode on stdin, so it never appears in any process's argv.
store() {
  printf 'add-generic-password -U -s %s -a %s -l shan-portfolio.%s -w %s\n' \
    "$SERVICE" "$1" "$1" "$2" | "$SECURITY" -i >/dev/null
  [ "$(lookup "$1")" = "$2" ]
}

cmd="${1:-help}"
if [ $# -gt 0 ]; then shift; fi

case "$cmd" in
  set)
    require_keychain
    name="${1:-}"
    if [ -z "$name" ]; then echo "usage: npm run secrets -- set NAME [--clipboard]" >&2; exit 2; fi
    require_known "$name"
    if [ "${2:-}" = "--clipboard" ]; then
      from="the clipboard"
      value=$(pbpaste)
    else
      from="what you pasted"
      printf 'Paste %s, then press Enter (hidden): ' "$name" >&2
      IFS= read -rs value
      printf '\nOnce more to confirm (hidden): ' >&2
      IFS= read -rs again
      printf '\n' >&2
      if [ "$value" != "$again" ]; then echo "secrets: the two entries didn't match. Nothing changed." >&2; exit 1; fi
    fi
    value=$(printf '%s' "$value" | tr -d '[:space:]')
    why=$(problem "$name" "$value")
    if [ -n "$why" ]; then
      echo "secrets: $from isn't a valid $name: $why (got ${#value} characters). Nothing changed." >&2
      exit 1
    fi
    if ! store "$name" "$value"; then echo "secrets: the Keychain didn't accept it. Nothing changed." >&2; exit 1; fi
    if [ "${2:-}" = "--clipboard" ]; then printf '' | pbcopy; fi
    echo "Stored $name in your login Keychain (${#value} characters)."
    ;;

  rm)
    require_keychain
    name="${1:-}"
    if [ -z "$name" ]; then echo "usage: npm run secrets -- rm NAME" >&2; exit 2; fi
    if "$SECURITY" delete-generic-password -s "$SERVICE" -a "$name" >/dev/null 2>&1; then
      echo "Removed $name."
    else
      echo "$name wasn't stored."
    fi
    ;;

  list)
    require_keychain
    for name in $(names); do
      if lookup "$name" >/dev/null; then echo "stored   $name"; else echo "missing  $name"; fi
    done
    ;;

  import)
    require_keychain
    file="${1:-}"
    if [ ! -f "$file" ]; then echo "usage: npm run secrets -- import FILE" >&2; exit 2; fi
    while IFS= read -r line || [ -n "$line" ]; do
      case "$line" in '' | '#'*) continue ;; esac
      case "$line" in *=*) ;; *) continue ;; esac
      name="${line%%=*}"
      name="${name#export }"
      value="${line#*=}"
      if ! known "$name"; then echo "skipped  $name (not in .env.example)" >&2; continue; fi
      case "$value" in
        \"*\") value="${value#\"}"; value="${value%\"}" ;;
        \'*\') value="${value#\'}"; value="${value%\'}" ;;
      esac
      case "$value" in
        '' | *[[:space:]]* | *\"* | *\'* | *\\*)
          echo "skipped  $name (empty, or has spaces or quotes: use npm run secrets -- set $name)" >&2
          continue
          ;;
      esac
      if store "$name" "$value"; then
        echo "imported $name"
      else
        echo "FAILED   $name" >&2
        exit 1
      fi
    done <"$file"
    ;;

  run)
    with=" "
    while [ $# -gt 0 ]; do
      case "$1" in
        --with)
          if [ $# -lt 2 ]; then echo "secrets: --with needs a NAME" >&2; exit 2; fi
          require_known "$2"
          with="$with$2 "
          shift 2
          ;;
        --) shift; break ;;
        *) break ;;
      esac
    done
    if [ $# -eq 0 ]; then
      echo "usage: bash scripts/secrets.sh run [--with NAME]... -- CMD [ARGS...]" >&2
      exit 2
    fi
    if has_keychain; then
      missing=""
      for name in $(names); do
        case "$name" in
          NEXT_PUBLIC_*) ;;
          *) case "$with" in *" $name "*) ;; *) continue ;; esac ;;
        esac
        if [ -n "${!name:-}" ]; then continue; fi
        if value="$(lookup "$name")"; then
          export "$name=$value"
        else
          missing="$missing $name"
        fi
      done
      if [ -n "$missing" ]; then
        echo "secrets: couldn't read$missing from your Keychain (not stored, or the Keychain is locked; npm run secrets -- list)" >&2
      fi
    fi
    exec "$@"
    ;;

  help | -h | --help) usage ;;

  *)
    echo "secrets: unknown command '$cmd'" >&2
    usage >&2
    exit 2
    ;;
esac
