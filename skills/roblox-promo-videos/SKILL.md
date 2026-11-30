---
name: roblox-promo-videos
description: Make viral "In This Town" style vertical promo Shorts/Reels for a Roblox game (built for Slurp the Sea) by filming the real game in Roblox Studio over MCP, adding an ElevenLabs pitched-up voiceover, word-timed captions, price pop-ups and an end card in Remotion, then writing YouTube and Instagram captions. Use when the user asks for promo videos, Shorts, Reels or ads for their Roblox game, "make N more videos", or "In This Town" videos.
---

# Roblox promo video pipeline

Output: 15-30 s vertical 1080x1920 MP4s, real game footage, Liam voice, captions, end card
("SLURP THE SEA! / PLAY NOW ON ROBLOX"), plus YouTube title/description and Instagram caption.

Templates live in `template/` next to this file. Copy them into a project folder, then `npm install`
(remotion 4.0.250, @remotion/cli, react 18.3.1). Needs ffmpeg and Google Chrome installed.

## 1. Story (do this first)

"In This Town" format: one town, one rule, one kid who's the underdog, then a twist that shows a
real game feature, then the call to action. 5-7 short lines, the last one names the game.
Each video should sell ONE real feature (upgrades, pets, skins, loot values, rebirth, oceans,
playing with friends). Never promise anything the game doesn't do; say what's staged.

Slurp the Sea facts (from `ReplicatedStorage.GameConfig`): straws Tiny -> Comet Trail (tier 1-14,
Black Hole = 11), skins SharkFin/CandyCane/Rainbow/Lava/Galaxy/GoldenKing/BubbleWand/Spyglass/
MoonJelly/SolarDragon, items Seashell $3 / Soggy Boot $1 / Fish $6 / Rubber Duck $12 / Bottle $25 /
Treasure Chest $100 / Golden Pearl $500, rebirth +50% loot, each ocean 8x bigger, friends +25% each,
pets Crab..Kraken from Sand/Pearl eggs, rides Rental/JetSki/Speedboat/Banana (4 seats).
Locations: Pip's pier/lobby (-2,58,926), shoreline slurp spot (178,49,-40), shop pad (218,57,18),
harbor race start (268,49,900), Coach Chug in the arena, Jet Ski Jenny at the harbor.

## 2. Voice (ElevenLabs connector)

Ask the user before generating (it spends credits, ~20-60 per line). Voice: Liam
`TX3LPaxmHKxFdv7VOQHJ`, model `eleven_v4`, `generations_count: 1`, one flow per batch.
The free plan has a per-minute limit (~25 generations): if a call fails with that error, stop,
film first, then generate the rest. Get URLs with `creative_get_generations` (max 4 ids per call)
and curl them to `voiceN/line_<i>.mp3`. Links expire after a few hours.

## 3. Filming in Studio (the hard part)

1. `list_roblox_studios`, `start_stop_play` true, then run `template/studio/promo_helper.lua`
   on the **Client** with `execute_luau`. It hides the HUD, sets max graphics and `_G.Promo`.
2. **Studio must be the front window.** If it's covered or minimized, recordings come out blank
   (dark screen, only Roblox menu icons). Ask the user to click into Studio and leave it there
   for the whole shoot. A timed-out `screen_capture` can also kill rendering: restart Studio.
3. The helper reports fps. At ~15 fps it sets `slow = 3` (moves recorded at 1/3 speed): give
   those clips `"rate": 3` in the edit. At 60 fps `slow = 1` and rate 1.
4. The camera is rolled 90 degrees so the landscape viewport records a sharp portrait frame.
   Each shot: `Promo.set(start)`, `video_capture` start, `Promo.cam(...)`, `video_capture` stop,
   then `./grabp.sh <capture-dir-id> <name>` rotates it upright into `footage/<name>.mp4`.
   Batch the three calls per shot in one message; check one frame per clip with ffmpeg + Read.
5. Real drinking needs the server attribute: on the **Server** run
   `game.Players:GetPlayers()[1]:SetAttribute("InMatch", true)`, place the player where the
   `NearWater` attribute turns true, then `Promo.drink(true)`.
6. Helper tools: `straw(tier or skinKey)`, `place(pos, look)`, `item(name,pos,scale)` display loot,
   `flash(cf,size,dur)`, `drain/refill(y1,y2,step)` lagoon, `pet(id,offset,anchorModel)`.
7. Gotchas: in-world BillboardGui price tags record sideways (use edit badges instead); neon
   items blow out to white up close (use Glass + gold color); huge straws (tier 11) block the lens,
   film from high/side; check `Promo` ground with raycasts so the camera isn't inside a dune.
8. Stop the playtest at the end: all filming changes are client-only and reset. Nothing saves.

## 4. Edit (Remotion)

Per video write `promoN.json` (see `template/promo-example.json`):
`{ pitch, endCardSeconds, lines: [ { text, badge?, hold?, clips: [ { file, from|endAt, rate?, share? } ] } ] }`
- `text` = exactly what the voice says (captions are timed to it, 3 words at a time).
- `badge` = big green pop-up like "$500", "+50%", "8x".
- `from`/`endAt` = seconds into the source clip; `share` splits a line across clips.

Add the id to `VIDEOS` in `src/Root.tsx`, then:
```
node build-promo.mjs promoN.json voiceN promoN
npx tsc --noEmit
npx remotion render src/index.ts promoN out/promoN.mp4 --gl=angle --browser-executable="C:\Program Files\Google\Chrome\Application\chrome.exe" --chrome-mode=chrome-for-testing
ffmpeg -y -i out/promoN.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k out/final_promoN.mp4
```
Check an 8-frame strip of every final video before sending; send with `SendUserFile`.

## 5. Captions

For each video write into `descriptions.md`:
- YouTube: title under 100 chars with `#roblox`, description with the story, a question for
  comments, the game link `https://www.roblox.com/games/118324407254836`, 6 hashtags incl. `#shorts`.
- Instagram: hook first line, short story, question, "link in bio", max 5 hashtags.

## Report

Say what's real gameplay vs staged (display items, scripted boats, clones), credits spent, that
you haven't heard the audio, and that the playtest was stopped.
