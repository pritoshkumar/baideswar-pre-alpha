// Original explicitly private illustrative grille geometry from vetted source. No prior guarded runtime invoked.
export const plan = Object.freeze([
 [1492.55,-40],[1492.55,-38.5],[1494.63,-36.9],[1494.63,-34.23],
 [1509.88,-34.23],[1509.97,-34.32],[1509.97,-48.25],[1507.4,-49.75],[1496,-49.94],
 [1492.55,-46.5],[1492.55,-42.5]
].map(p=>Object.freeze(p)));
const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);

// Indexed independent closed prisms in local east, north, up. Rebase before Float32.
export function fenceGeometry({enabled=false,ground}={}) {
 if(enabled!==true) return null;
 const origin=[1502.3,-41.25,44], positions=[], indices=[], parts=[];
 const z=p=>{const h=ground(...p); if(!Number.isFinite(h)) throw Error('grade'); return h};
 function prism(role,a,b,width,lo,hi,h=z(a),k=z(b),offset=0){
   const L=len(a,b), nx=(a[1]-b[1])/L,ny=(b[0]-a[0])/L;
   const v=positions.length/3;
   for(const dh of [lo,hi]) for(const [p,H,s] of [[a,h,-1],[b,k,-1],[b,k,1],[a,h,1]]){
     const d=offset+s*width/2;
     positions.push(p[0]-origin[0]+nx*d,p[1]-origin[1]+ny*d,H+dh-origin[2]);
   }
   parts.push({role,start:indices.length,count:36});
   for(const [i,j,k,l] of [[3,2,1,0],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
     indices.push(v+i,v+j,v+k,v+i,v+k,v+l);
 }
 function upright(role,p,w,lo,hi,h=z(p)){
   prism(role,[p[0]-w/2,p[1]],[p[0]+w/2,p[1]],w,lo,hi,h,h);
 }
 // Split at archived grid and SW-NE facet edges. Standards below bound bay length.
 for(let i=1;i<plan.length;i++){
   const a=plan[i-1],b=plan[i], ts=[0,1];
   for(const f of [p=>p[0],p=>p[1],p=>p[0]-p[1]]){
     const x=f(a),y=f(b);
     for(let n=Math.floor(Math.min(x,y)/5)+1;n*5<Math.max(x,y);n++) ts.push((n*5-x)/(y-x));
   }
   ts.sort((a,b)=>a-b);
   for(let j=1;j<ts.length;j++){
     const p=mix(a,b,ts[j-1]),q=mix(a,b,ts[j]),L=len(p,q);
     if(L<1e-7) continue;
     prism('lateriteWall',p,q,.16,-.09,.56);
     const n=Math.max(1,Math.round(L/.093));
     for(let r=0;r<n;r++) upright('grille',mix(p,q,(r+.5)/n),.014,.56,1.23);
     for(const h of [.858,1.118]) prism('crossRail',p,q,.018,h-.012,h+.012,z(p),z(q),.015);
   }
   const bays=Math.ceil(len(a,b)/2.1);
   for(let j=1;j<bays;j++) upright('standard',mix(a,b,j/bays),.044,.54,1.23);
 }
 plan.forEach((p,i)=>i===0||i===plan.length-1?
   upright('gatePost',p,.20,-.09,1.31):upright('corner',p,.16,-.09,1.23));
 // Two parked grille leaves on outer face. Static open pose, no sweep or threshold.
 for(const [p,s] of [[plan[0],1],[plan.at(-1),-1]]){
   const point=t=>[p[0]-.124,p[1]+s*t], H=Math.max(z(point(0)),z(point(1.24)));
   for(const t of [0,1.24]) upright('leafStile',point(t),.048,.065,1.23,H);
   for(const h of [.10,.858,1.118]) prism('leafRail',point(0),point(1.24),.04,h-.018,h+.018,H,H);
   for(let j=1;j<14;j++) upright('leafBar',point(1.24*j/14),.014,.1,1.23,H);
 }
 return {origin,positions,indices,parts};
}



// Private current-map adapter for independently reviewed R8 source geometry.
// The user confirms a larger grille and gate; exact footprint remains illustrative, not surveyed.
// Preserve the existing provisional temple coordinate; do not move terrain or change mapped records.
const stations = [[1490,-50,44],[1495,-50,43.78],[1500,-50,43.39],[1505,-50,42.91],[1510,-50,42.73],[1490,-45,44.55],[1495,-45,44.39],[1500,-45,43.73],[1505,-45,43.15],[1510,-45,42.98],[1490,-40,44.54],[1495,-40,44.48],[1500,-40,44.35],[1505,-40,43.32],[1510,-40,43.2],[1490,-35,44.49],[1495,-35,44.36],[1500,-35,44.21],[1505,-35,43.61],[1510,-35,43.43],[1490,-30,44.46],[1495,-30,44.31],[1500,-30,44.14],[1505,-30,43.83],[1510,-30,43.64],[1505.95,-41.25,43.2547]];
export const compatible = W => W.landmarks?.durga?.c[0]===1508.14 && W.landmarks.durga.c[1]===-36.84 && W.assets?.models?.durga?.solids?.length===59 && stations.every(([x,y,h])=>Math.abs(W.ground(x,y)-h)<1e-7);
export function buildFence(W) { if(!compatible(W))return null; const mesh=fenceGeometry({enabled:true,ground:W.ground});if(mesh.parts.length!==802||mesh.indices.length!==28872)throw Error('Unexpected Durga fence mesh');return mesh; }
export function addFenceSolids(S,mesh) {
 if(!mesh)return;
 const {positions,indices,parts,origin}=mesh;
 for(const [i,{role}] of parts.entries()){
  const corners=Array.from({length:8},(_,j)=>origin.map((v,k)=>v+positions[24*i+3*j+k]));
  const z=corners.map(p=>p[2]);
  const s=S.add(corners.slice(0,4).map(([x,y])=>[x,y]),Math.min(...z),Math.max(...z),{k:'durga-fence',i,role});
  s.durgaPrism=corners.map(([x,y,h],j)=>[x,y,h,corners[j+4]?.[2]]).slice(0,4);
 }
}
export function fenceDistance(s,x,y,h,polyDist,STEP) {
 if(!s.durgaPrism)return polyDist(s.poly,x,y,s.holes);
 let q=s.durgaPrism;
 for(const [k,limit,sign] of [[2,h+1.7,-1],[3,h+STEP,1]]){
  const clipped=[];
  for(let i=0;i<q.length;i++){
   const a=q[i],b=q[(i+1)%q.length],u=sign*(a[k]-limit),v=sign*(b[k]-limit);
   if(u>=0)clipped.push(a);
   if(u*v<0)clipped.push(a.map((x,j)=>x+(b[j]-x)*u/(u-v)));
  }
  q=clipped;
 }
 return polyDist(q,x,y);
}
// This detaches only the original pure geometry generator; prior guarded R8 runtime intact.
