#!/bin/sh
# Installs all Roblox skills into ~/.claude/skills and ~/.agents/skills
here=$(cd "$(dirname "$0")" && pwd)
for dest in "$HOME/.claude/skills" "$HOME/.agents/skills"; do
  mkdir -p "$dest"; cp -r "$here"/skills/* "$dest"/
done
echo "Installed. Restart Claude Code."
