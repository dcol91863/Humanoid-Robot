// Same box contrasts and dense network as depth.py, for 96 × 72 frames.
const W=96, H=72, N=W*H;
function infer(d, layers) {
  const sums=new Float64Array((W+1)*(H+1)), counts=new Float64Array(sums.length);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const k=y*W+x, j=(y+1)*(W+1)+x+1;
    for(const t of [sums,counts])
      t[j]=t[j-1]+t[j-W-1]-t[j-W-2]+(t===sums?d[k]:Number(d[k]>0));
  }
  const scores=new Float64Array(N);
  for(let k=0;k<N;k++){
    if(!d[k]) continue;
    const x=k%W,y=Math.floor(k/W);
    let v=[1,3,8,16,24].map(r=>{
      const a=Math.max(0,x-r),b=Math.min(W,x+r+1);
      const c=Math.max(0,y-r)*(W+1),e=Math.min(H,y+r+1)*(W+1);
      const box=t=>t[e+b]-t[e+a]-t[c+b]+t[c+a];
      return Math.max(-5,Math.min(5,(box(sums)/box(counts)-d[k])/20));
    });
    v.push(0);
    for(const [weights,bias] of layers){
      const z=bias.slice();
      for(let i=0;i<v.length;i++)
        for(let j=0;j<z.length;j++) z[j]+=v[i]*weights[i][j];
      v=z.length===1?z:z.map(n=>Math.max(0,n));
    }
    scores[k]=1/(1+Math.exp(-v[0]));
  }
  return scores;
}
