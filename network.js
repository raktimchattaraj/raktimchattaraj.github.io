/* Decorative local-only network animation. No network requests or tracking. */
(() => {
  const canvas=document.getElementById('network-field');
  const ctx=canvas?.getContext('2d');
  if(!ctx)return;
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  let w=0,h=0,points=[],pointer=null,frame=0,last=0,start=0;
  const colors=['64,224,255','171,130,255','255,112,200','89,255,190'];
  const darkColors=['0,105,165','101,45,194','183,30,112','0,132,88'];
  const motion=()=>!mq.matches&&!document.body.classList.contains('noanim')&&!document.hidden;
  function resize(){
    w=innerWidth;h=innerHeight;
    const dpr=Math.min(devicePixelRatio||1,1.5);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.max(25,Math.min(100,Math.round(w*h/12500)));
    points=Array.from({length:count},(_,i)=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.38,vy:(Math.random()-.5)*.38,size:1.3+Math.random()*1.7,c:i%4,phase:Math.random()*Math.PI*2}));
    restart();
  }
  function draw(now,dt=0){
    ctx.clearRect(0,0,w,h);
    const light=document.body.classList.contains('light'),palette=light?darkColors:colors,limit=w<640?115:165;
    for(const p of points){
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      if(p.x<0||p.x>w){p.vx*=-1;p.x=Math.max(0,Math.min(w,p.x));}
      if(p.y<0||p.y>h){p.vy*=-1;p.y=Math.max(0,Math.min(h,p.y));}
    }
    for(let i=0;i<points.length;i++){
      const a=points[i];
      for(let j=i+1;j<points.length;j++){
        const b=points[j],dist=Math.hypot(a.x-b.x,a.y-b.y);
        if(dist>limit)continue;
        const alpha=(1-dist/limit)*(light?.55:.68);
        ctx.strokeStyle='rgba('+palette[a.c]+','+alpha+')';
        ctx.lineWidth=.85;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
        if((i*7+j*13)%19===0){
          const pos=((now*.00019+a.phase)%1+1)%1;
          ctx.fillStyle='rgba('+palette[b.c]+',.9)';
          ctx.beginPath();ctx.arc(a.x+(b.x-a.x)*pos,a.y+(b.y-a.y)*pos,1.9,0,Math.PI*2);ctx.fill();
        }
      }
      if(pointer&&motion()){
        const distance=Math.hypot(a.x-pointer.x,a.y-pointer.y);
        if(distance<limit*1.25){
          ctx.strokeStyle='rgba('+palette[a.c]+','+(.65*(1-distance/(limit*1.25)))+')';
          ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(pointer.x,pointer.y);ctx.stroke();
        }
      }
      const pulse=.8+.2*Math.sin(now*.0018+a.phase);
      ctx.fillStyle='rgba('+palette[a.c]+',.9)';
      ctx.shadowColor='rgb('+palette[a.c]+')';ctx.shadowBlur=light?3:9;
      ctx.beginPath();ctx.arc(a.x,a.y,a.size*pulse,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    }
  }
  function tick(now){
    frame=0;
    if(!motion()){draw(start,0);return;}
    const delta=last?Math.min((now-last)/16.67,2):0;last=now;
    draw(now,delta);frame=requestAnimationFrame(tick);
  }
  function restart(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;last=0;start=performance.now();
    if(motion())frame=requestAnimationFrame(tick);else draw(start,0);
  }
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('pointermove',e=>{pointer={x:e.clientX,y:e.clientY}},{passive:true});
  document.addEventListener('pointerleave',()=>{pointer=null});
  document.addEventListener('visibilitychange',restart);
  mq.addEventListener?.('change',restart);
  new MutationObserver(restart).observe(document.body,{attributes:true,attributeFilter:['class']});
  resize();
})();
