import type {Item} from './scenery';
import {NATURE_ART} from './natureArt';

/** The old sprite name remains the item/collision/sway category. These assignments are visual only. */
type Pick={sprite:string; scale:number; flip:0|1};
type Anchor=readonly [number,number,string,number?,(0|1)?];
const ridge: Anchor[] = [
  [831.7,116,'crag-fins',1],[904,187.4,'crag-table',.95],[770.5,369.5,'crag-scree',.9],
  [597.5,440.8,'crag-moss',1],[658.2,109.6,'crag-ridge',1.06],[920.6,227.7,'crag-copper',1],
  [724.5,99.1,'crag-split',.98],[860.5,557.9,'crag-slab',1],[741.8,564.5,'crag-moss',.96],
  [666,381.2,'crag-table',1],[843.7,177.4,'crag-ridge',.89],[682.4,309.7,'crag-slab',1],
  [623.4,511.1,'crag-scree',.92],
];
const desktop: Anchor[] = [
  ...ridge,
  // Windward specimens on the west coast have a coherent lean. Forest tenants are singled out.
  [67.9,281,'salt-lean',.94,0],[95.2,412.6,'salt-lean',.94,0],[89.4,159.7,'salt-lean',1.02,0],
  [86.8,526.6,'salt-lean',1,0],[125.4,564.6,'birch-fork',.95,0],
  [130,433,'birch-fork',1,0],[200,454,'oak-forked',.92,1],[169,486,'rowan-split',1.02,1],
  [411,66.7,'oak-spread',.96,1],[447.8,60.6,'birch-fork',1.12,0],
  [532,317,'owl-oak',1,0],[535,348,'river-willow',.88,0],
  [569,364,'river-willow',.94,1],[553.2,520.3,'alder-spires',.92,0],
  [604,156,'larch-loose',.94,0],[605.8,182.8,'fir-bent',.90,1],
  [685,87,'fir-snow',1.04,0],[734.8,76.1,'pine-crag',.86,0],[788,120,'fir-bent',1,0],
  [943,453,'snag-cinder',.95,0],[901,456.8,'pine-crag',.92,1],[874,433,'juniper-low',1.04,1],
  [1129,119,'fig-twisted',.93,0],[1168.5,120.1,'bush-jungle',.94,0],
  [1124,411,'archive-plane',.93,1],
];
const mobile: Anchor[] = [
  [48.1,728.3,'crag-moss',.93],[233.1,624.8,'crag-split',.94],
  [322,552.9,'crag-ridge',.96],[345.6,726.1,'crag-table',.94],
  [121.8,709,'crag-copper',.99],[74.1,247.8,'salt-lean',.92,0],[66,449.6,'salt-lean',.94,0],
  [199.9,510,'river-willow',.92,1],[226.3,502,'alder-spires',.92,0],[124.2,502.9,'birch-fork',.97,0],
  [255.6,591,'fir-snow',.95],[329.5,644.6,'pine-crag',.9],[306.6,656.9,'fir-bent',.88,1],
  [285.2,880.5,'snag-cinder',.94,0],[186.8,93.6,'fig-twisted',.87,1],[43,115.5,'fern-fan',.9,0],
  [291.1,943,'archive-plane',.86,0],[314.7,939.9,'alder-spires',.93,1],[364,1004.8,'archive-plane',.86,0],
];

const HIGHLAND = ['fir-spires','fir-bent','pine-crag','larch-loose','juniper-low'] as const;
const GROVE = ['oak-spread','oak-forked','birch-fork','rowan-split','alder-spires'] as const;
const ORCHARD = ['orchard-pippin','rowan-split','oak-spread','birch-fork'] as const;
const RIVER = ['river-willow','alder-spires','birch-fork','oak-forked'] as const;
const HILLS = ['crag-table','crag-split','crag-fins','crag-ridge','crag-scree','crag-moss','crag-copper','crag-slab'] as const;
const ROCK = ['rock-lichen','rock-flat','rock-chipped'] as const;
const BUSH = ['bush-hawthorn','bush-ferny','bush-berry'] as const;
const category = (k: string) => k === 'tree' || k === 'tree2' || k === 'pine' ? 'tree' : k;
const noise = (x:number,y:number) => {
  const a=Math.sin((x*12.9898+y*78.233)*.31)*43758.5453;
  return a-Math.floor(a);
};
const key = (x:number,y:number)=>`${x},${y}`;

function candidates(k:string,x:number,y:number,phone:boolean):readonly string[]|null {
  if(k==='hill')return HILLS;
  if(k==='rock')return ROCK;
  if(k==='bush')return (!phone&&x>1020&&y<300)|| (phone&&y<188)?['bush-jungle']:BUSH;
  if(k==='pine') {
    if(phone ? y>=820 : x>863&&y>414&&y<490)
      return ['juniper-low','pine-crag','fir-bent','larch-loose'];
    if(phone ? y<614 : y<155) return ['fir-snow','fir-spires','pine-crag','fir-bent','larch-loose'];
    return HIGHLAND;
  }
  if(k!=='tree'&&k!=='tree2')return null;
  if(phone ? y<188 : x>1020 && y<300) return ['fig-twisted','fern-fan'];
  if(phone ? y>920 : x>1020 && y>300) return ['archive-plane','alder-spires','oak-spread'];
  if(phone ? y>465 : x>485 && x<580 && y>170) return RIVER;
  if(phone ? x<90 : x<142 && y>210) return ['salt-lean','birch-fork','oak-spread','rowan-split'];
  if(phone ? x<178 : x<292 && y<250) return ORCHARD;
  return GROVE;
}

/** Art directs close neighbors rather than relying on random swaps: pin focal specimens first, choose the best
 * region-appropriate form at remaining positions, decline repeated adjacent silhouettes, and keep original anchors. */
export function natureAssignments(items:readonly Item[], phone=false):ReadonlyMap<string,Pick> {
  const pins=phone?mobile:desktop;
  const resolved=new Map<string,Pick>();
  const placed: {x:number;y:number;sprite:string;family:string}[]=[];
  const set=(k:string,x:number,y:number,p:Pick)=>{
    if(!NATURE_ART[p.sprite])throw new Error('Missing field drawing: '+p.sprite);
    resolved.set(key(x,y),p);placed.push({x,y,sprite:p.sprite,family:category(k)});
  };
  for(const [k,x,y,s,flip] of items){
    if(!candidates(k,x,y,phone))continue;
    const pin=pins.find(([px,py])=>Math.hypot(px-x,py-y)<1);
    if(pin) set(k,x,y,{sprite:pin[2],scale:s*(pin[3]??1),flip:pin[4]??flip});
  }
  for(const [k,x,y,s,flip] of [...items].sort((a,b)=>a[2]-b[2]||a[1]-b[1])){
    const palette=candidates(k,x,y,phone);
    if(!palette||resolved.has(key(x,y)))continue;
    const h=noise(x,y);
    let named=palette[0], best=-Infinity;
    for(let i=0;i<palette.length;i++){
      const sprite=palette[i];
      let weight=((i+h*palette.length)%palette.length)/palette.length;
      for(const neighbor of placed){
        if(neighbor.family!==category(k)||neighbor.sprite!==sprite)continue;
        const d=Math.hypot(x-neighbor.x,(y-neighbor.y)*.9);
        if(d<78)weight-=1.8*(1-d/82);
      }
      if(weight>best){best=weight;named=sprite;}
    }
    // A slight size change, not a mirrored clone, keeps the character of the grove. Canopies stay in their allotted space.
    const compact=['oak-forked','river-willow','fig-twisted','oak-spread'].includes(named)?.9:1;
    set(k,x,y,{sprite:named,scale:s*compact*(.94+.10*noise(y,x)),flip:named==='salt-lean'?0:flip});
  }
  return resolved;
}

export function naturePlacement(picks:ReadonlyMap<string,Pick>,k:string,x:number,y:number,scale:number,flip:0|1):Pick{
  return picks.get(key(x,y))??{sprite:k,scale,flip};
}

/** Small scene notes, curated around original rides/roads. Intentional open spaces remain empty. */
const WEST:Anchor[] = [
  [44,463,'detail-coast',.67,0],      // a shell in the old beach crescent
  [183,180,'detail-linen',.91,0],     // the clothesline behind the coastal cottages
  [116,546,'detail-wall',.92,0],      // an old orchard boundary in the near meadow
  [178,551,'detail-sprigs',.78,1],    // wildflowers by the lower field
  [423,400,'detail-fungi',.67,1],     // below the leafy stand, away from the roadway
  [556,452,'detail-reeds',1,0],       // the wet bend above the river mouth
  [571,479,'detail-stones',.82,0],    // shallows only, not a new crossing
];
const EAST:Anchor[] = [
  [640,135,'detail-cairn',.94,0],     // a small waymark below the first ridge
  [924,267,'detail-spring',.88,0],    // mineral pool in volcanic country
  [691,572,'detail-rubble',.94,0],    // ruins across the old castle grazing ground
  [853,532,'detail-fletch',.76,0],    // supplies by the woodland edge
  [1092,151,'detail-fungi',.70,0],    // the islet's understory
  [1176,433,'detail-archive',.83,0],  // the archive keepers' incoming crates
];
const PHONE:Anchor[] = [
  [70,82,'detail-fungi',.74,0], [341,180,'detail-cairn',.74,1],
  [81,289,'detail-linen',.64,0], [71,477,'detail-wall',.72,0],
  [98,519,'detail-reeds',.76,0], [136,532,'detail-stones',.76,0],
  [58,688,'detail-cairn',.74,0], [309,753,'detail-rubble',.76,1],
  [68,793,'detail-spring',.71,0], [335,983,'detail-archive',.75,0],
];
export function sceneryVignettes(phone=false):string{
  const pieces=phone?PHONE:[...WEST,...EAST];
  // Existing top-level land clipping retains beaches and prevents an overhanging toe from touching the sea.
  return `<g class="field-vignettes" aria-hidden="true">${pieces.map(([x,y,k,s=1,flip=0])=>
    `<use href="#hm-${k}" transform="translate(${x} ${y}) scale(${flip?-s:s} ${s})"/>`).join('')}</g>`;
}
