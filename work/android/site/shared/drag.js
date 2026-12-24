// Wait for a deliberate hold. A normal swipe keeps native scrolling.
window.enableCardDrag=function(root,{selector,scrollBox,enabled,begin,keyboard}){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const host=root.closest('dialog')||document.body;
  let press=null,blockClick=false,frame=0;
  const point=p=>({x:p.clientX,y:p.clientY});
  function itemFor(e){
    const el=e.target.closest?.(selector);
    return el&&root.contains(el)&&enabled(el)?el:null;
  }
  function down(event,p,touch){
    blockClick=false;
    if(press){finish(false);return}
    const el=itemFor(event);
    if(!el)return;
    const start=point(p);
    press={el,start,pos:start,touch,id:touch?p.identifier:p.pointerId};
    press.delay=setTimeout(lift,360);
  }
  function lift(){
    const state=press;
    if(!state||!state.el.isConnected||!enabled(state.el))return finish(false);
    const {el,start}=state,box=el.getBoundingClientRect();
    state.offset={x:start.x-box.left,y:start.y-box.top};
    const ghost=el.cloneNode(true);
    ghost.removeAttribute('id');
    ghost.removeAttribute('href');
    ghost.removeAttribute('aria-controls');
    ghost.querySelectorAll('input').forEach(input=>input.remove());
    ghost.setAttribute('aria-hidden','true');
    ghost.inert=true;
    ghost.classList.add('card-ghost');
    ghost.style.width=box.width+'px';
    ghost.style.height=box.height+'px';
    host.appendChild(ghost);
    state.ghost=ghost;
    state.action=begin(el,ghost,start);
    root.classList.add('sorting');
    el.classList.add('drag-slot');
    if(!state.touch)try{el.setPointerCapture(state.id)}catch{}
    blockClick=true;
    if(!reduce.matches)ghost.animate([{scale:'.95',rotate:'0deg'},{}],{duration:165,easing:'ease-out'});
    paint();
    frame=requestAnimationFrame(scroll);
  }
  function paint(){
    const {pos,ghost,action}=press;
    action.move(pos);
    const offset=action.offset||press.offset;
    ghost.style.translate=(pos.x-offset.x)+'px '+(pos.y-offset.y)+'px';
  }
  function scroll(){
    if(!press?.action)return;
    if(press.action.pauseScroll){
      frame=requestAnimationFrame(scroll);
      return;
    }
    const box=press.action.scrollBox||scrollBox;
    const scroller=box||document.scrollingElement;
    const {top,bottom}=box?box.getBoundingClientRect():{top:0,bottom:innerHeight};
    const y=press.pos.y;
    const dy=Math.min(12,Math.max(-12,Math.min(0,y-top-(press.action.scrollInset||0)-48)/4+Math.max(0,y-bottom+48)/4));
    if(dy){
      const old=scroller.scrollTop;
      scroller.scrollTop+=Math.sign(dy)*Math.ceil(Math.abs(dy));
      if(old!==scroller.scrollTop)paint();
    }
    frame=requestAnimationFrame(scroll);
  }
  function move(event,p){
    if(!press||!p)return;
    const pos=point(p),{start,action}=press;
    press.pos=pos;
    if(!action){
      if(Math.hypot(pos.x-start.x,pos.y-start.y)>9)finish(false);
      return;
    }
    if(event.cancelable)event.preventDefault();
    paint();
  }
  function finish(save){
    if(!press)return;
    const {delay,action,el,ghost}=press;
    press=null;
    clearTimeout(delay);
    cancelAnimationFrame(frame);
    if(!action)return;
    root.classList.remove('sorting');
    el.classList.remove('drag-slot');
    const target=action.end(save);
    if(!target||reduce.matches||!target.isConnected){ghost.remove();return}
    const end=target.getBoundingClientRect();
    target.style.opacity='0';
    const settle=ghost.animate([
      {translate:ghost.style.translate,rotate:'-3deg',scale:getComputedStyle(ghost).scale},
      {translate:end.left+'px '+end.top+'px',rotate:'0deg',scale:'1'}
    ],{duration:190,easing:'cubic-bezier(.2,.75,.22,1)',fill:'forwards'});
    const clean=()=>{ghost.remove();target.style.opacity=''};
    settle.onfinish=settle.oncancel=clean;
  }
  root.addEventListener('click',e=>{
    if(blockClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();blockClick=false}
  },true);
  for(const type of ['contextmenu','dragstart'])root.addEventListener(type,e=>{if(itemFor(e))e.preventDefault()});
  root.addEventListener('touchstart',e=>{
    if(e.touches.length!==1)return finish(false);
    down(e,e.touches[0],true);
  },{passive:true});
  root.addEventListener('touchmove',e=>{
    if(press?.touch)move(e,[...e.touches].find(t=>t.identifier===press.id));
  },{passive:false});
  root.addEventListener('touchend',e=>{
    if(!press?.touch)return;
    if(press.action&&e.cancelable)e.preventDefault();
    finish(true);
  },{passive:false});
  root.addEventListener('touchcancel',()=>finish(false));
  root.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch'&&e.button===0)down(e,e,false);
  });
  window.addEventListener('pointermove',e=>{
    if(press&&!press.touch&&press.id===e.pointerId)move(e,e);
  });
  window.addEventListener('pointerup',e=>{
    if(press&&!press.touch&&press.id===e.pointerId)finish(true);
  });
  window.addEventListener('pointercancel',e=>{if(press&&!press.touch)finish(false)});
  for(const type of ['blur','resize','pagehide'])window.addEventListener(type,()=>finish(false));
  if(host!==document.body)host.addEventListener('close',()=>finish(false));
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&press?.action){e.preventDefault();e.stopImmediatePropagation();finish(false)}
    if(!keyboard||!e.altKey||press)return;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-2,ArrowDown:2}[e.key];
    const el=delta&&itemFor(e);
    if(el){e.preventDefault();keyboard(el,delta)}
  },true);
  return ()=>finish(false);
};

// Shift neighbours into their new slots while keeping the dragged element in the DOM.
window.cardSorter=function(items,el){
  const motion=new Map(),order=items.slice(),from=order.indexOf(el);
  let to=from;
  const clear=()=>{for(const a of motion.values())a.cancel();motion.clear()};
  const rect=item=>item.getBoundingClientRect();
  function locate({x,y}){
    const area=el.parentElement.getBoundingClientRect();
    const first=rect(el);
    const rowSize=items.length>1?area.width-first.width:first.width;
    const gap=Math.max(0,rowSize-first.width);
    const col=x<area.left+area.width/2?0:1;
    const row=Math.max(0,Math.floor((y-area.top+gap/2)/(first.height+gap)));
    const index=row*2+col;
    const dx=x-area.left-col*(first.width+gap)-first.width/2;
    const dy=y-area.top-row*(first.height+gap)-first.height/2;
    const distance=index<items.length?Math.max(Math.abs(dx)/first.width,Math.abs(dy)/first.height):Infinity;
    return {slot:Math.min(items.length-1,index),distance};
  }
  function shift(next){
    if(next===to)return;
    const before=items.map(rect);
    clear();
    order.splice(to,1);
    order.splice(next,0,el);
    to=next;
    order.forEach((tile,i)=>tile.style.order=i);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    items.forEach((tile,i)=>{
      if(tile===el)return;
      const b=rect(tile),dx=before[i].left-b.left,dy=before[i].top-b.top;
      if(dx||dy)motion.set(tile,tile.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],
        {duration:205,easing:'cubic-bezier(.22,.75,.25,1)'}));
    });
  }
  return {locate,shift,move:pos=>shift(locate(pos).slot),stop(){
    clear();
    items.forEach(tile=>tile.style.removeProperty('order'));
    return {from,to,order};
  }};
};
