const el=id=>document.getElementById(id);
let model, imported=null, lastMask, seed=147;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed+.5)/4294967296}
const noise=Array.from({length:N},()=>Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random()));
const truth=Array.from({length:N},(_,i)=>{
  const x=i%W,y=Math.floor(i/W);
  return (x-26)**2+(y-25)**2<14**2 || (x>50&&x<81&&y>14&&y<32) ||
         (Math.abs(x-45+(y-52)*.45)<18 && Math.abs(y-52-(x-45)*.45)<7);
});
const dark=[17,32,46],mint=[75,233,190],unknown=[105,119,130];
function paint(id,colors){
  const ctx=el(id).getContext('2d'),im=ctx.createImageData(W,H);
  colors.forEach((c,i)=>im.data.set([...c,255],4*i));
  ctx.putImageData(im,0,0);
}
function render(){
  if(!model)return;
  const h=+el('height').value,n=+el('noise').value,t=el('threshold').value/100;
  el('h').value=imported?'—':h+' mm';el('n').value=imported?'—':n+' mm';el('t').value=t.toFixed(2);
  for(const id of ['height','noise'])el(id).disabled=!!imported;
  const d=imported||noise.map((z,i)=>900+.12*(i%W)+z*n-h*truth[i]);
  const p=infer(d,model),valid=d.filter(Boolean),lo=Math.min(...valid),span=Math.max(...valid)-lo||1;
  lastMask=d.map((v,i)=>v?Number(p[i]>=t):-1);
  paint('depth',d.map(v=>{const f=1-(v-lo)/span;return v?[18+222*f,50+180*f,95+42*f]:unknown}));
  paint('mask',lastMask.map(v=>v<0?unknown:v?mint:dark));
  el('area').textContent=lastMask.filter(v=>v===1).length+' foreground pixels · '+(N-valid.length)+' unknown';
  el('source').textContent=(imported?'RECORDED CSV':'SIMULATED')+' · 96 × 72';
  el('mode').textContent=imported?'03   Neural score':'03   Error map';
  if(imported){
    paint('error',d.map((v,i)=>v?[20+210*p[i],54+170*p[i],96+30*p[i]]:unknown));
    el('key').textContent='Brighter means higher score. Grey pixels have no return.';
    el('iou').textContent='';
  }else{
    paint('error',lastMask.map((v,i)=>truth[i]?(v?mint:[255,173,89]):v?[245,100,164]:dark));
    const overlap=truth.filter((v,i)=>v&&lastMask[i]).length/ truth.filter((v,i)=>v||lastMask[i]).length;
    el('iou').textContent=(100*overlap).toFixed(1)+'% IoU';
    el('key').textContent='Mint = correct · Orange = missed · Pink = false detection';
  }
  el('status').textContent=imported?'Local processing only. No reference mask is available for this file.':'IoU measures overlap with the known objects. Try 5 mm at 6 mm noise. Open a 72-row × 96-column CSV in millimetres to test your own data locally.';
  el('download').disabled=false;
}
for(const id of ['height','noise','threshold'])el(id).oninput=render;
el('reset').onclick=()=>{imported=null;for(const id of ['height','noise','threshold'])el(id).value=el(id).defaultValue;render()};
el('file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';
  try{
    if(f.size>1e6)throw Error();
    const rows=(await f.text()).trim().split(/\r?\n/).map(s=>s.split(',').map(v=>v.trim()?Number(v):NaN));
    const d=rows.flat();
    if(rows.length!==H||rows.some(r=>r.length!==W)||!d.some(Boolean)||d.some(v=>!Number.isFinite(v)||v<0||v>100000))throw Error();
    imported=d;render();
  }catch{el('status').textContent='File rejected. Use 72 rows × 96 columns of numeric depth in mm, zero for gaps, no header. Previous view retained.'}
};
el('download').onclick=()=>{
  const csv=Array.from({length:H},(_,y)=>lastMask.slice(y*W,(y+1)*W).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='mask.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
fetch('weights.json').then(r=>r.json()).then(m=>{model=m;render()}).catch(()=>el('status').textContent='Model unavailable. Reload or serve this directory with a local HTTP server.');
