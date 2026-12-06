import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { FPS, scene } from "./lib";
import { Activity, Brand, Create, Hook, Outro, Paid, Pay, Settle } from "./scenes";

const S: [string, React.FC][] = [["hook", Hook], ["brand", Brand], ["create", Create], ["pay", Pay], ["settle", Settle], ["paid", Paid], ["activity", Activity], ["outro", Outro]];

export const Demo = () => (
  <AbsoluteFill style={{ background: "#0a1310" }}>
    {S.map(([id, Comp]) => {
      const s = scene(id);
      return <Sequence key={id} from={Math.round(s.from * FPS)} durationInFrames={Math.round(s.dur * FPS)}><Comp /></Sequence>;
    })}
    {/* narration */}
    {S.map(([id]) => { const s: any = scene(id); return s.vo ? <Sequence key={"vo-" + id} from={Math.round((s.from + s.voAt) * FPS)}><Audio src={staticFile(`vo/${s.vo}.mp3`)} volume={1} /></Sequence> : null; })}
    {/* music sits under the voice */}
    <Audio src={staticFile("audio/music.wav")} volume={0.32} />
  </AbsoluteFill>
);
