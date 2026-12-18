import {World,tau} from './core'
export const colors:Record<string,string[]>={
 Aurora:['#60fcea','#6db0ff','#b389ff','#ff81cf','#fff7a6'],
 Solar:['#fff6bb','#ffb242','#ff6953','#f64281'],
 Sorbet:['#ffc1db','#fff3ae','#a8ffcb','#acf0ff'],
 Chrome:['#fafaff','#9ca4cf','#bcdcff']}
export function draw(canvas:HTMLCanvasElement,w:World){
 const g=canvas.getContext('2d')!,{width:W,height:H}=canvas,c=w.c,s=Math.min(W,H)/720,P=colors[c.palette]
 g.save();g.fillStyle=c.background;g.fillRect(0,0,W,H)
 g.translate(W/2,H/2);g.scale(s,s)
 const haze=g.createRadialGradient(0,0,0,0,0,530);haze.addColorStop(0,P[1]+'23');haze.addColorStop(1,P[1]+'00')
 g.fillStyle=haze;g.fillRect(-530,-530,1060,1060)
 g.save();g.scale(c.zoom,c.zoom);g.lineCap='round'
 function circle(x:number,y:number,r:number,color:string){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
 function arc(r:number,start:number,end:number,color:string,size:number){
 g.strokeStyle=color;g.lineWidth=size;g.beginPath();g.arc(0,0,r,start,end);g.stroke()}
 function ring(r:number,a:number,h:number,i:number){
 arc(r,0,tau,'#ffffff14',1)
 const col=P[i%P.length]
 g.shadowColor=col;g.shadowBlur=c.glow?14*s:0
 arc(r,a+h,a+tau-h,col,6)
 g.shadowBlur=0
 for(const j of [-1,1])circle(r*Math.cos(a+j*h),r*Math.sin(a+j*h),5,'white')
 }
 for(let j=0;j<120;j++)arc(325,j*tau/120,j*tau/120+.004,'#ffffff38',j%10?2:6)
 ring(292,w.angle,w.hole,0)
 for(const b of w.bodies){
 const color=P[b.id%P.length],r=c.radius
 b.trail.forEach(({x,y},i)=>{g.globalAlpha=(i+1)*.022;circle(x,y,r*(i+1)/21,color)})
 g.globalAlpha=1;g.shadowColor=color;g.shadowBlur=c.glow?12*s:0
 circle(b.x,b.y,r,color);g.shadowBlur=0;circle(b.x-r*.3,b.y-r*.3,r*.32,'#ffffffbb')
 }
 if(c.sparks)for(const e of w.events.slice(-16)){
 const age=(w.time-e.time)*3;if(age>=1||e.kind==='start')continue
 for(let i=0;i<9;i++)circle(e.x+40*age*Math.sin(i*7),e.y+40*age*Math.cos(i*7),3*(1-age),'#ffffff')
 }
 g.restore()
 const edge=H/s/2
 g.fillStyle='white';g.textAlign='center'
 if(edge>425){
 g.font='bold 34px sans-serif';g.fillText(c.caption||c.name,0,-edge*.72,640)
 if(c.hud){g.font='bold 25px monospace';g.fillText('SCORE  '+String(w.score).padStart(3,'0')+'     '+(c.duration-w.time).toFixed(1)+'s',0,edge*.73)}
 }else if(c.caption){g.font='bold 19px sans-serif';g.fillText(c.caption,0,-edge+23,540)}
 if(c.hud){g.fillStyle=P[0];g.fillRect(-W/s/2,edge-6,W/s*w.time/c.duration,6)}
 g.restore()
}
