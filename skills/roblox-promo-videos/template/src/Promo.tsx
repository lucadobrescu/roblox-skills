import { AbsoluteFill, Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

type Clip = { file: string; startFrame: number; durFrames: number; fromFrame: number; focus: number; rate?: number };
type PLine = { text: string; badge?: string; file: string; startFrame: number; voiceFrames: number; lenFrames: number; clips: Clip[] };
export type PromoData = { fps: number; totalFrames: number; endStart: number; assets?: string; lines: PLine[] };

const font = "'Arial Black', 'Arial Rounded MT Bold', sans-serif";

const Shot = ({ c }: { c: Clip }) => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [0, c.durFrames], [1.04, 1.12]);
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
      <OffthreadVideo src={staticFile(c.file)} startFrom={c.fromFrame} playbackRate={c.rate ?? 1} muted
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${c.focus}% 50%`, transform: `scale(${zoom})` }} />
    </AbsoluteFill>
  );
};

const Caption = ({ l }: { l: PLine }) => {
  const f = useCurrentFrame();
  const words = l.text.split(" ");
  // show 3 words at a time, timed across the voice
  const per = l.voiceFrames / words.length;
  const wi = Math.min(words.length - 1, Math.max(0, Math.floor(f / per)));
  const chunk = Math.floor(wi / 3);
  const shown = words.slice(chunk * 3, chunk * 3 + 3);
  const pop = spring({ frame: f - chunk * 3 * per, fps: 30, config: { damping: 12, stiffness: 200 } });
  if (f > l.voiceFrames + 8) return null;
  return (
    <div style={{ position: "absolute", top: "58%", width: "100%", display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "0 28px",
      padding: "0 70px", boxSizing: "border-box", transform: `scale(${0.85 + 0.15 * pop})` }}>
      {shown.map((w, i) => {
        const active = chunk * 3 + i === wi;
        return (
          <span key={i} style={{ fontFamily: font, fontSize: 104, lineHeight: 1.1, color: active ? "#ffd84d" : "#fff",
            WebkitTextStroke: "14px #13233a", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>{w.toUpperCase()}</span>
        );
      })}
    </div>
  );
};

// big price/label pop-up above the caption
const Badge = ({ text }: { text: string }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - 4, fps: 30, config: { damping: 8, stiffness: 180 } });
  return (
    <div style={{ position: "absolute", top: "30%", width: "100%", textAlign: "center", transform: `scale(${s}) rotate(-6deg)`,
      fontFamily: font, fontSize: 170, color: "#7dff7a", WebkitTextStroke: "18px #13233a", paintOrder: "stroke fill",
      textShadow: "0 14px 0 rgba(0,0,0,0.35)" }}>{text}</div>
  );
};

const EndCard = () => {
  const f = useCurrentFrame();
  const s = spring({ frame: f, fps: 30, config: { damping: 9, stiffness: 140 } });
  const s2 = spring({ frame: f - 10, fps: 30, config: { damping: 10, stiffness: 160 } });
  const wobble = Math.sin(f / 6) * 2;
  return (
    <AbsoluteFill style={{ background: `rgba(10,40,80,${0.62 * Math.min(1, f / 8)})`, alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div style={{ transform: `scale(${s}) rotate(${wobble - 3}deg)`, fontFamily: font, fontSize: 150, lineHeight: 0.95, textAlign: "center",
        color: "#4fd3ff", WebkitTextStroke: "18px #13233a", paintOrder: "stroke fill", textShadow: "0 16px 0 #0b1b2e" }}>
        SLURP<br />THE SEA!
      </div>
      <div style={{ marginTop: 60, transform: `scale(${s2})`, background: "#ffd84d", borderRadius: 40, padding: "26px 60px", border: "10px solid #13233a",
        fontFamily: font, fontSize: 64, color: "#13233a", boxShadow: "0 12px 0 #0b1b2e" }}>
        PLAY NOW ON ROBLOX
      </div>
    </AbsoluteFill>
  );
};

export const Promo = ({ data }: { data: PromoData }) => {
  const { lines, endStart } = data;
  const a = data.assets ?? "promo";
  const clips = lines.flatMap((l) => l.clips);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {clips.map((c) => (
        <Sequence key={c.file + c.startFrame} from={c.startFrame} durationInFrames={c.durFrames}>
          <Shot c={c} />
        </Sequence>
      ))}
      <Audio src={staticFile(`${a}/music.mp3`)} volume={0.22} />
      {lines.map((l) => (
        <Sequence key={l.file} from={l.startFrame}>
          <Audio src={staticFile(l.file)} />
        </Sequence>
      ))}
      {clips.slice(1).map((c) => (
        <Sequence key={"w" + c.startFrame} from={Math.max(0, c.startFrame - 4)} durationInFrames={20}>
          <Audio src={staticFile(`${a}/whoosh.mp3`)} volume={0.5} />
        </Sequence>
      ))}
      {lines.map((l) => (
        <Sequence key={"c" + l.file} from={l.startFrame} durationInFrames={l.lenFrames}>
          <Caption l={l} />
        </Sequence>
      ))}
      {lines.filter((l) => l.badge).map((l) => (
        <Sequence key={"b" + l.file} from={l.startFrame} durationInFrames={l.lenFrames}>
          <Badge text={l.badge!} />
        </Sequence>
      ))}
      <Sequence from={endStart}>
        <Audio src={staticFile(`${a}/pop.mp3`)} volume={0.7} />
        <EndCard />
      </Sequence>
    </AbsoluteFill>
  );
};
