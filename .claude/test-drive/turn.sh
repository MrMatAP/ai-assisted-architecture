#!/usr/bin/env bash
# One turn of a test-drive persona (see README.md):
#   .claude/test-drive/turn.sh <persona> <release tag> "<goal for this turn>"
# Runs a headless agent session as the persona, in the persona's own clone of the example repository, with the
# persona's GitHub identity and the plugin of the given methodology release. Prints the transcript and keeps it in
# $AIA_TEST_DRIVE_HOME/logs (default ~/aia-test-drive).
set -euo pipefail

die() { echo "turn.sh: $*" >&2; exit 2; }

[ $# -eq 3 ] || die 'usage: turn.sh <persona> <release tag> "<goal>"'
persona=$1 tag=$2 goal=$3
here=$(cd "$(dirname "$0")" && pwd)
def="$here/../agents/test-drive-$persona.md"
[ -f "$def" ] || die "no persona $persona (expected $def)"
identity=$(sed -n 's/^identity: //p' "$def")
name=$(sed -n 's/^Sign as `— \([^,]*\),.*/\1/p' "$def")
[ -n "$identity" ] && [ -n "$name" ] || die "$def needs identity: and a 'Sign as' line"
# The persona's model (front-matter model:), overridden for one turn by AIA_TEST_DRIVE_MODEL.
model=${AIA_TEST_DRIVE_MODEL:-$(sed -n 's/^model: //p' "$def")}
model=${model:-sonnet}

repo=MrMatAP/ai-assisted-architecture-example
methodology=https://github.com/MrMatAP/ai-assisted-architecture.git
work=${AIA_TEST_DRIVE_HOME:-$HOME/aia-test-drive}
config=$HOME/.config/aia-test-drive
unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN

login_of() { GH_CONFIG_DIR="$config/gh-$1" gh api user --jq "$2" 2>/dev/null || die "the $1 identity is not logged in (see README.md, Setup)"; }
owner_login=$(login_of owner .login)
# The maintainer's identity must be the restricted token in its own hosts.yml, never the shared keychain entry.
GH_CONFIG_DIR="$config/gh-owner" gh auth status 2>&1 | grep -q 'gh-owner/hosts.yml' \
    || die "the owner identity must use --insecure-storage (see README.md, Setup)"
machine_login=$(login_of machine .login)
export GH_CONFIG_DIR="$config/gh-$identity"
login=$(login_of "$identity" .login)
uid=$(login_of "$identity" .id)

mkdir -p "$work/methodology" "$work/logs"
plugin="$work/methodology/$tag"
[ -d "$plugin" ] || git -c advice.detachedHead=false clone -q --depth 1 --branch "$tag" "$methodology" "$plugin" 2>/dev/null
[ -f "$plugin/plugins/aia/.claude-plugin/plugin.json" ] || die "$tag has no plugin"

clone="$work/$persona"
[ -d "$clone/.git" ] || gh repo clone "$repo" "$clone" -- -q
git -C "$clone" config user.name "$name (aia test drive)"
git -C "$clone" config user.email "$uid+$login@users.noreply.github.com"
# Push only through this persona's identity, never through the maintainer's global credentials.
git -C "$clone" config --local --unset-all credential.helper 2>/dev/null || true
git -C "$clone" config --local credential.helper ''
git -C "$clone" config --local --add credential.helper '!gh auth git-credential'

prompt=$(mktemp)
trap 'rm -f "$prompt"' EXIT
{
    cat "$here/persona-rules.md"
    echo
    awk 'n >= 2 { print } /^---$/ { n++ }' "$def"
    echo
    echo "## Context for this turn"
    echo
    echo "- You act on GitHub as \`$login\`; your working folder is \`$clone\`, a clone of \`$repo\`."
    echo "- Ada, Priya and Erin act as \`$owner_login\`; Ravi and Felix as \`$machine_login\`. Olu has no GitHub account."
    echo "- Methodology release under test: \`$tag\`. Its plugin is loaded for this session; its skills are \`/aia:*\`."
} > "$prompt"

log="$work/logs/$(date +%Y%m%d-%H%M%S)-$persona.md"
echo "turn.sh: $name as $login, $tag, $model, log $log" >&2
cd "$clone"
# No MCP servers at all: the maintainer's account connectors (GitHub among them) would bypass the restricted token.
ENABLE_CLAUDEAI_MCP_SERVERS=false claude -p "$goal" \
    --strict-mcp-config --mcp-config '{"mcpServers":{}}' \
    --append-system-prompt "$(cat "$prompt")" \
    --model "$model" \
    --plugin-dir "$plugin/plugins/aia" \
    --setting-sources project,local \
    --settings "$here/persona-settings.json" \
    --permission-mode dontAsk \
    --output-format text < /dev/null | { echo "<!-- model: $model, release: $tag -->"; cat; } | tee "$log"
