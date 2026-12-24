// The home layout stores references to subjects. Practice data stays with each course.
window.installSubjectLibrary = function({groups,grid,icon,url,symbols,renderCards}) {
  const storageKey='mobile_home_cards_v2';
  const subjects=groups.flatMap(group=>group.items.filter(item=>!item.view).map(item=>
    item.dir==='math'?{...item,title:group.title}:item));
  const byId=new Map(subjects.map(item=>[item.dir,item]));
  const math=groups.find(g=>g.items.some(item=>item.dir==='math')).items;
  const shortcuts=new Map(groups.flatMap(group=>group.items).map(item=>[url(item),item]));
  const defaults=groups.map((group,i)=>({title:group.title,symbol:String(i),
    ids:group.items.filter(item=>!item.view).map(item=>item.dir)}));
  const choices=new Map([
    ['star',['星标','M12 2l3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1z']],
    ['target',['目标','M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 7-7m-2 2V4l3-3v3h3l-3 3z']],
    ...symbols.map((symbol,i)=>[String(i),[groups[i].title,symbol]]),
    ...subjects.filter(item=>item.dir!=='math').map(item=>[item.dir,[item.title,item.icon]])
  ]);
  const $=id=>document.getElementById(id);
  const folder=icon('M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18');
  const plus=icon('M12 5v14M5 12h14');
  const pencil=icon('M14 5l5 5M4 20l4.5-1L21 6.5 17.5 3 5 15.5z');
  const trash=icon('M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7M14 10v7');
  const sub=document.querySelector('.hero p'),defaultText=sub.textContent;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const speed=()=>window.mobileFlightTiming?.().rate||1;
  const standalone=item=>({title:item.title,symbol:item.dir==='math'?'3':item.dir,ids:[item.dir]});
  const presets=[...subjects.map(standalone),...defaults.filter(c=>c.ids.length>1&&c.title!=='水课')];
  const presetKey=card=>card.ids.join('|');
  let storedCards=[],removed=new Set();
  function presetIndex(preset){
    return cards.findIndex(c=>!c.children&&c.ids.length===preset.ids.length&&
      preset.ids.every(id=>c.ids.includes(id))&&
      (preset.ids.length===1?(!c.shortcut||preset.ids[0]!=='math'):c.title===preset.title));
  }
  // Keep the original cards, including nested merges and individual shortcuts.
  function grouped(card,children){
    return {...card,children,ids:[...new Set(children.flatMap(child=>child.ids))]};
  }
  function restoreCard(c){
    if(typeof c?.title!=='string'||!c.title.trim()||!Array.isArray(c.ids))return null;
    const ids=[...new Set(c.ids.filter(id=>byId.has(id)))];
    const card={title:c.title.trim().slice(0,12),symbol:choices.has(c.symbol)?c.symbol:'star',ids};
    if(Array.isArray(c.children)){
      const children=c.children.map(restoreCard).filter(Boolean);
      if(children.length===2&&Array.isArray(c.slots)&&c.slots.length===2&&
        c.slots.every(i=>Number.isSafeInteger(i)&&i>=0)&&c.slots[0]!==c.slots[1])card.slots=c.slots;
      if(children.length)return grouped(card,children);
    }
    if(!ids.length)return null;
    if(ids.length===1&&shortcuts.get(c.shortcut)?.dir===ids[0])card.shortcut=c.shortcut;
    // The previous merge format recorded only an ordered list of subject IDs.
    if(!c.manual&&c.symbol==='star'&&ids.length>1){
      const parts=defaults.filter(g=>g.ids.every(id=>ids.includes(id)))
        .sort((a,b)=>ids.indexOf(a.ids[0])-ids.indexOf(b.ids[0]));
      if(parts.length===2&&parts.flatMap(g=>g.ids).join()===ids.join())return grouped(card,parts);
    }
    if(c.manual)card.manual=true;
    return card;
  }
  function describe(card,path){
    const view={title:card.title,symbol:choices.get(card.symbol)[1],extractable:custom,source:card};
    if(card.children){
      if(custom)view.editFolder=dialog=>openFolderEditor(card,path,dialog);
      if(custom&&card.children.length>1)view.reorder=(from,to)=>{
        const children=card.children.slice();
        children.splice(to,0,children.splice(from,1)[0]);
        const updated=grouped(card,children);
        delete updated.slots;
        personal=cards=replaceFolder(cards,path,updated);
        clearUndo();
        persist();
        return homeView(cards[path[0]],path[0]);
      };
      view.items=card.children.map((child,i)=>{
        const nested=describe(child,[...path,i]);
        const base={title:child.title,icon:nested.symbol,source:child};
        if(!child.children&&nested.items.length===1&&!nested.items[0].branch)return {...nested.items[0],...base};
        return {...base,branch:nested,desc:nested.items.length+' 个入口'};
      });
    }else{
      view.items=card.shortcut?[shortcuts.get(card.shortcut)]:card.ids.flatMap(id=>{
        if(id!=='math')return [byId.get(id)];
        return card.ids.length===1?math:math.map(item=>({...item,title:'高数 · '+item.title}));
      });
    }
    return view;
  }
  function read(){
    storedCards=[];
    removed=new Set();
    try{
      const data=JSON.parse(localStorage.getItem(storageKey));
      const stored=Array.isArray(data)?data:data?.home;
      if(Array.isArray(data?.stored))storedCards=data.stored.map(restoreCard).filter(Boolean);
      if(Array.isArray(data?.removed))removed=new Set(presets.map(presetKey).filter(key=>data.removed.includes(key)));
      if(Array.isArray(stored)){
        const cards=stored.map(restoreCard).filter(Boolean);
        if(cards.length||!stored.length)return cards;
      }
    }catch{}
    try{
      const old=JSON.parse(localStorage.getItem('mobile_home_subjects_v1'));
      if(Array.isArray(old))return subjects.filter(item=>old.includes(item.dir)).map(standalone);
    }catch{}
    return defaults;
  }
  document.body.insertAdjacentHTML('beforeend',`
    <button type="button" id="library-open" title="管理首页卡片" aria-label="科目文件夹，管理首页卡片" aria-haspopup="dialog" aria-controls="library-panel">
      ${folder}<span id="library-count" hidden></span>
    </button>
    <div id="home-drop" aria-hidden="true" hidden>
      <div id="drop-folder">${folder}<span>收纳</span></div>
      <div id="drop-delete">${trash}<span>删除</span></div>
    </div>
    <dialog id="library-panel" aria-labelledby="library-title">
      <div class="library-head">
        <span class="library-sign">${folder}</span>
        <h2 id="library-title"></h2>
        <button type="button" id="lib-settings" hidden>设置卡片</button>
        <button type="button" id="lib-remove" hidden></button>
        <button type="button" class="dismiss" aria-label="关闭">${icon('M6 6l12 12M18 6 6 18')}</button>
      </div>
      <p id="library-caption"></p>
      <div id="library-content"></div>
      <div id="library-foot"></div>
    </dialog>
    <span role="status" id="library-message" hidden></span>`);
  const panel=$('library-panel'),content=$('library-content'),foot=$('library-foot');
  let cards,notice,custom,personal=read();
  const deleteKey='mobile_delete_confirmed_until';
  const deleteWindow=5*60*1000;
  let deleteUntil=0,captionTimer,undoTimer;
  try{deleteUntil=Number(sessionStorage.getItem(deleteKey))||0}catch{}
  function quickDelete(){
    const remaining=deleteUntil-Date.now();
    return remaining>0&&remaining<=deleteWindow;
  }
  const undoBar=document.createElement('div');
  undoBar.id='delete-undo';
  undoBar.innerHTML='<span role="status"></span><button type="button">撤销</button>';
  function clearUndo(){
    clearTimeout(undoTimer);
    undoBar.remove();
    undoBar.lastElementChild.onclick=null;
  }
  function offerUndo(title,restore){
    clearUndo();
    undoBar.firstElementChild.textContent='已删除「'+title+'」';
    undoBar.lastElementChild.onclick=()=>{clearUndo();restore()};
    if(panel.open)foot.before(undoBar);
    else document.body.appendChild(undoBar);
    undoTimer=setTimeout(clearUndo,6000);
  }
  const homeTiles=()=>[...grid.querySelectorAll('.group-tile')];
  function moveCard(from,to){
    const next=cards.slice();
    next.splice(to,0,next.splice(from,1)[0]);
    commit(next);
    return homeTiles()[to];
  }
  function sortFolder(el,ghost,start){
    const dialog=el.closest('.course-group'),header=dialog.querySelector('.dialog-header');
    const rows=[...dialog.querySelectorAll('.subject-card:not(.card-ghost)')],from=rows.indexOf(el);
    const sorter=window.cardSorter(rows,el);
    const centers=rows.map(row=>{
      const box=row.getBoundingClientRect();
      return box.top+box.height/2+dialog.scrollTop;
    });
    const bounds=dialog.getBoundingClientRect(),inset=header.offsetHeight;
    const scrollable=dialog.scrollHeight>dialog.clientHeight+1;
    const tip=header.querySelector('.extract-tip'),normal=tip.textContent;
    let to=from,home=null,moved=false;
    ghost.removeAttribute('data-extract');
    dialog.appendChild(ghost);
    dialog.classList.add('folder-sorting');
    tip.textContent=scrollable?'侧拖至首页':'拖出至首页';
    function stopSort(){
      sorter.stop();
      tip.textContent=normal;
      dialog.classList.remove('folder-sorting');
    }
    return {
      get offset(){return home?.offset},
      get scrollBox(){return home?null:dialog},
      get scrollInset(){return home?0:inset},
      get pauseScroll(){return !home&&(!moved||!scrollable)},
      move(pos){
        if(home)return home.move(pos);
        const dx=pos.x-start.x,dy=pos.y-start.y;
        moved ||= Math.hypot(dx,dy)>10;
        if(!moved)return;
        // Leave a buffer around the list. In long folders the top and bottom scroll.
        const side=Math.abs(dx)>45&&(pos.x<bounds.left+4||pos.x>bounds.right-4);
        const outside=!scrollable&&(pos.y<bounds.top+inset*.55||pos.y>bounds.bottom+18);
        if(side||outside){
          stopSort();
          home=extractSubject(el,ghost,start);
          home.move(pos);
          return;
        }
        const y=pos.y+dialog.scrollTop;
        let next=to;
        while(next<centers.length-1&&y>(centers[next]+centers[next+1])/2+6)next++;
        while(next>0&&y<(centers[next-1]+centers[next])/2-6)next--;
        if(next!==to)sorter.shift(to=next);
      },
      end(save){
        if(home)return home.end(save);
        stopSort();
        if(!dialog.open)return null;
        return save&&from!==to?el.reorder(to):el;
      }
    };
  }
  function extractSubject(el,ghost,start){
    if(el.sourceCard){
      const item=el.sourceCard;
      const existing=cards.findIndex(c=>JSON.stringify(c)===JSON.stringify(item));
      return dragToHome(el.closest('.course-group'),ghost,start,item,existing);
    }
    const key=el.dataset.extract,item=shortcuts.get(key);
    const card={...standalone(item),shortcut:key};
    if(item.dir==='math')card.title='高数 · '+item.title;
    const existing=cards.findIndex(c=>c.shortcut===key||
      (!c.children&&item.dir!=='math'&&c.ids.length===1&&c.ids[0]===item.dir&&c.title===card.title));
    return dragToHome(el.closest('.course-group'),ghost,start,card,existing);
  }
  function dragToHome(dialog,ghost,start,card,existing,storedIndex=-1){
    const tiles=homeTiles();
    const oldScroll=window.scrollY;
    const empty=grid.querySelector('.library-empty');
    if(empty)empty.hidden=true;
    grid.classList.add('sorting');
    const slot=existing<0?document.createElement('div'):tiles[existing];
    if(existing<0){
      slot.className='group-tile';
      grid.appendChild(slot);
      tiles.push(slot);
    }
    slot.classList.add('drag-slot','extract-slot');
    const size=slot.offsetWidth;
    const sorter=window.cardSorter(tiles,slot);
    const hint=document.createElement('div');
    hint.className='extract-bar';
    document.body.appendChild(hint);
    // Keep the original touch target in the dialog until release, even while the grid is visible.
    dialog.classList.add('extracting');
    document.body.appendChild(ghost);
    ghost.className='group-tile card-ghost extracted-tile';
    ghost.style.width=ghost.style.height=size+'px';
    const preview=existing<0?card:cards[existing];
    ghost.innerHTML=`<span class="tile-icon">${icon(choices.get(preview.symbol)[1])}</span><strong></strong>`;
    ghost.querySelector('strong').textContent=preview.title;
    let moved=false,valid=false;
    return {
      offset:{x:size/2,y:size*.72},
      move(pos){
        moved ||= Math.hypot(pos.x-start.x,pos.y-start.y)>14;
        const cancel=pos.y<76||pos.x<0||pos.x>innerWidth||pos.y>innerHeight;
        valid=moved&&!cancel;
        hint.classList.toggle('cancel-drop',cancel);
        const text=cancel?'松手取消':moved?(existing<0?'松手添加到首页':'松手移动已有卡片')+' · 上滑至此取消':'拖动选择位置 · 松手取消';
        if(hint.textContent!==text)hint.textContent=text;
        if(!cancel)sorter.move(pos);
      },
      end(save){
        const {to}=sorter.stop();
        grid.classList.remove('sorting');
        if(empty)empty.hidden=false;
        slot.classList.remove('drag-slot','extract-slot');
        if(existing<0)slot.remove();
        hint.remove();
        dialog.classList.remove('extracting');
        if(!save||!valid||!dialog.open){
          window.scrollTo(0,oldScroll);
          return null;
        }
        const layout=cards.slice();
        const independent=existing<0?card:layout.splice(existing,1)[0];
        layout.splice(to,0,independent);
        if(storedIndex>=0)storedCards.splice(storedIndex,1);
        const y=window.scrollY;
        dialog.close();
        commit(layout);
        window.scrollTo(0,y);
        const tile=homeTiles()[to];
        tile.scrollIntoView({block:'nearest'});
        return tile;
      }
    };
  }
  const cancelPresetDrag=window.enableCardDrag(panel,{
    selector:'[data-preset],[data-stored]',enabled:()=>custom&&panel.open&&!panel.classList.contains('removing'),
    begin(el,ghost,start){
      if(el.hasAttribute('data-stored')){
        const index=Number(el.dataset.stored);
        ghost.removeAttribute('data-stored');
        return dragToHome(panel,ghost,start,storedCards[index],-1,index);
      }
      const preset=presets[Number(el.dataset.preset)];
      ghost.removeAttribute('data-preset');
      return dragToHome(panel,ghost,start,preset,presetIndex(preset));
    }
  });
  const cancelHomeDrag=window.enableCardDrag(grid,{
    selector:'.group-tile,[data-extract]',
    enabled:el=>custom&&(el.hasAttribute('data-extract')?
      !!el.closest('dialog[open]:not(.returning)'):cards.length>0),
    begin(el,ghost,start){
      if(el.reorder)return sortFolder(el,ghost,start);
      if(el.hasAttribute('data-extract'))return extractSubject(el,ghost,start);
      const tiles=homeTiles(),from=tiles.indexOf(el);
      const sorter=window.cardSorter(tiles,el);
      const dock=$('home-drop'),left=$('drop-folder'),right=$('drop-delete');
      dock.hidden=false;
      const leftBox=left.getBoundingClientRect(),rightBox=right.getBoundingClientRect();
      let slot=from,center=false,ready=false,timer,preview,zone=null,moved=false;
      function dropZone({x,y}){
        if(y<leftBox.top-14||y>innerHeight||x<0||x>innerWidth)return null;
        if(x<leftBox.right+10)return left;
        if(x>rightBox.left-10)return right;
        return null;
      }
      function highlight(node){
        zone=node;
        if(node){
          const box=node===left?leftBox:rightBox;
          const side=ghost.offsetWidth,scale=Math.min(.72,box.width/side);
          ghost.style.setProperty('--dock-scale',scale);
          ghost.style.setProperty('--dock-position',(box.left+(box.width-side)/2)+'px '+(box.top-(side+side*scale)/2-17)+'px');
        }
        for(const target of [left,right]){
          const active=target===node;
          target.classList.toggle('drop-active',active);
          target.querySelector('span').textContent=target===right&&active&&quickDelete()?'松手即删':(active?'松手':'')+(target===left?'收纳':'删除');
        }
        ghost.classList.toggle('over-dock',!!node);
      }
      function clearTarget(){
        clearTimeout(timer);
        preview?.remove();
        tiles[slot].classList.remove('merge-target','merge-pending');
        ghost.classList.remove('merge-hidden');
        ready=false;
      }
      return {
        get pauseScroll(){return !moved||!!zone},
        move(pos){
          moved ||= Math.hypot(pos.x-start.x,pos.y-start.y)>12;
          if(!moved)return;
          const nextZone=dropZone(pos);
          if(nextZone!==zone){
            clearTarget();
            highlight(nextZone);
            center=false;
            slot=from;
            sorter.shift(from);
          }
          if(zone)return;
          // Once inside a merge target, allow small finger movements without restarting the timer.
          const hit=sorter.locate(pos);
          const radius=center&&hit.slot===slot ? .42 : .30;
          const over=hit.slot!==from&&hit.distance<radius;
          if(hit.slot===slot&&over===center)return;
          clearTarget();
          slot=hit.slot;
          center=over;
          if(!center){
            timer=setTimeout(()=>sorter.shift(slot),125);
            return;
          }
          sorter.shift(from);
          const target=tiles[slot];
          timer=setTimeout(()=>{
            target.classList.add('merge-pending');
            preview=document.createElement('span');
            preview.className='merge-preview';
            preview.innerHTML=`<span class="merge-pair">${icon(choices.get(cards[slot].symbol)[1])}${plus}${icon(choices.get(cards[from].symbol)[1])}</span><span class="merge-label">停留合并</span><i></i>`;
            target.appendChild(preview);
            ghost.classList.add('merge-hidden');
            timer=setTimeout(()=>{
              ready=true;
              target.classList.replace('merge-pending','merge-target');
              preview.querySelector('.merge-label').textContent='松手合并';
            },290);
          },85);
        },
        end(save){
          const merge=save&&ready;
          const action=zone;
          clearTarget();
          highlight(null);
          dock.hidden=true;
          sorter.stop();
          if(save&&action===left){
            storedCards.unshift(cards[from]);
            commit(cards.filter((_,i)=>i!==from));
            const btn=$('library-open');
            if(!reduce.matches)btn.animate([{scale:'.82'},{scale:'1.15'},{scale:'1'}],{duration:330});
            return null;
          }
          if(save&&action===right){
            deleteHome(from,()=>panel.close());
            return null;
          }
          if(merge){openMerge(from,slot);return null}
          return save&&from!==slot?moveCard(from,slot):el;
        }
      };
    },
    keyboard(el,delta){
      if(el.reorder){
        const rows=[...el.closest('dialog').querySelectorAll('.subject-card:not(.card-ghost)')];
        const to=rows.indexOf(el)+Math.sign(delta);
        if(rows[to])el.reorder(to).focus();
        return;
      }
      if(el.hasAttribute('data-extract'))return;
      const from=homeTiles().indexOf(el),to=from+delta;
      if(to>=0&&to<cards.length)moveCard(from,to).focus();
    }
  });
  grid.addEventListener('cancel-extract',cancelHomeDrag);
  function homeView(card,index){
    const view=describe(card,[index]);
    if(custom&&card.children?.length>1)view.split=dialog=>openSplit(index,dialog);
    return view;
  }
  function apply(layout,focus=-1){
    clearUndo();
    cancelHomeDrag();
    cancelPresetDrag();
    cards=layout;
    $('library-count').hidden=!storedCards.length;
    $('library-count').textContent=storedCards.length;
    grid.classList.toggle('can-sort',custom&&cards.length>0);
    sub.hidden=!cards.length;
    sub.textContent=
      custom?(cards.length>1?'长按整理，叠放停留可合并':'长按卡片，拖到下方整理'):defaultText;
    renderCards(cards.map(homeView));
    if(!cards.length){
      grid.innerHTML=`<button class="library-empty" type="button" aria-haspopup="dialog" aria-controls="library-panel">${folder}从左下角添加卡片</button>`;
      grid.firstElementChild.onclick=()=>open();
    }
    const tile=grid.querySelectorAll('.group-tile')[focus];
    if(tile){
      tile.scrollIntoView({block:'nearest'});
      if(!reduce.matches&&tile.animate)tile.animate(
        [{opacity:0,transform:'translateY(20px) scale(.9)'},{opacity:1,transform:'none'}],
        {duration:370/speed(),easing:'cubic-bezier(.2,.72,.26,1)'});
    }
  }
  function persist(){
    try{
      // Persist a move between the shelf and the grid in a single write.
      const data={home:personal,stored:storedCards,removed:[...removed]};
      localStorage.setItem(storageKey,JSON.stringify(data));
    }
    catch{
      const msg=$('library-message');
      msg.hidden=false;msg.textContent='无法保存到浏览器，本次调整仅在当前页面生效';
      clearTimeout(notice);notice=setTimeout(()=>msg.hidden=true,4000);
    }
  }
  function commit(layout,focus=-1){
    personal=layout;
    persist();
    panel.close();
    apply(layout,focus);
  }
  function page(title,caption,body,actions){
    clearUndo();
    clearTimeout(captionTimer);
    panel.querySelector('.delete-note')?.remove();
    $('lib-settings').hidden=true;
    $('lib-remove').hidden=true;
    panel.classList.remove('removing');
    panel.querySelector('.library-sign').innerHTML=folder;
    $('library-title').textContent=title;
    $('library-caption').textContent=caption;
    content.innerHTML=body;
    const picker=content.querySelector('.lib-icons');
    if(picker){
      picker.onchange=()=>panel.querySelector('.library-sign').innerHTML=icon(choices.get(selectedIcon())[1]);
      picker.onchange();
    }
    foot.innerHTML=actions;
    content.scrollTop=0;
  }
  function iconPicker(symbol,label){
    return `<h3>${label}</h3>
      <div class="lib-icons" role="radiogroup" aria-label="${label}">
        ${[...choices].map(([id,[title,path]])=>`<label title="${title}"><input type="radio" name="lib-icon" aria-label="${title}" value="${id}" ${symbol===id?'checked':''}>${icon(path)}</label>`).join('')}
      </div>`;
  }
  const selectedIcon=()=>content.querySelector('input[name="lib-icon"]:checked').value;
  function bindFolderName(button,initial=''){
    const name=$('lib-name');
    name.value=initial;
    name.oninput=()=>button.disabled=!name.value.trim();
    name.oninput();
    name.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&!button.disabled)button.click();
    };
    return name;
  }
  function openFolderEditor(card,path,dialog){
    edit(path[0],card,{path,dialog});
    showPanel();
  }
  // Rebuild only this branch, refreshing subject IDs at every parent level.
  function replaceFolder(list,path,folder,depth=0){
    const next=list.slice(),index=path[depth],parent=list[index];
    next[index]=depth===path.length-1?folder:
      grouped(parent,replaceFolder(parent.children,path,folder,depth+1));
    return next;
  }
  function cardIdentity(card){
    const preset=matchingPreset(card);
    if(preset)return presetKey(preset);
    return [card.title,card.symbol,card.ids,card.shortcut,card.children?.map(cardIdentity)];
  }
  const cardKey=card=>JSON.stringify(cardIdentity(card));
  function openMerge(from,to){
    const pair=[cards[to],cards[from]];
    page('合并卡片','打开新卡片后，先选择下面的卡片，再进入练习。',
      `<div class="merge-sources">${pair.map(c=>`<div><span class="lib-symbol">${icon(choices.get(c.symbol)[1])}</span><strong></strong></div>`).join(plus)}</div>
       <label class="lib-label" for="lib-name">新卡片名称</label>
       <input type="text" id="lib-name" maxlength="12" placeholder="例如，期末冲刺" autocomplete="off" enterkeyhint="done">
       ${iconPicker('star','文件夹图标')}`,
      `<button type="button" id="lib-back">取消</button><button type="button" id="lib-merge" class="lib-main" disabled>确认合并</button>`);
    content.querySelectorAll('.merge-sources strong').forEach((name,i)=>name.textContent=pair[i].title);
    const merge=$('lib-merge'),name=bindFolderName(merge);
    $('lib-back').onclick=()=>panel.close();
    merge.onclick=()=>{
      const layout=cards.slice();
      layout[to]=grouped({title:name.value.trim(),symbol:selectedIcon(),slots:[to,from]},pair);
      layout.splice(from,1);
      commit(layout,to-(from<to?1:0));
    };
    showPanel();
    name.focus({preventScroll:true});
  }
  function openSplit(index,dialog){
    const group=cards[index],slots=group.slots;
    // Restore the old positions if the group stayed put. Otherwise unpack it in place.
    const original=slots&&slots[0]-Number(slots[1]<slots[0])===index&&Math.max(...slots)<=cards.length;
    const parts=group.children.map((card,i)=>({card,pos:slots?.[i]??i})).sort((a,b)=>a.pos-b.pos);
    const layout=cards.slice();
    layout.splice(index,1);
    parts.forEach((part,i)=>{
      if(!original)part.pos=index+i;
      layout.splice(part.pos,0,part.card);
    });
    page('拆分卡片','「'+group.title+'」将拆成以下 '+parts.length+' 张卡片，放回首页。',
      `<div class="merge-sources split-sources">${parts.map(({card})=>`<div>
         <span class="lib-symbol">${icon(choices.get(card.symbol)[1])}</span><strong></strong>
       </div>`).join('')}</div>`,
      '<button type="button" id="lib-back">取消</button><button type="button" class="lib-main" id="lib-split">确认拆分</button>');
    content.querySelectorAll('.split-sources strong').forEach((el,i)=>el.textContent=parts[i].card.title);
    $('lib-back').onclick=()=>panel.close();
    $('lib-split').onclick=()=>{
      if(cards[index]!==group||!custom||!dialog.open){panel.close();return}
      panel.close();
      dialog.close();
      const origin=homeTiles()[index].getBoundingClientRect();
      commit(layout);
      const tiles=homeTiles();
      tiles[parts[0].pos].focus({preventScroll:true});
      tiles[parts[0].pos].scrollIntoView({block:'nearest'});
      if(reduce.matches||!grid.animate)return;
      parts.forEach(({pos},i)=>{
        const tile=tiles[pos],end=tile.getBoundingClientRect();
        tile.animate([
          {opacity:0,transform:`translate(${origin.left-end.left}px,${origin.top-end.top}px) scale(.7)`},
          {opacity:1,transform:'none'}
        ],{duration:425/speed(),delay:i*85/speed(),fill:'backwards',easing:'cubic-bezier(.2,.75,.25,1)'});
      });
    };
    showPanel();
  }
  // Only an explicit deletion starts the interval. Quick deletions never extend it.
  function requestDeletion(card,message,label,accept,back){
    if(quickDelete()){
      accept();
      return false;
    }
    confirmChange('删除「'+card.title+'」？',message,label,()=>{
      deleteUntil=Date.now()+deleteWindow;
      try{sessionStorage.setItem(deleteKey,String(deleteUntil))}catch{}
      accept();
    },back);
    $('lib-confirm').classList.add('danger');
    $('library-caption').insertAdjacentHTML('afterend','<div class="delete-note">确认后，5 分钟内删除卡片不再询问。</div>');
    if(!panel.open)showPanel();
    return true;
  }
  function deleteHome(index,back){
    const card=cards[index];
    requestDeletion(card,'只删除首页卡片，题库和练习记录都会保留。','删除',()=>{
      const update=layout=>{
        if(back!==manage)return commit(layout);
        personal=layout;
        persist();
        apply(layout);
        manage();
      };
      update(cards.filter((_,i)=>i!==index));
      offerUndo(card.title,()=>{
        const next=cards.slice();
        next.splice(index,0,card);
        update(next);
      });
    },back);
  }
  function matchingPreset(card){
    if(card.children||card.shortcut||card.manual)return;
    return presets.find(p=>presetKey(p)===presetKey(card)&&(p.title===card.title||
      (card.title==='C 语言'&&p.ids[0]==='c-written')));
  }
  function deleteShelfCard(card,saved,index){
    const preset=saved?matchingPreset(card):card;
    const pinned=saved?-1:presetIndex(card);
    const message=saved?'会从文件夹删除这张收纳卡片，题库和练习记录都会保留。':
      '只移除文件夹中的预设，首页和练习记录不变。之后可用「恢复预设」找回。';
    const asked=requestDeletion(card,message,saved?'删除卡片':'删除预设',()=>{
      const wasRemoved=preset&&removed.has(presetKey(preset));
      if(saved)storedCards.splice(index,1);
      if(preset)removed.add(presetKey(preset));
      function refresh(){
        persist();
        $('library-count').hidden=!storedCards.length;
        $('library-count').textContent=storedCards.length;
        shelf(true);
      }
      refresh();
      offerUndo(card.title,()=>{
        if(saved)storedCards.splice(index,0,card);
        if(preset&&!wasRemoved)removed.delete(presetKey(preset));
        refresh();
      });
    },()=>shelf(true));
    if(asked&&pinned>=0){
      const remove=document.createElement('button');
      remove.type='button';
      remove.id='lib-unpin';
      remove.textContent='仅从首页移除';
      remove.onclick=()=>deleteHome(pinned,()=>shelf(true));
      foot.insertBefore(remove,$('lib-confirm'));
    }
  }
  function deletionCaption(){
    if(!quickDelete())return;
    const caption=$('library-caption'),normal=caption.textContent;
    caption.textContent='轻点即可删除，6 秒内可撤销最近一次删除。';
    captionTimer=setTimeout(()=>caption.textContent=normal,deleteUntil-Date.now());
  }
  function shelf(deleting=false){
    const archived=new Set(storedCards.map(matchingPreset).filter(Boolean));
    function gridButtons(list,saved){
      return list.map((card,i)=>{
        if(!saved&&(removed.has(presetKey(card))||archived.has(card)))return '';
        const pinned=!saved&&presetIndex(card)>=0;
        return `<button type="button" class="preset-card" data-${saved?'stored':'preset'}="${i}">
          <span class="lib-symbol">${icon(choices.get(card.symbol)[1])}</span>
          <strong></strong>
          ${deleting?'<i>'+icon('M5 12h14')+'</i>':pinned?'<i>'+icon('M5 12l4 4L19 6')+'</i>':''}</button>`;
      }).join('');
    }
    const available=gridButtons(presets,false);
    const hasCards=!!(storedCards.length||available);
    deleting=deleting===true&&hasCards;
    const savedGrid=storedCards.length?`<h3>已收纳 · ${storedCards.length}</h3><div class="preset-grid stored-grid">${gridButtons(storedCards,true)}</div>`:'';
    page(storedCards.length?'卡片文件夹':'预设卡片',
      !hasCards?'文件夹里暂无卡片，可以恢复预设或新建卡片。':deleting?'轻点要删除的卡片，确认后移除。':'长按拖到首页，打勾的卡片已在首页。',
      savedGrid+(storedCards.length&&available?'<h3>预设卡片</h3>':'')+`<div class="preset-grid">${available}</div>`,
      (removed.size?'<button type="button" id="lib-restore">恢复预设</button>':'')+
      (deleting?'<button type="button" id="lib-finish" class="lib-main">完成</button>':`<button type="button" id="lib-new" class="lib-main">${plus}新建卡片</button>`));
    panel.classList.toggle('removing',deleting);
    if(deleting)deletionCaption();
    const remove=$('lib-remove');
    remove.hidden=!hasCards;
    remove.innerHTML=deleting?'取消':trash+'删除';
    remove.onclick=()=>shelf(!deleting);
    content.querySelectorAll('.preset-card').forEach(button=>{
      const saved=button.hasAttribute('data-stored');
      const index=Number(saved?button.dataset.stored:button.dataset.preset);
      const card=(saved?storedCards:presets)[index],at=saved?-1:presetIndex(card);
      button.querySelector('strong').textContent=card.title;
      button.setAttribute('aria-label',deleting?'删除「'+card.title+'」':card.title+(at>=0?'，已在首页':'，添加到首页'));
      button.onclick=()=>{
        if(deleting)return deleteShelfCard(card,saved,index);
        if(saved)storedCards.splice(index,1);
        if(at<0)commit([...cards,card],cards.length);
        else{
          panel.close();
          const tile=homeTiles()[at];
          tile.scrollIntoView({block:'nearest'});
          tile.focus({preventScroll:true});
          if(!reduce.matches)tile.animate([{scale:'1'},{scale:'.92',borderColor:'var(--blue)'},{scale:'1'}],{duration:460});
        }
      };
    });
    if($('lib-restore'))$('lib-restore').onclick=()=>{removed.clear();persist();shelf()};
    if(deleting)$('lib-finish').onclick=()=>shelf();
    else $('lib-new').onclick=()=>edit();
  }
  let creationDraft;
  function manage(){
    page('设置卡片',cards.length?'点卡片编辑，或点垃圾桶从首页移除。':'首页还没有卡片，可以返回新建或从文件夹添加。',
      `<div class="lib-list">${cards.map((card,i)=>`
        <div class="lib-card-row">
        <button type="button" class="lib-entry" data-edit="${i}">
          <span class="lib-symbol">${icon(choices.get(card.symbol)[1])}</span>
          <span class="lib-copy"><strong></strong><small>${card.shortcut?'快捷入口 · '+shortcuts.get(card.shortcut).title:card.ids.length===1&&card.ids[0]==='math'?'随机组卷、自由刷题、公式速查':card.ids.map(id=>byId.get(id).title).join('、')}</small></span>
          ${pencil}
        </button>
        <button type="button" class="lib-trash" data-delete="${i}" title="删除卡片">${trash}</button>
        </div>`).join('')}</div>`,
      `<button type="button" id="lib-default">重置卡片</button><button type="button" id="lib-create-back" class="lib-main">返回新建卡片</button>`);
    if(cards.length&&quickDelete()){
      $('library-caption').textContent='点垃圾桶直接删除，6 秒内可撤销最近一次删除。';
      captionTimer=setTimeout(()=>$('library-caption').textContent='点卡片编辑，或点垃圾桶从首页移除。',deleteUntil-Date.now());
    }
    content.querySelectorAll('[data-edit]').forEach((btn,i)=>{
      btn.querySelector('strong').textContent=cards[i].title;
      if(cards[i].children)btn.querySelector('small').textContent=cards[i].children.map(c=>c.title).join('、');
      btn.onclick=()=>edit(i);
    });
    content.querySelectorAll('[data-delete]').forEach((btn,i)=>{
      btn.setAttribute('aria-label','删除卡片「'+cards[i].title+'」');
      btn.onclick=()=>deleteHome(i,manage);
    });
    $('lib-create-back').onclick=()=>edit(-1,creationDraft);
    $('lib-default').onclick=()=>confirmChange('重置自定义卡片？','这会用原来的四张卡片替换自定义卡片。想保留当前布局，可以在设置里切换到默认模式。','重置',()=>commit(defaults),manage);
  }
  function confirmChange(title,message,action,accept,back){
    page(title,message,'',`<button type="button" id="lib-back">取消</button><button type="button" class="lib-main" id="lib-confirm">${action}</button>`);
    $('lib-back').onclick=back;
    $('lib-confirm').onclick=accept;
    $('lib-back').focus({preventScroll:true});
  }
  let subjectDrag,subjectKey;
  const cancelSubjectDrag=window.enableCardDrag(content,{
    selector:'.sort-item',scrollBox:content,enabled:()=>true,
    begin:el=>subjectDrag(el),keyboard:(el,delta)=>subjectKey(el,delta)
  });
  function edit(index=-1,draft=cards[index]||{title:'',symbol:'star',ids:[]},folderEdit=null){
    const create=index<0;
    const part=(child,i)=>({dir:'part-'+i,title:child.title,icon:choices.get(child.symbol)[1],child});
    const parts=draft.children?.map(part);
    const available=new Map();
    let options=subjects;
    if(parts){
      const sources=[...cards.filter((c,i)=>i!==index&&c!==draft),...storedCards,
        ...presets.filter(c=>!removed.has(presetKey(c)))];
      for(const c of sources){
        const key=cardKey(c);
        if(!available.has(key))available.set(key,c);
      }
      const included=new Set(draft.children.map(cardKey));
      options=parts.slice();
      for(const [key,c] of available)if(!included.has(key))options.push(part(c,options.length));
    }
    const optionById=new Map(options.map(item=>[item.dir,item]));
    let ids=parts?parts.map(item=>item.dir):draft.ids.slice();
    page(parts?'编辑文件夹':create?'新建卡片':'编辑卡片','',
      `<label for="lib-name" class="lib-label">${parts?'文件夹':'卡片'}名称</label>
       <input type="text" id="lib-name" placeholder="例如，考前冲刺" maxlength="12" autocomplete="off" enterkeyhint="done">
       ${iconPicker(draft.symbol,parts?'文件夹图标':'卡片图标')}
       <div class="library-tools"><span id="lib-total" aria-live="polite"></span><button type="button" id="lib-toggle"></button></div>
       <p class="sort-help">${parts?'轻点 ＋ 或 − 增减卡片，长按拖动调整顺序。':'轻点增减科目，长按拖动可排序或移入移出。'}</p>
       <div class="subject-zone" id="picked-zone">
         <div id="picked" class="library-picks" aria-label="${parts?'文件夹内的卡片':'卡片内的科目'}"></div>
       </div>
       ${parts?'<p class="folder-note" role="status" hidden></p>':''}
       <div class="subject-zone" id="pool-zone">
         <h3>可添加${parts?'卡片':'科目'}</h3>
         <div id="pool" class="library-picks" aria-label="可添加${parts?'卡片':'科目'}"></div>
       </div>`,
      `<button type="button" id="lib-back">${folderEdit?'取消':'返回'}</button>
       <button type="button" id="lib-save" class="lib-main">${create?'创建卡片':'保存修改'}</button>`);
    const name=$('lib-name'),save=$('lib-save'),toggle=$('lib-toggle');
    if(parts)bindFolderName(save,draft.title);
    else name.value=draft.title;
    const picked=$('picked'),pool=$('pool');
    const labels=new Map(options.map(item=>{
      const label=document.createElement('label');
      label.className='sort-item';
      label.dataset.id=item.dir;
      label.innerHTML=`<input type="checkbox" value="${item.dir}"><span class="pick-index" aria-hidden="true"></span>
        <span class="pick-title"></span><i>${plus}</i>`;
      label.querySelector('.pick-title').textContent=item.title;
      const input=label.querySelector('input');
      input.onchange=()=>{
        const focus=input.matches(':focus-visible');
        ids=input.checked?[...ids,item.dir]:ids.filter(id=>id!==item.dir);
        draw();
        if(focus)input.focus({preventScroll:true});
        if(!reduce.matches)label.animate([{opacity:.35,scale:'.91'},{opacity:1,scale:'1'}],{duration:200});
      };
      return [item.dir,label];
    }));
    function toStore(){
      const kept=new Set(ids.map(id=>cardKey(optionById.get(id).child)));
      return draft.children.filter(child=>{
        const key=cardKey(child);
        if(available.has(key)||kept.has(key))return false;
        kept.add(key);
        return true;
      });
    }
    function update(){
      save.disabled=!name.value.trim()||!ids.length;
      $('lib-total').textContent=parts?'文件夹内 · '+ids.length+' 张':'卡片内科目 · '+ids.length+' 门';
      if(parts){
        const count=toStore().length,note=content.querySelector('.folder-note');
        note.hidden=!count;
        note.textContent=count?'保存后，移出的 '+count+' 张独立卡片将放入左下角收纳夹。':'';
      }
      toggle.textContent=ids.length===options.length?'取消全选':'全选';
    }
    function draw(){
      for(const [id,label] of labels){
        const n=ids.indexOf(id);
        label.querySelector('input').checked=n>=0;
        label.querySelector('.pick-index').innerHTML=n<0?icon(optionById.get(id).icon):String(n+1);
        label.querySelector('i').innerHTML=n<0?plus:icon('M5 12h14');
      }
      picked.replaceChildren(...ids.map(id=>labels.get(id)));
      pool.replaceChildren(...options.filter(item=>!ids.includes(item.dir)).map(item=>labels.get(item.dir)));
      update();
    }
    name.oninput=update;
    toggle.onclick=()=>{
      ids=ids.length===options.length?[]:[...new Set([...ids,...labels.keys()])];
      draw();
    };
    subjectKey=(el,delta)=>{
      const from=ids.indexOf(el.dataset.id),to=from+delta;
      if(from<0||to<0||to>=ids.length)return;
      ids.splice(to,0,ids.splice(from,1)[0]);
      draw();
      el.querySelector('input').focus();
    };
    subjectDrag=el=>{
      const id=el.dataset.id,inside=ids.includes(id);
      const sorter=inside?window.cardSorter([...picked.children],el):null;
      const top=$('picked-zone'),bottom=$('pool-zone');
      let zone=null,insert=null;
      const hint=content.querySelector('.sort-help'),original=hint.textContent;
      hint.classList.add('drag-help');
      const hit=(element,{x,y})=>{
        const b=element.getBoundingClientRect();
        return x>=b.left-3&&x<=b.right+3&&y>=b.top-4&&y<=b.bottom+4;
      };
      return {
        move(pos){
          zone=hit(top,pos)?top:hit(bottom,pos)?bottom:null;
          top.classList.toggle('drop-zone',zone===top);
          bottom.classList.toggle('drop-zone',inside&&zone===bottom);
          if(inside&&zone===top)sorter.move(pos);
          insert?.classList.remove('insert-before');
          insert=!inside&&zone===top?[...picked.children].find(item=>hit(item,pos)):null;
          insert?.classList.add('insert-before');
          const message=zone===top?(inside?'松手放到虚线框内':insert?'松手添加到第 '+(ids.indexOf(insert.dataset.id)+1)+' 位':'松手添加到末尾'):
            inside&&zone===bottom?'松手移出':inside?'拖到下方可移出，拖到其他位置可排序':'拖到上方可添加';
          if(hint.textContent!==message)hint.textContent=message;
        },
        end(save){
          const order=sorter?.stop().order;
          hint.textContent=original;
          hint.classList.remove('drag-help');
          top.classList.remove('drop-zone');
          bottom.classList.remove('drop-zone');
          insert?.classList.remove('insert-before');
          if(!save||!zone)return el;
          if(zone===bottom&&inside)ids=ids.filter(value=>value!==id);
          else if(zone===top&&inside)ids=order.map(item=>item.dataset.id);
          else if(zone===top)ids.splice(insert?ids.indexOf(insert.dataset.id):ids.length,0,id);
          draw();
          return el;
        }
      };
    };
    function current(){
      const card={title:name.value.trim(),symbol:selectedIcon(),ids:[...ids]};
      if(parts){
        const children=ids.map(id=>optionById.get(id).child);
        if(draft.slots&&children.length===2&&children.every((child,i)=>child===draft.children[i]))card.slots=draft.slots;
        return grouped(card,children);
      }
      card.manual=true;
      if(ids.length===1&&shortcuts.get(draft.shortcut)?.dir===ids[0])card.shortcut=draft.shortcut;
      return card;
    }
    if(create){
      $('lib-settings').hidden=false;
      $('lib-settings').onclick=()=>{creationDraft=current();manage()};
    }
    $('lib-back').onclick=folderEdit?()=>panel.close():create?()=>shelf():manage;
    save.onclick=()=>{
      if(folderEdit&&(!custom||!folderEdit.dialog.open)){panel.close();return}
      if(parts){
        const folder=current();
        if(!folder.title||!folder.children.length)return;
        storedCards.unshift(...toStore());
        if(folderEdit)folderEdit.dialog.close();
        commit(replaceFolder(cards,folderEdit?.path||[index],folder),index);
        return;
      }
      const next=[...cards];
      if(create)next.unshift(current());else next[index]=current();
      commit(next,create?0:index);
    };
    draw();
  }
  function open(create=false){
    if(create)edit();else shelf();
    showPanel();
  }
  function showPanel(){
    panel.showModal();
    if(!reduce.matches&&panel.animate)panel.animate(
      [{opacity:0,transform:'translateY(26px) scale(.94)'},{opacity:1,transform:'none'}],
      {duration:285/speed(),easing:'cubic-bezier(.22,.74,.25,1)'});
  }
  $('library-open').onclick=()=>open();
  panel.querySelector('.dismiss').onclick=()=>panel.classList.contains('extracting')?cancelPresetDrag():panel.close();
  panel.addEventListener('close',()=>{cancelPresetDrag();cancelSubjectDrag();subjectDrag=subjectKey=creationDraft=null});
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const b=panel.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();
  });
  // Layout selection is independent of the saved collection.
  window.setHomeLayout=mode=>{
    if(custom===(mode==='custom'))return;
    custom=mode==='custom';
    if(panel.open)panel.close();
    $('library-open').hidden=!custom;
    apply(custom?personal:defaults);
  };
  function reloadCards(){
    personal=read();
    if(custom&&!panel.open)apply(personal);
  }
  window.addEventListener('storage',e=>{if(e.key===storageKey||e.key===null)reloadCards()});
  window.addEventListener('pageshow',e=>{if(e.persisted)reloadCards()});
};
