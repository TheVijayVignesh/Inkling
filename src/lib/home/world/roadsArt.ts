// A surface treatment for the original paths. The source centerlines remain both the ink ribbon
// and the base of the authored cast routes; offset curves are decorative and never alter obstacles.
import {pathD, pointAt, track, type Pt} from './geometry';

type RoadSpec={pts:readonly Pt[];route?:string;east:boolean};
const f=(n:number)=>String(Math.round(n*100)/100);
const ink=(d:string,color:string,w:number,extra='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const combines=(roads:readonly RoadSpec[])=>roads.map(r=>pathD(r.pts,false)).join(' ');
const offset=(r:ReturnType<typeof track>,along:number,across:number):Pt=>{
  const {x,y,dx,dy}=pointAt(r,along);
  const len=Math.hypot(dx,dy)||1;
  return [x-dy/len*across,y+dx/len*across];
};
const along=(r:ReturnType<typeof track>,start:number,stop:number,k:number):Pt[]=>{
  const points:Pt[]=[];
  for(let at=start;at<stop;at+=5.6)points.push(offset(r,at,k));
  points.push(offset(r,stop,k));
  return points;
};

function wear(spec:RoadSpec,w:number):string {
  const r=track(spec.pts);
  if(r.length<23)return '';
  const d=(pts:Pt[])=>pathD(pts,false);
  const line=(p:Pt,q:Pt)=>`M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`;
  const half=w/2;
  const shade=d(along(r,8,r.length-8,half-1.9));
  const glint=d(along(r,9,r.length-9,-half+2.15));
  let out=ink(shade,spec.east?'#9a8668':'#b89460',2.35,' opacity=".64"')+ink(glint,spec.east?'#eee0b2':'#fff2c6',1.45,' opacity=".93"');
  if(spec.east) {
    // Some old flags are full width, some are merely broken shoulders. Keep the traveler-readable middle bright.
    const seams:string[]=[];
    let n=0;
    for(let at=11;at<r.length-12;at += 15+((n*5)%8),n++){
      const z=(n%3)-1;
      const a=offset(r,at,-half+2.3),b=offset(r,at+z*1.35+.7,1.4),c=offset(r,at-1.2,half-2.4);
      if(n%4===1)seams.push(line(b,c));
      else if(n%4===2)seams.push(line(a,offset(r,at+2.3,-2.5)));
      else seams.push(line(a,b)+`L${f(c[0])} ${f(c[1])}`);
    }
    out+=ink(seams.join(' '),'#a9987b',1.05,' opacity=".68"');
    const chips:string[]=[];
    for(let at=14,i=0;at<r.length-12;at+=12+(i%3)*3,i++){
      const side=i%2?-1:1,k=side*(half-3.1),p=offset(r,at,k),q=offset(r,at+1.6,k-side*1.55),s=offset(r,at+4.3,k-.4*side);
      chips.push(line(p,q)+`L${f(s[0])} ${f(s[1])}`);
    }
    out+=ink(chips.join(' '),'#80765e',.66,' opacity=".54"');
  }else{
    // Two faint, intermittent wheel runs, distinguishable from the old single dotted guide.
    for(const side of [-1,1]){
      const rut=d(along(r,12,r.length-10,side*4.3));
      out+=ink(rut,side===1?'#bd9f69':'#c4a36b',side===1?1.55:1.25,` stroke-dasharray="${side===1?'10 8 3 10':'5 6 14 13'}" opacity=".67"`);
    }
    const gravel:string[]=[];
    for(let at=13,i=0;at<r.length-9;at+=8+(i%4)*2,i++){
      const bias=(i%2===1?-1:1)*(5.2+(i%3)*.62);
      const a=offset(r,at,bias), b=offset(r,at+1+(i%3)*.43,bias+((i%3)-1)*.34);
      gravel.push(line(a,b));
    }
    out+=ink(gravel.join(' '),'#ab8752',.95,' opacity=".61"');
  }
  return out;
}
export function roadsMarkup(data:readonly (readonly Pt[])[], names:readonly (readonly string[])[], w=19):string {
  const roads=data.map((pts,i):RoadSpec=>({pts,route:names[i]?.join('-'),east:i>=2}));
  const all=combines(roads),west=combines(roads.filter(r=>!r.east)),east=combines(roads.filter(r=>r.east));
  // Draw every road's outer ink before any deck, so the existing JS fork joins without a black seam.
  return `<g class="road-surfaces" aria-hidden="true">${ink(all,'#294e3a',w+5,' opacity=".26" transform="translate(1.35 2.65)"')}
    ${ink(all,'#111',w+4)}
    ${ink(west,'#d1b172',w)}${ink(east,'#b6a487',w)}
    ${ink(west,'#f0d99e',w-2.8,' transform="translate(-.42 -.58)"')}${ink(east,'#decda6',w-2.8,' transform="translate(-.42 -.58)"')}
    ${roads.map(r=>`<g${r.route?` data-route="${r.route}"`:''}>${wear(r,w)}</g>`).join('')}
  </g>`;
}
