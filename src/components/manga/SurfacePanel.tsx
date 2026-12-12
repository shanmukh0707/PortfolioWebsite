import { SurfaceMap } from "../skills/SurfaceMap";
import type { StackModel } from "../skills/stack-model";
import { copy } from "./copy";
import { SectionHead } from "./Title";

/** The attack surface, kept as it works (skills/SurfaceMap, untouched), set straight into the page with no frame. */
export function SurfacePanel({ model }: { model: StackModel }) {
  return (
    <section id="surface" className="m-sec surface" data-chapter={`3|${copy.chapters[3].label}`} aria-labelledby="surface-title">
      <div className="m-wrap">
        <SectionHead no={3} label={copy.chapters[3].label} id="surface-title" title={copy.surface.title} sub={copy.surface.sub} />
        <div className="surface-map" data-reveal="rise">
          <SurfaceMap model={model} />
        </div>
      </div>
    </section>
  );
}
