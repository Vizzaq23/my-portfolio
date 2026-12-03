// Shared authored footprints: visible rocks and wreckage are real sailing obstacles.
export const seaRocks = [
  {x:228,y:70,scale:1.2},{x:485,y:48,scale:.9},
  {x:35,y:390,scale:1.1},{x:365,y:530,scale:.85},
  {x:792,y:444,scale:1.25},{x:500,y:530,scale:1},
  {x:798,y:194,scale:.8},
];
export const wreck = {x:466,y:119,scale:.8};
export const seaKings = [{x:420,y:470,small:false},{x:278,y:390,small:true}];
export const seaObstacles = [
  ...seaRocks.map(rock=>({x:rock.x,y:rock.y,rx:19*rock.scale,ry:10*rock.scale})),
  {...wreck,rx:25*wreck.scale,ry:12*wreck.scale},
  ...seaKings.map(king=>({x:king.x,y:king.y,rx:king.small?27:41,ry:king.small?9:13})),
];
