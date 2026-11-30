import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";

// usage: node build-promo.mjs [config.json] [voiceDir] [outName]
// needs raw voice files <voiceDir>/line_<i>.mp3; writes public/<outName>.json and public/<outName>/*
const [cfgPath = "promo.json", voiceDir = "voice", outName = "promo"] = process.argv.slice(2);
const FPS = 30;
const cfg = JSON.parse(readFileSync(cfgPath, "utf8"));
mkdirSync(`public/${outName}`, { recursive: true });

const ff = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
const dur = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());

let cursor = 0.3;
const lines = cfg.lines.map((l, i) => {
  const raw = `${voiceDir}/line_${i}.mp3`;
  if (!existsSync(raw)) throw new Error("missing " + raw);
  const out = `${outName}/voice_${i}.mp3`;
  // pitch up, then trim leading/trailing silence
  ff(["-i", raw, "-af",
    `asetrate=44100*${cfg.pitch},aresample=44100,silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse`,
    `public/${out}`]);
  const d = dur(`public/${out}`);
  const len = d + (l.hold ?? 0) + 0.3;
  const startFrame = Math.round(cursor * FPS);
  const lenFrames = Math.round(len * FPS);
  // split the line's time across its clips; rate = source seconds per output second
  let acc = 0;
  const shares = l.clips.map((c) => c.share ?? 1 / l.clips.length);
  const clips = l.clips.map((c, k) => {
    const rate = c.rate ?? 1;
    const src = `footage/${c.file}.mp4`;
    const pub = `${outName}/${c.file}.mp4`;
    if (!existsSync(`public/${pub}`)) copyFileSync(src, `public/${pub}`);
    const f = k === l.clips.length - 1 ? lenFrames - acc : Math.round(lenFrames * shares[k]);
    const need = (f / FPS) * rate;
    const avail = dur(src);
    let from = c.endAt != null ? c.endAt - need : (c.from ?? 0);
    from = Math.max(0, Math.min(from, avail - need - 0.05));
    const clip = { file: pub, startFrame: startFrame + acc, durFrames: f, fromFrame: Math.round(from * FPS), focus: c.focus ?? 50, rate };
    acc += f;
    return clip;
  });
  cursor += len;
  return { text: l.text, badge: l.badge, file: out, startFrame, voiceFrames: Math.ceil(d * FPS), lenFrames, clips };
});

const endStart = Math.round(cursor * FPS) - Math.round(0.6 * FPS);
const totalFrames = endStart + Math.round(cfg.endCardSeconds * FPS);
// stretch the last clip to cover the end card
const last = lines[lines.length - 1].clips.at(-1);
last.durFrames = totalFrames - last.startFrame;

// sound: whoosh for cuts, pop for the end card, a light beat
const secs = Math.ceil(totalFrames / FPS) + 1;
ff(["-f", "lavfi", "-i", "anoisesrc=d=0.5:c=pink:a=0.6", "-af", "bandpass=f=900:w=600,afade=t=in:d=0.08,afade=t=out:st=0.15:d=0.35,volume=0.7", `public/${outName}/whoosh.mp3`]);
ff(["-f", "lavfi", "-i", "aevalsrc=0.6*sin(2*PI*t*(500+900*t))*exp(-3*t):d=0.7:s=44100", `public/${outName}/pop.mp3`]);
ff(["-f", "lavfi", "-i",
  `aevalsrc='0.55*sin(2*PI*55*t)*exp(-14*mod(t,0.5))+0.05*(sin(2*PI*261.6*t)+sin(2*PI*329.6*t)+sin(2*PI*392*t))*(0.6+0.4*sin(2*PI*0.5*t))+0.04*sin(2*PI*523.2*t)*exp(-8*mod(t+0.25,0.5))':d=${secs}:s=44100`,
  "-af", "volume=0.9", `public/${outName}/music.mp3`]);

writeFileSync(`public/${outName}.json`, JSON.stringify({ fps: FPS, totalFrames, endStart, assets: outName, lines }, null, 2));
console.log(`OK ${lines.length} lines, ${totalFrames} frames (${(totalFrames / FPS).toFixed(1)}s)`);
