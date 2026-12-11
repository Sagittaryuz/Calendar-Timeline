export function replayContourRefraction(ctx,{path,x,y,width,height,backdrop,chromatic,atmosphere,canvasWidth,canvasHeight}){
  const points=path.filter(([m])=>m==='moveTo'||m==='lineTo').map(([,px,py])=>({x:px,y:py}));
  if(points.length<3)return;
  const lengths=[0];let total=0;
  for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];total+=Math.hypot(b.x-a.x,b.y-a.y);lengths.push(total);}
  if(!total)return;
  const count=128,ring=[];let edge=0;
  for(let k=0;k<count;k++){
    const distance=total*k/count;while(edge+1<lengths.length&&lengths[edge+1]<distance)edge++;
    const a=points[edge%points.length],b=points[(edge+1)%points.length],span=lengths[edge+1]-lengths[edge];
    const t=span?(distance-lengths[edge])/span:0;ring.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  }
  const normals=ring.map((p,i)=>{
    const a=ring[(i+count-1)%count],b=ring[(i+1)%count];let nx=-(b.y-a.y),ny=b.x-a.x;
    if(nx*(x+width/2-p.x)+ny*(y+height/2-p.y)<0){nx=-nx;ny=-ny;}
    const length=Math.hypot(nx,ny)||1;return {x:nx/length,y:ny/length};
  });
  const band=Math.min(50,height*.20,width*.18);
  for(let i=0;i<count;i++){
    const j=(i+1)%count,a=ring[i],b=ring[j],na=normals[i],nb=normals[j],nx=(na.x+nb.x)/2,ny=(na.y+nb.y)/2;
    for(let layer=0;layer<2;layer++){
      const inner=band*(layer+1)/2,outer=band*layer/2,fall=layer===0?.52:.16,shift=layer===0?24:10;
      ctx.save();ctx.beginPath();ctx.moveTo(a.x+na.x*outer,a.y+na.y*outer);ctx.lineTo(b.x+nb.x*outer,b.y+nb.y*outer);
      ctx.lineTo(b.x+nb.x*inner,b.y+nb.y*inner);ctx.lineTo(a.x+na.x*inner,a.y+na.y*inner);ctx.closePath();ctx.clip();
      const zoom=layer===0?1.06:1.025,mx=(a.x+b.x)/2,my=(a.y+b.y)/2,dx=mx*(1-zoom)+nx*shift,dy=my*(1-zoom)+ny*shift;
      ctx.globalAlpha*=fall;ctx.drawImage({image:backdrop},dx,dy,canvasWidth*zoom,canvasHeight*zoom);
      if(layer===0&&atmosphere.length){ctx.globalAlpha*=.32;for(const image of atmosphere){const r=image.rect;ctx.drawImage({image:image.native},dx+r.x*zoom,dy+r.y*zoom,r.width*zoom,r.height*zoom);}}
      ctx.restore();
    }
  }
}
