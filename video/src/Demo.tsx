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
    <Audio src={staticFile("audio/music.wav")} />
  </AbsoluteFill>
);
