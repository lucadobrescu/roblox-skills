import { Composition, staticFile } from "remotion";
import { Promo, PromoData } from "./Promo";

// one composition per video: public/<id>.json built by build-promo.mjs
const VIDEOS = ["promo1"];

export const Root = () => (
  <>
    {VIDEOS.map((id) => (
      <Composition
        key={id}
        id={id}
        component={Promo}
        durationInFrames={300}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ data: { fps: 30, totalFrames: 300, endStart: 250, lines: [] } as PromoData }}
        calculateMetadata={async () => {
          const data: PromoData = await (await fetch(staticFile(`${id}.json`))).json();
          return { durationInFrames: data.totalFrames, props: { data } };
        }}
      />
    ))}
  </>
);
