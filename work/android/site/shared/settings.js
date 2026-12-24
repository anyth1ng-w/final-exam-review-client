/* Shared preferences for the mobile build. */
(() => {
  const $ = id => document.getElementById(id);
  const old = $('portalThemeBtn') || $('themeToggleBtn') || $('theme');
  if (!old) return;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  function save(key, value) {
    try { if (read(key) !== value) localStorage.setItem(key,value); }
    catch { $('desk-notice').textContent='浏览器存储不可用，设置仅对本页生效。'; }
  }
  const icon = (path,size=20) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="${path}"/></svg>`;
  const trigger=document.createElement('button');
  trigger.type='button';
  trigger.id='desk-settings';
  trigger.title='设置';
  trigger.setAttribute('aria-label','设置');
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-controls','desk-panel');
  trigger.innerHTML=icon('M9.6 4.5 10.2 2h3.6l.6 2.5 1.9.8 2.2-1.4 2.6 2.6-1.4 2.2.8 1.9 2.1.5v2.8l-2.3.6-.8 1.9 1.3 2.1-2.5 2.5-2.2-1.3-1.9.8-.5 2.1h-3.4l-.5-2.1-1.9-.8L5.7 21l-2.5-2.5 1.3-2.1-.8-1.9-2.3-.6v-2.8l2.1-.5.8-1.9-1.4-2.2 2.6-2.6 2.2 1.4zM15.7 12.3a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 0 1 7.4 0z',21);
  // Keep legacy theme targets for the subject-specific renderers.
  old.style.setProperty('display','none','important');
  old.after(trigger);
  const panel=document.createElement('dialog');
  panel.id='desk-panel';
  panel.setAttribute('aria-labelledby','desk-title');
  panel.innerHTML=`
    <div class="ds-head"><h2 id="desk-title">设置</h2><button type="button" class="dismiss" aria-label="关闭设置">${icon('M6 6l12 12M18 6 6 18')}</button></div>
    <div class="ds-title" id="ds-layout-label">首页布局</div>
    <div class="ds-mode ds-layout" role="group" aria-labelledby="ds-layout-label">
      <button type="button" data-layout="default">${icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',18)}默认模式</button>
      <button type="button" data-layout="custom">${icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14v7M14 17.5h7',18)}自定义模式</button>
    </div>
    <div class="ds-layout-info"><span id="desk-layout-info" role="status"></span><button type="button" id="desk-manage" hidden>打开文件夹</button></div>
    <div class="ds-title" id="ds-mode-label">显示模式</div>
    <div class="ds-mode" role="group" aria-labelledby="ds-mode-label">
      <button type="button" data-mode="light">${icon('M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0')}浅色</button>
      <button type="button" data-mode="dark">${icon('M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11z')}深色</button>
      <button type="button" data-mode="auto">${icon('M5 4h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM12 17v4m-4 0h8')}跟随系统</button>
    </div>
    <div class="ds-speed"><label class="ds-title" for="desk-rate">卡片飞出速度</label><output id="desk-value" for="desk-rate"></output></div>
    <input type="range" id="desk-rate" min="0.5" max="2" step="0.1" value="1">
    <div class="ds-ends"><span>慢 · 0.5×</span><button type="button" id="desk-normal">恢复 1×</button><span>快 · 2×</span></div>
    <div class="ds-sample">
      <div class="ds-mini" aria-hidden="true">${[1,2,3].map(()=>'<i></i>').join('')}</div>
      <button type="button" id="desk-replay">${icon('M20 10a8 8 0 1 0-1 6M20 4v6h-6',16)}重播</button>
    </div>
    <div role="status" id="desk-notice"></div>
    <button type="button" id="desk-done">完成</button>`;
  document.body.appendChild(panel);
  let mode='auto',speed=1,timer;
  const layoutKey='mobile_home_layout';
  function syncLayout(){
    const saved=read(layoutKey);
    const hasCards=read('mobile_home_cards_v2')!==null||read('mobile_home_subjects_v1')!==null;
    displayLayout(saved==='custom'||(saved===null&&hasCards)?'custom':'default');
  }
  function displayLayout(layout){
    const custom=layout==='custom';
    panel.querySelectorAll('[data-layout]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.layout===layout)));
    $('desk-layout-info').textContent=custom?'从首页左下角的文件夹管理卡片。':'显示原来的四宫格，保留自定义卡片。';
    $('desk-manage').hidden=!custom||!$('library-open');
    window.setHomeLayout?.(layout);
  }
  for(const button of panel.querySelectorAll('[data-layout]'))button.onclick=()=>{
    save(layoutKey,button.dataset.layout);
    displayLayout(button.dataset.layout);
  };
  $('desk-manage').onclick=()=>{
    panel.close();
    $('library-open').focus({preventScroll:true});
    $('library-open').click();
  };
  const rate=$('desk-rate');
  const samples=[...panel.querySelectorAll('.ds-mini i')];
  function theme(){
    const selected=mode==='auto'?(system.matches?'dark':'light'):mode;
    document.documentElement.dataset.theme=selected;
    if(document.documentElement.dataset.course==='military')document.documentElement.classList.toggle('dark',selected==='dark');
    const meta=document.querySelector('meta[name="color-scheme"]');
    if(meta)meta.content=selected;
    const bar=document.querySelector('meta[name="theme-color"]');
    if(bar)bar.content=selected==='dark'?'#101723':'#f5f7fb';
    save('portal_theme',selected);
    panel.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  }
  function displayRate(){
    const label=speed.toFixed(1)+'×';
    $('desk-value').textContent=label;
    rate.value=speed;
    rate.setAttribute('aria-valuetext',speed.toFixed(1)+' 倍');
    rate.style.setProperty('--amount',(speed-.5)/1.5*100+'%');
    document.documentElement.style.setProperty('--flight-rate',speed);
  }
  function sync(){
    const preference=read('mobile_theme_choice')||read('portal_theme');
    mode=['light','dark'].includes(preference)?preference:'auto';
    speed=Number(read('mobile_flight_rate'));
    if(!(speed>=.5&&speed<=2))speed=1;
    theme();
    displayRate();
  }
  function stopDemo(){
    clearTimeout(timer);
    samples.forEach(card=>card.getAnimations?.().forEach(a=>a.cancel()));
  }
  function demo(){
    stopDemo();
    if(!panel.open||reduced.matches||!panel.animate)return;
    const timing=window.mobileFlightTiming();
    samples.forEach((card,i)=>{
      const dx=(1-i)*(card.offsetWidth+8);
      card.animate(Array.from({length:49},(_,n)=>{
        const t=n/48,rest=(1-t)**3*(1+3*t-7.3*t*t);
        return {opacity:Math.min(1,t/.29),transform:`translate3d(${dx*rest}px,${20*rest}px,0) scale(${1-.75*rest}) rotate(${(i-1)*rest*9}deg)`};
      }),{duration:timing.duration,delay:timing.lead+i*timing.stagger,fill:'backwards'});
    });
  }
  window.mobileFlightTiming=()=>({duration:660/speed,stagger:175/speed,lead:30/speed,rate:speed});
  function motionPreference(){
    $('desk-notice').textContent=reduced.matches?'系统已开启减少动态效果，卡片将直接显示。':'';
    $('desk-replay').disabled=reduced.matches;
    if(reduced.matches)stopDemo();
  }
  trigger.onclick=()=>{panel.showModal();panel.scrollTop=0;motionPreference();demo()};
  panel.querySelector('.dismiss').onclick=$('desk-done').onclick=()=>panel.close();
  panel.addEventListener('close',stopDemo);
  panel.addEventListener('click',e=>{
    if(e.target!==panel)return;
    const b=panel.getBoundingClientRect();
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)panel.close();
  });
  for(const btn of panel.querySelectorAll('[data-mode]'))btn.onclick=()=>{
    mode=btn.dataset.mode;save('mobile_theme_choice',mode);theme();
  };
  rate.oninput=()=>{
    speed=Number(rate.value);displayRate();save('mobile_flight_rate',String(speed));
    clearTimeout(timer);timer=setTimeout(demo,115);
  };
  $('desk-normal').onclick=()=>{rate.value='1';rate.oninput()};
  $('desk-replay').onclick=demo;
  system.addEventListener('change',theme);
  reduced.addEventListener('change',motionPreference);
  window.addEventListener('pageshow',e=>{if(e.persisted){syncLayout();sync()}});
  window.addEventListener('storage',e=>{
    if(e.key===layoutKey||e.key===null)syncLayout();
    if(['mobile_theme_choice','mobile_flight_rate'].includes(e.key))sync();
  });
  syncLayout();
  sync();
})();
