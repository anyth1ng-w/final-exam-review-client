// 首页和科目导航共用这份分组。
(() => {
const groups = [
  {
    "title": "英语",
    "items": [
      {
        "dir": "english",
        "title": "英语口试",
        "icon": "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6",
        "key": "eng",
        "label": "待开始",
        "desc": "50 篇朗读 · 60 句翻译 · 30 秒模拟"
      },
      {
        "dir": "english-written",
        "title": "英语笔试",
        "icon": "M13 4H5a2 2 0 0 0-2 2v13q0 2 2 2h13q2 0 2-2v-7M9 15l1-4 9-9 3 3-9 9z",
        "key": "ew",
        "label": "动态出卷",
        "desc": "动态 100 分卷 · 6 大专项"
      }
    ]
  },
  {
    "title": "C 语言",
    "items": [
      {
        "dir": "c-written",
        "title": "C 语言笔试",
        "icon": "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
        "key": "cw",
        "label": "动态出卷",
        "desc": "动态出卷 · GCC 核验"
      }
    ]
  },
  {
    "title": "水课",
    "items": [
      {
        "dir": "psychology",
        "title": "心理健康",
        "icon": "M12 21C-6 10 6-2 12 7c6-9 18 3 0 14z",
        "key": "psy",
        "label": "200 题",
        "desc": "10 章 200 题 · 10 套原卷"
      },
      {
        "dir": "culture",
        "title": "思想文化素养",
        "icon": "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
        "key": "culture",
        "label": "567 道题",
        "desc": "567 题 · 80 分模考"
      },
      {
        "dir": "military",
        "title": "军事速查",
        "icon": "M12 2l9 4v6q-1 6-9 10-8-4-9-10V6zM8 12l3 3 5-6",
        "key": "mil",
        "label": "234 题速查",
        "desc": "234 题秒搜 · PDF 页码"
      }
    ]
  },
  {
    "title": "高等数学",
    "items": [
      {
        "dir": "math",
        "title": "随机组卷",
        "icon": "M3 12h3l4 8 5-16h7M15 13l6 6m0-6-6 6",
        "key": "math",
        "label": "纯随机出卷",
        "desc": "上册 6 章 · 随机出卷"
      },
      {
        "dir": "math",
        "view": "practice",
        "title": "自由刷题",
        "desc": "按章节、题型和难度选题",
        "icon": "M5 5h2m4 0h9M5 12h2m4 0h9M5 19h2m4 0h9"
      },
      {
        "dir": "math",
        "view": "formulas",
        "title": "公式速查",
        "desc": "查看各章常用公式和解题方法",
        "icon": "M19 7V4H5l7 8-7 8h14v-3"
      }
    ]
  }
];
const icon = d => '<svg viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="'+d+'"/></svg>';
const url = item => item.dir + '/' + (item.view ? '?view='+item.view : '');
const course = document.documentElement.dataset.course;
if (!course) {
  const symbols = [
    'M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H10l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 14l3-7 3 7m-5-2h4',
    'M6 6l-4 6 4 6m12-12 4 6-4 6M14.5 9a3 3 0 0 0-5.5 1.7v2.6a3 3 0 0 0 5.5 1.7',
    'M12 2C10 5 6.5 8.7 6.5 12a5.5 5.5 0 0 0 11 0C17.5 8.7 14 5 12 2ZM9.5 12q.2 2.1 2.3 2.5M4.5 16.5C-6 23 30 23 19.5 16.5',
    'M2 12h3l4 8 5-16h8M15 12l6 7m0-7-6 7'
  ];
  const grid = document.querySelector('main.cards');
  // Progress belongs to the subject, even if it appears on several cards or none.
  const stats=document.createElement('div');
  stats.hidden=true;
  stats.innerHTML=groups.flatMap(g=>g.items).filter(item=>item.key).map(item=>
    `<span id="${item.key}-stat"></span><span id="${item.key}-pill">${item.label}</span>`).join('');
  grid.after(stats);
  function syncStats(){
    grid.querySelectorAll('[data-stat]').forEach(el=>{
      const source=document.getElementById(el.dataset.stat);
      el.textContent=source.textContent;
      el.classList.toggle('has-progress',source.classList.contains('has-progress'));
    });
  }
  window.addEventListener('subject-stats-ready',syncStats);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function renderCards(cards){
    grid.innerHTML = cards.map((group,i) => !group.editFolder&&group.items.length===1&&!group.items[0].branch ? `
    <a class="group-tile" href="./${url(group.items[0])}" ${group.items[0].key?'aria-describedby="'+group.items[0].key+'-stat"':''}>
      <span class="tile-icon">${icon(group.symbol)}</span>
      <strong></strong>
    </a>` : `
    <button type="button" class="group-tile" aria-haspopup="dialog" aria-controls="choices-${i}">
      <span class="tile-icon">${icon(group.symbol)}</span>
      <strong></strong>
    </button>
    <dialog class="course-group" id="choices-${i}" aria-labelledby="group-${i}">
      <div class="dialog-header">
        <button type="button" class="level-back" hidden aria-label="返回上一级">${icon('M15 5l-7 7 7 7')}</button>
        ${group.editFolder?'<button type="button" class="folder-icon-edit" title="编辑文件夹" aria-label="编辑文件夹" aria-haspopup="dialog"></button>':''}
        <div class="level-title"><h2 id="group-${i}"></h2>${group.extractable?'<p class="extract-tip"></p>':''}</div>
        ${group.split?`<button type="button" class="split-card" aria-label="拆分卡片" aria-haspopup="dialog">${icon('M12 21v-5a5 5 0 0 0-5-5H4m0 0 4-4m-4 4 4 4M12 16a5 5 0 0 1 5-5h3m0 0-4-4m4 4-4 4')}拆分</button>`:''}
        <button type="button" class="dismiss close-all" aria-label="关闭">${icon('M6 6l12 12M18 6 6 18')}</button>
      </div>
    </dialog>`).join('');
    grid.querySelectorAll('.group-tile').forEach((tile,i)=>{
      tile.querySelector('strong').textContent=cards[i].title;
      if(tile.matches('button')){
        bindTile(tile,cards[i]);
      }
    });
    syncStats();
  }
  function bindTile(tile,root){
    const panel = document.getElementById(tile.getAttribute('aria-controls'));
    let cards=[],level=root;
    const parents=[];
    const header=panel.querySelector('.dialog-header');
    const back=header.querySelector('.level-back');
    const split=header.querySelector('.split-card');
    const editIcon=header.querySelector('.folder-icon-edit');
    if(editIcon)editIcon.onclick=()=>{
      if(!closing&&!panel.classList.contains('extracting'))level.editFolder?.(panel);
    };
    const origin=tile.querySelector('.tile-icon');
    let closing=false;
    let running=[];
    if(split)split.onclick=()=>{
      if(!closing&&!parents.length&&!panel.classList.contains('extracting'))root.split(panel);
    };
    function renderLevel(group){
      level=group;
      header.querySelector('h2').textContent=group.title;
      if(group.extractable)header.querySelector('.extract-tip').textContent=group.reorder?'长按拖动排序':group.editFolder?'长按拖到首页':'长按拖到首页，添加快捷入口';
      back.hidden=!parents.length;
      if(editIcon){
        editIcon.hidden=!group.editFolder;
        editIcon.innerHTML=icon(group.symbol)+icon('M14 5l5 5M4 20l4.5-1L21 6.5 17.5 3 5 15.5z');
      }
      if(split)split.hidden=!!parents.length;
      back.classList.toggle('dismiss',!back.hidden);
      cards.forEach(el=>el.remove());
      cards=group.items.map((item,index)=>{
        const row=document.createElement(item.branch?'button':'a');
        row.className='subject-card';
        if(item.branch){
          row.type='button';
          row.classList.add('nested-card');
          row.onclick=()=>{
            if(closing||panel.classList.contains('extracting'))return;
            parents.push({level,index:cards.indexOf(row),scroll:panel.scrollTop});
            navigate(item.branch);
          };
        }else row.setAttribute('href','./'+url(item));
        if(group.extractable){
          row.dataset.extract=item.source?'card':url(item);
          row.sourceCard=item.source;
          if(group.reorder)row.reorder=to=>{
            stop();
            const scroll=panel.scrollTop;
            root=group.reorder(index,to);
            let current=root;
            for(const parent of parents){
              parent.level=current;
              current=current.items[parent.index].branch;
            }
            renderLevel(current);
            syncStats();
            panel.scrollTop=scroll;
            return cards[to];
          };
        }
        row.innerHTML=`
          <span class="card-icon">${icon(item.icon)}</span>
          <span class="item-copy">
            <strong></strong>
            <span class="card-desc"></span>
            ${item.key ? '<span class="stat-note" data-stat="'+item.key+'-stat"></span>' : ''}
          </span>
          ${item.key ? '<span class="status-pill" data-stat="'+item.key+'-pill"></span>' : ''}
          <span class="item-arrow">${icon('M9 5l7 7-7 7')}</span>`;
        row.querySelector('strong').textContent=item.title;
        row.querySelector('.card-desc').textContent=item.desc;
        panel.appendChild(row);
        return row;
      });
    }
    renderLevel(root);
    function navigate(group,previous){
      stop();
      panel.classList.remove('scrollable');
      renderLevel(group);
      syncStats();
      panel.classList.toggle('scrollable',panel.scrollHeight>innerHeight*.92);
      panel.scrollTop=previous?.scroll||0;
      (previous?cards[previous.index]:back).focus({preventScroll:true});
      if(reduced.matches||!panel.animate)return;
      const {rate}=window.mobileFlightTiming();
      cards.forEach((el,i)=>animate(el,[{opacity:0,transform:'translateX('+(previous?-24:24)+'px)'},{opacity:1,transform:'none'}],
        {duration:320/rate,delay:i*80/rate,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'}));
    }
    function up(){
      if(closing)return;
      if(!parents.length||panel.matches('.extracting,.folder-sorting'))return dismiss();
      const previous=parents.pop();
      navigate(previous.level,previous);
    }
    function stop(){
      for(const a of running)a.cancel();
      running=[];
    }
    function animate(el,frames,options){
      const a=el.animate(frames,{fill:'both',...options});
      running.push(a);
      return a;
    }
    // Sample one continuous curve rather than restarting easing at each waypoint.

    const smooth=x=>x*x*(3-2*x);
    function cardPose(t,dx,dy,startScale,tilt,dir){
      const left=1-t;
      const p=1-left**3*(1+3*t-7.3*t*t);
      const arc=4*p*(1-p);
      const x=dx*(1-p)+dir*8*arc;
      const y=dy*(1-p)-Math.min(32,Math.abs(dy)*.14+12)*arc;
      const scale=startScale+(1-startScale)*p;
      const angle=tilt*(1-p+.22*arc);
      return {
        transform:`translate3d(${x}px,${y}px,0) rotate(${angle}deg) scale(${scale})`,
        opacity:smooth(Math.min(1,t/.28))
      };
    }
    function fly(opening){
      const {duration,stagger,lead,rate}=window.mobileFlightTiming();
      // When dismissed mid-flight, rewind each card from its actual position.
      const progress=cards.map((el,i)=>{
        if(opening)return 0;
        const a=el.getAnimations().find(a=>running.includes(a));
        return a?Math.min(1,Math.max(0,((a.currentTime||0)-lead-i*stagger)/duration)):1;
      });
      const headStyle=getComputedStyle(header);
      const initialHead={opacity:headStyle.opacity,transform:headStyle.transform};
      stop();
      const from=origin.getBoundingClientRect();
      const ox=from.x+from.width/2, oy=from.y+from.height/2;
      const boxes=cards.map(el=>el.getBoundingClientRect());
      const dir=ox<innerWidth/2?1:-1;
      panel.classList.toggle('returning',!opening);
      animate(header,opening?[
        {opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}
      ]:[initialHead,{opacity:0,transform:'translateY(6px)'}],
        {duration:(opening?300:160)/rate,delay:opening?90/rate:0,easing:'cubic-bezier(.2,.65,.32,1)'});
      cards.forEach((el,i)=>{
        const b=boxes[i],dx=ox-b.x-b.width/2,dy=oy-b.y-b.height/2;
        const tilt=dir*(-9+i*5);
        const frames=Array.from({length:49},(_,n)=>{
          const t=n/48;
          return cardPose(opening?t:progress[i]*(1-t),dx,dy,from.width*.84/b.width,tilt,dir);
        });
        const after=progress.slice(i+1).filter(p=>p>0).length;
        animate(el,frames,opening?
          {duration,delay:lead+i*stagger,easing:'linear'}:
          {duration:Math.max(1,325*progress[i]/rate),delay:after*65/rate,easing:'linear'});
      });
      const batch=running;
      Promise.all(batch.map(a=>a.finished)).then(()=>{
        if(running!==batch)return;
        if(!opening)panel.close();
        stop();
      }).catch(()=>{}); // A new action may cancel the in-flight animation.
    }
    function dismiss(){
      if(closing||!panel.open)return;
      if(panel.matches('.extracting,.folder-sorting')){
        panel.dispatchEvent(new Event('cancel-extract',{bubbles:true}));
        return;
      }
      closing=true;
      if(reduced.matches||!panel.animate||panel.classList.contains('scrollable'))panel.close();
      else fly(false);
    }
    tile.addEventListener('click',()=>{
      if(panel.open)return;
      closing=false;
      panel.classList.remove('returning','scrollable');
      panel.showModal();
      panel.scrollTop=0;
      panel.classList.toggle('scrollable',panel.scrollHeight>innerHeight*.92);
      if(!reduced.matches&&panel.animate){
        if(!panel.classList.contains('scrollable'))fly(true);
        else {
          const {rate}=window.mobileFlightTiming();
          cards.forEach((el,i)=>animate(el,[{opacity:0,transform:'translateY(22px)'},{opacity:1,transform:'none'}],
            {duration:310/rate,delay:i*65/rate,easing:'ease-out',fill:'backwards'}));
        }
      }
    });
    back.addEventListener('click',up);
    panel.querySelector('.close-all').addEventListener('click',dismiss);
    panel.addEventListener('cancel',event=>{event.preventDefault();up();});
    panel.addEventListener('close',()=>{
      if(panel.open)return;
      stop();
      if(parents.length){
        parents.length=0;
        renderLevel(root);
        syncStats();
      }

      panel.classList.remove('returning');
      closing=false;
    });
    panel.addEventListener('click',event=>{
      if(event.target===panel)dismiss();
      else if(closing)event.preventDefault();
    });
  }
  window.installSubjectLibrary({groups,grid,icon,url,symbols,renderCards});
  return;
}
const nav = document.querySelector('.course-nav');
const view = new URLSearchParams(location.search).get('view');
nav.innerHTML = `
  <a class="course-home" href="../index.html" aria-label="返回首页" title="返回首页">${icon('M3 10 12 2.8 21 10v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z')}</a>
  <button class="course-switch" type="button" aria-label="展开科目" title="展开科目" aria-expanded="false" aria-controls="subject-drawer">${icon('M9 5l7 7-7 7')}</button>`;
const toggle = nav.querySelector('.course-switch');
const drawer=document.createElement('nav');
drawer.id='subject-drawer';
drawer.hidden=true;
drawer.setAttribute('aria-label','切换科目');
drawer.innerHTML=groups.map(group=>`
  <div class="subject-row">
    <strong>${group.title}</strong>
    <div class="subject-options">${group.items.map(item=>
    `<a href="../${url(item)}" ${course===item.dir&&(item.view||null)===view?'aria-current="page"':''}>${icon(item.icon)}${item.title}</a>`
    ).join('')}</div>
  </div>`).join('');
document.body.appendChild(drawer);
function positionMenu(){
  const box=nav.getBoundingClientRect();
  const edge=nav.closest('.topbar')?.getBoundingClientRect().bottom||box.bottom+8; drawer.style.left=Math.max(8,Math.min(box.left,innerWidth-drawer.offsetWidth-8))+'px';
  drawer.style.top=edge+'px';
  drawer.style.maxHeight=Math.max(92,innerHeight-edge-12)+'px';
}
function reveal(open){
  drawer.hidden=!open;
  const label=open?'收起科目':'展开科目';
  toggle.title=label;
  toggle.setAttribute('aria-label',label);
  toggle.setAttribute('aria-expanded',String(open));
  if(open)positionMenu();
}
toggle.addEventListener('click',()=>reveal(drawer.hidden));
toggle.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||(e.key==='Tab'&&!e.shiftKey&&!drawer.hidden)){
    e.preventDefault();reveal(true);drawer.querySelector('a').focus();
  }
});
drawer.addEventListener('keydown',e=>{
  if(e.key==='Tab'&&e.shiftKey&&e.target===drawer.querySelector('a')){
    e.preventDefault();toggle.focus();
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!drawer.hidden){
    e.preventDefault();e.stopPropagation();reveal(false);toggle.focus();
  }
},true);
function dismissOutside(e){
  if(!drawer.hidden&&!nav.contains(e.target)&&!drawer.contains(e.target))reveal(false);
}
document.addEventListener('pointerdown',dismissOutside);
document.addEventListener('focusin',dismissOutside);
drawer.addEventListener('click',e=>{if(e.target.closest('a'))reveal(false)});
window.addEventListener('resize',()=>{if(!drawer.hidden)positionMenu()});
window.addEventListener('scroll',()=>{if(!drawer.hidden)reveal(false)},{passive:true});
window.addEventListener('pagehide',()=>reveal(false));
})();

