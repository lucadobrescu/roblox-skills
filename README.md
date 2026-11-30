# Roblox skills bundle

Ten Roblox skills for Claude Code in one repo: characters, datastores, luau, luau-core, networking, physics, promo-videos, simulator-economy, studio-workflow, ui.

`roblox-promo-videos` makes "In This Town" style vertical promo Shorts/Reels by filming the real game in Roblox Studio (Studio MCP), adding an ElevenLabs voiceover, and editing captions and an end card in Remotion. Its `template/` folder holds the Remotion editor and the Studio filming helper. Needs ffmpeg, Node and Google Chrome.

Install on a new PC:

```powershell
git clone https://github.com/lucadobrescu/roblox-skills; cd roblox-skills; ./install.ps1
```

Or on macOS/Linux: `./install.sh`. Restart Claude Code afterwards.

Credit: `roblox-luau-core` is from TabooHarmony/roblox-brain; `roblox-characters` is from gamedev-skills/awesome-gamedev-agent-skills. The rest came via the skills CLI from other authors.
