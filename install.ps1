# Installs all Roblox skills into ~/.claude/skills and ~/.agents/skills
$src = Join-Path $PSScriptRoot 'skills'
foreach ($dest in @("$HOME\.claude\skills", "$HOME\.agents\skills")) {
  New-Item -ItemType Directory -Force $dest | Out-Null
  Get-ChildItem $src -Directory | ForEach-Object { Copy-Item $_.FullName $dest -Recurse -Force }
}
Write-Host "Installed $((Get-ChildItem $src -Directory).Count) skills. Restart Claude Code."
