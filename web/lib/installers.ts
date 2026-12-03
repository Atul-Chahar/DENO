/**
 * The one-line installers behind `curl … /install.sh | bash` and `irm … /install.ps1 | iex`.
 * They only add the deno-studio plugin to Claude Code (MCP server, video skills, `studio` command) and check
 * Node. No downloads of their own, no admin rights, nothing outside Claude Code's own plugin commands.
 * Each script is wrapped in one function that runs at the very end, so a cut-off download runs nothing.
 */
import { BRAND } from '@/lib/v2/content';
import { MCP_URL, PLUGIN_REPO, SITE_URL } from '@/lib/site';

export const INSTALL_SH_SCRIPT = `#!/usr/bin/env bash
# ${BRAND} installer for Claude Code (macOS and Linux): ${SITE_URL}/install.sh
# Adds the deno-studio plugin: the ${BRAND} MCP server, the video skills and the "studio" command.
set -u

kinora_install() {
  say() { printf '  %s\\n' "$1"; }
  echo
  echo "${BRAND}: adding the video studio to Claude Code"
  echo

  if ! command -v claude >/dev/null 2>&1; then
    say "Claude Code is not installed yet. Install it from https://claude.com/claude-code"
    say "then run this line again."
    return 1
  fi

  if command -v node >/dev/null 2>&1; then
    major="$(node --version | sed 's/^v//; s/\\..*//')"
    if [ "\${major:-0}" -lt 22 ] 2>/dev/null; then
      say "Node $(node --version) found. Rendering needs Node 22 or newer: https://nodejs.org"
    fi
  else
    say "Node.js is not installed. Rendering needs Node 22 or newer: https://nodejs.org"
  fi

  say "Adding the ${BRAND} marketplace..."
  # Already added before? Then refresh it, so a second run picks up the newest version.
  claude plugin marketplace add ${PLUGIN_REPO} >/dev/null 2>&1 || claude plugin marketplace update deno >/dev/null 2>&1 || true

  say "Installing the deno-studio plugin..."
  if ! claude plugin install deno-studio@deno; then
    echo
    say "That did not work. Open Claude Code and type these two lines instead:"
    say "  /plugin marketplace add ${PLUGIN_REPO}"
    say "  /plugin install deno-studio@deno"
    return 1
  fi
  claude plugin update deno-studio@deno >/dev/null 2>&1 || true

  echo
  echo "Done. Start a new chat in Claude Code (or quit and reopen it) and ask for a video, for example:"
  echo "  Find what is going viral in my niche and make me one like it"
  echo "The first time, Claude opens your browser to sign in. A free account is enough to start."
  echo
  echo "Using Claude Desktop or another app? Add the MCP server instead: ${MCP_URL}"
  echo
}

kinora_install
`;

export const INSTALL_PS1_SCRIPT = `# ${BRAND} installer for Claude Code (Windows): ${SITE_URL}/install.ps1
# Adds the deno-studio plugin: the ${BRAND} MCP server, the video skills and the "studio" command.
& {
  function Say([string]$m) { Write-Host "  $m" }
  Write-Host ""
  Write-Host "${BRAND}: adding the video studio to Claude Code"
  Write-Host ""

  if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
    Say "Claude Code is not installed yet. Install it from https://claude.com/claude-code"
    Say "then run this line again."
    return
  }

  if (Get-Command node -ErrorAction SilentlyContinue) {
    $v = (& node --version) -replace '^v', ''
    $major = 0
    [void][int]::TryParse(($v -split '\\.')[0], [ref]$major)
    if ($major -lt 22) { Say "Node v$v found. Rendering needs Node 22 or newer: https://nodejs.org" }
  } else {
    Say "Node.js is not installed. Rendering needs Node 22 or newer: https://nodejs.org (or: winget install OpenJS.NodeJS.LTS)"
  }

  Say "Adding the ${BRAND} marketplace..."
  & claude plugin marketplace add ${PLUGIN_REPO} *> $null
  if ($LASTEXITCODE -ne 0) { & claude plugin marketplace update deno *> $null }

  Say "Installing the deno-studio plugin..."
  & claude plugin install deno-studio@deno
  if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Say "That did not work. Open Claude Code and type these two lines instead:"
    Say "  /plugin marketplace add ${PLUGIN_REPO}"
    Say "  /plugin install deno-studio@deno"
    return
  }
  & claude plugin update deno-studio@deno *> $null

  Write-Host ""
  Write-Host "Done. Start a new chat in Claude Code (or quit and reopen it) and ask for a video, for example:"
  Write-Host "  Find what is going viral in my niche and make me one like it"
  Write-Host "The first time, Claude opens your browser to sign in. A free account is enough to start."
  Write-Host ""
  Write-Host "Using Claude Desktop or another app? Add the MCP server instead: ${MCP_URL}"
  Write-Host ""
}
`;
