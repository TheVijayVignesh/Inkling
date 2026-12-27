/** One camera clock. No view switch or wall replacement on the way in. */
import {DOOR_MS, DOORS, SCENE_DOORS, openingRect, throughScale, type Opening} from './doors';
import {ramp, travelAt, type Travel} from './travel';

export function shotAt(tr: Travel, now: number) {
  const ms = Math.max(0,(now-tr.t0)*tr.pace);
  const at = travelAt(tr,tr.t0+ms/tr.pace);
  const move = ramp(ms,[DOOR_MS.crossAt,DOOR_MS.end]);
  const opening = openingRect(DOORS[tr.id],tr.W,tr.H);
  const push = 1 + (throughScale(DOORS[tr.id],opening,tr.W,tr.H)*1.52-1)*move;
  // The same world-space target stays over the same screen-space point; only focal length changes.
  const cam = {s:at.cam.s*push, x:tr.focus.x + (at.cam.x-tr.focus.x)/push, y:tr.focus.y+(at.cam.y-tr.focus.y)/push};
  const openingStart = tr.id==='sql'?DOOR_MS.vaultOpenAt:DOOR_MS.openAt;
  return {...at,cam,ms,move,extent:ramp(ms,[950,1680]),open:ramp(ms,[openingStart,DOOR_MS.openEnd]),release:ramp(ms,[DOOR_MS.unlatch,openingStart]),finished:ms>=DOOR_MS.end};
}
export type ShotFrame = ReturnType<typeof shotAt>;

/** Leaf transforms and the gap they really expose, both in original 600-unit door-art space. */
export function leafPose(id:string,p:number,h:number) {
  const motion=DOORS[id].motion;
  const left=(a:number)=>`scale(${a} 1)`;
  const right=(a:number)=>`translate(${600*(1-a)} 0) scale(${a} 1)`;
  const c=Math.max(0, Math.cos(p*Math.PI/2));
  if(motion==='slide')return {a:`translate(${-300*p} 0)`,b:`translate(${300*p} 0)`,gap:{x:300*(1-p),y:0,w:600*p,h}};
  if(motion==='rise')return {a:`translate(0 ${-h*p})`,gap:{x:0,y:h*(1-p),w:600,h:h*p}};
  if(motion==='swing1')return {a:right(c),gap:{x:0,y:0,w:600*(1-c),h}};
  if(motion==='vault')return {a:left(c),gap:{x:600*c,y:0,w:600*(1-c),h}};
  return {a:left(c),b:right(c),gap:{x:300*c,y:0,w:600*(1-c),h}};
}

/** The screen-space aperture is obtained from the live original SVG. It includes actual Safari rounding, CSS zoom,
 *  scroll offset and the landmark hover lift; the room is never independently centered. */
export function measuredOpening(door: SVGGElement):Opening|null {
  // Safari's getScreenCTM does not always account for the CSS zoom used by the map sharpener.
  const r=door.querySelector<SVGPathElement>('.door-aperture')?.getBoundingClientRect();
  return r && r.width>0 && r.height>0 ? {x:r.x,y:r.y,w:r.width,h:r.height} : null;
}

type Point=[number,number];
/** Intersect the aperture silhouette and the actual open gap. One clip on the room works even in WebKit. */
export function gapPolygon(id:string,b:Opening,g:Opening,dh:number):string {
  const inset=b.w/SCENE_DOORS[id].w*.46;
  const x=b.x+inset,y=b.y+inset,w=b.w-2*inset,h=b.h-2*inset;
  let poly:Point[];
  const shape=DOORS[id].shape;
  if(shape==='round'){
    const r=Math.min(w,h)/2,cx=x+w/2,cy=y+h/2,rx=b.w/2,ry=b.h/2;
    const edge:Point[]=[], inside:Point[]=[];
    for(let i=0;i<=96;i++){
      const a=Math.PI*i/96,v=cy-r*Math.cos(a),horiz=r*Math.sin(a);
      const rimR=cx+horiz, rimL=cx-horiz;
      const leafR=b.x+(g.x/600)*(rx+rx*Math.sqrt(Math.max(0,1-((v-b.y-ry)/ry)**2)));
      edge.push([rimR,v]);
      inside.push([Math.max(rimL,Math.min(rimR,leafR-1)),v]);
    }
    poly=[...edge,...inside.reverse()];
    return 'polygon('+poly.map(([a,b])=>a.toFixed(2)+'px '+b.toFixed(2)+'px').join(',')+')';
  }else if(shape==='arch'){
    const r=w/2;
    poly=Array.from({length:49},(_,i)=>{const a=Math.PI+i/48*Math.PI;return [x+r+r*Math.cos(a),y+r+r*Math.sin(a)]});
    poly.push([x+w,y+h],[x,y+h]);
  }else poly=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  const left=b.x+b.w*g.x/600,right=left+b.w*g.w/600;
  const top=b.y+b.h*g.y/dh,bottom=top+b.h*g.h/dh;
  const eps=Math.min(1.2,(right-left)*.06,(bottom-top)*.06);
  for(const [axis,edge,sign] of [[0,left-eps,1],[0,right+eps,-1],[1,top-eps,1],[1,bottom+eps,-1]] as const){
    const next:Point[]=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],q=poly[(i+1)%poly.length];
      const ia=(a[axis]-edge)*sign>=0, iq=(q[axis]-edge)*sign>=0;
      if(ia)next.push(a);
      if(ia!==iq){const t=(edge-a[axis])/(q[axis]-a[axis]);next.push([a[0]+(q[0]-a[0])*t,a[1]+(q[1]-a[1])*t]);}
    }
    poly=next;
  }
  return poly.length>=3 ? 'polygon('+poly.map(([a,b])=>a.toFixed(2)+'px '+b.toFixed(2)+'px').join(',')+')' : 'inset(50%)';
}
