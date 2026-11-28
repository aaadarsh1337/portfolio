import { useMemo } from "react";
import { mergePetConfig, type DeepPartial, type PetConfig } from "./petConfig";
import { RetroPetSprite } from "./RetroPetSprite";
import { usePetEngine } from "./usePetEngine";
import "./pet.css";

export interface RetroPetProps {
  /** Override appearance, movement, or behavior frequency settings cleanly. */
  config?: DeepPartial<PetConfig>;
}

export function RetroPet({ config: overrides }: RetroPetProps) {
  const config = useMemo(() => mergePetConfig(overrides), [overrides]);
  const pet = usePetEngine(config);

  return (
    <aside className="rmp-stage" aria-label="Kuro-Neko companion" data-palette={config.appearance.palette}>
      <span className="rmp-sr" role="status" aria-live="polite">
        {pet.announcement}
      </span>

      <div
        className={`rmp-actor${pet.yielding ? " is-yielding" : ""}`}
        style={{ transform: `translate3d(${Math.round(pet.x)}px, ${Math.round(pet.y)}px, 0)` }}
      >
        {pet.glyph && (
          <span className="rmp-blip" aria-hidden="true">
            {pet.glyph}
          </span>
        )}

        <button
          type="button"
          className="rmp-pet__btn"
          onClick={pet.triggerClick}
          aria-label={`Kuro-Neko (${pet.state}). Activate to pet.`}
          title="Kuro-Neko"
        >
          <RetroPetSprite
            state={pet.state}
            animFrame={pet.animFrame}
            opticOffset={pet.opticOffset}
            blinking={pet.blinking}
            facing={pet.facing}
            pixelScale={pet.pixelScale}
            showGroundShadow={config.appearance.showGroundShadow}
          />
        </button>
      </div>
    </aside>
  );
}

export default RetroPet;
