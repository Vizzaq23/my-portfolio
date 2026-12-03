import styles from "./map-wave.module.css";
import SeaLife from "./SeaLife";
import PirateShips from "./PirateShips";
import OceanScenery from "./OceanScenery";

function OceanTraffic() {
  return <g pointerEvents="none">
    <g data-water-skiff="" transform="translate(347 425)">
      <image href="/worlds/archipelago/ocean-upgrade/skiff.png" x="-14" y="-27" width="28" height="28" style={{imageRendering:"pixelated"}}/>
    </g>
  </g>;
}

export default function IslandTerrain() {
  return <svg className={styles.terrainArt} viewBox="0 0 840 560" aria-hidden="true" focusable="false">
    <SeaLife/>
    <OceanScenery/>
    <PirateShips/>
    <OceanTraffic/>
    <g className={styles.gulls} fill="none" stroke="#fff2d0" strokeWidth="1.5">
      <path d="m0 1 3-1 3 2 3-3 3-1"/><path d="m-9 7 2-1 2 1 2-2 2-1"/>
    </g>
  </svg>;
}
