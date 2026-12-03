/** MagicPixel props cropped to the original playable collision footprints. */
export function MeadowPlatform(){
  return <svg className="platform-pixel-tile" viewBox="4 33 120 64" width="72" height="32" preserveAspectRatio="none" focusable="false">
    <image href="/worlds/home-magicpixel/platform-detail.png" width="128" height="128" style={{imageRendering:"pixelated"}} />
  </svg>;
}
export function GardenPipe(){
  return <svg viewBox="19 7 90 116" width="80" height="80" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <image href="/worlds/home-magicpixel/pipe-detail.png" width="128" height="128" style={{imageRendering:"pixelated"}} />
  </svg>;
}
export function CastleStone({moss=false}:{moss?:boolean}){
  return <svg viewBox="0 0 11 11" width="22" height="22" aria-hidden="true" shapeRendering="crispEdges" focusable="false">
    <path fill="#5f4d43" d="M0 0h11v11H0Z"/>
    <path fill="#b49a84" d="M1 1h9v9H1Z"/>
    <path fill="#d3bda6" d="M1 1h9v2H3v5H1Z"/>
    <path fill="#977f6b" d="M3 4h6v5H3Z"/>
    <path fill="#7a6455" d="M9 3h1v7H2V9h7Z"/>
    <path fill="#f8e2b4" d="M2 1h3v1H2Z"/>
    <path fill="#5f4d43" d="M6 2h1v2h1v1H6Z" opacity=".45"/>
    {moss&&<><path fill="#427035" d="M0 0h7v1H4v2H2V1H0Z"/><path fill="#79b055" d="M1 0h3v1H1Z"/></>}
  </svg>;
}
