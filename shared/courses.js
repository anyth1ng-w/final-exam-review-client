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
      },
      {
        "dir": "c-exam",
        "title": "C 语言上机",
        "icon": "M3 4h18v13H3zM8 21h8M12 17v4M7 8l3 3-3 3M13 14h4",
        "key": "c",
        "label": "367 题全库",
        "desc": "367 题 · 浏览器真编译"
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
let layout = 'cards';
try { if (localStorage.getItem('studydesk_layout') === 'groups') layout = 'groups'; } catch {}
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  try {
    const saved = localStorage.getItem('studydesk_layout') === 'groups' ? 'groups' : 'cards';
    if (saved !== layout) location.reload();
  } catch {}
});
if (!course) {
  const symbols = [
    'M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H10l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 14l3-7 3 7m-5-2h4',
    'M6 6l-4 6 4 6m12-12 4 6-4 6M14.5 9a3 3 0 0 0-5.5 1.7v2.6a3 3 0 0 0 5.5 1.7',
    'M12 2C10 5 6.5 8.7 6.5 12a5.5 5.5 0 0 0 11 0C17.5 8.7 14 5 12 2ZM9.5 12q.2 2.1 2.3 2.5M4.5 16.5C-6 23 30 23 19.5 16.5',
    'M2 12h3l4 8 5-16h8M15 12l6 7m0-7-6 7'
  ];
  const grid = document.querySelector('main.cards');
  grid.innerHTML = groups.map((group,i) => `
    <button type="button" class="group-tile" aria-haspopup="dialog" aria-controls="choices-${i}">
      <span class="tile-icon">${icon(symbols[i])}</span>
      <strong>${group.title}</strong>
    </button>
    <dialog class="course-group" id="choices-${i}" aria-labelledby="group-${i}">
      <div class="dialog-header">
        <h2 id="group-${i}">${group.title}</h2>
        <button type="button" class="dismiss" aria-label="关闭">${icon('M6 6l12 12M18 6 6 18')}</button>
      </div>
      ${group.items.map(item=>`
        <a class="subject-card" href="./${url(item)}">
          <span class="card-icon">${icon(item.icon)}</span>
          <span class="item-copy">
            <strong>${item.title}</strong>
            <span class="card-desc">${item.desc}</span>
            ${item.key ? '<span class="stat-note" id="'+item.key+'-stat"></span>' : ''}
          </span>
          ${item.key ? '<span class="status-pill" id="'+item.key+'-pill">'+item.label+'</span>' : ''}
          <span class="item-arrow">${icon('M9 5l7 7-7 7')}</span>
        </a>`).join('')}

    </dialog>`).join('');
  grid.querySelectorAll('.group-tile').forEach(tile=>{
    const panel = tile.nextElementSibling;
    tile.addEventListener('click',()=>panel.showModal());
    panel.querySelector('.dismiss').addEventListener('click',()=>panel.close());
    panel.addEventListener('click',event=>{
      if(event.target!==panel)return;
      const rect=panel.getBoundingClientRect();
      if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom)panel.close();
    });
  });
  const toggle = document.getElementById('layoutToggle');
  const template = document.getElementById('cardsLayout').content;
  const parts = ['.brand','.hero','main'].map(selector => ({
    cards: template.querySelector(selector), groups: document.querySelector(selector)
  }));
  const footer = template.querySelector('footer');
  function render(next) {
    const cards = next === 'cards';
    document.getElementById('cardsCss').media = cards ? 'all' : 'not all';
    document.getElementById('groupsCss').media = cards ? 'not all' : 'all';
    for (const pair of parts) {
      if (!pair[next].isConnected) pair[cards ? 'groups' : 'cards'].replaceWith(pair[next]);
    }
    if (cards) document.querySelector('.wrap').append(footer);
    else footer.remove();
    document.title = cards ? '期末八科备考总站' : '我的科目 · 期末备考台';
    toggle.title = cards ? '切换为四宫格' : '切换为八科卡片';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.innerHTML = icon(cards ? 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' : 'M2 5h4v5H2zM10 5h4v5h-4zM18 5h4v5h-4zM2 14h4v5H2zM10 14h4v5h-4zM18 14h4v5h-4z');
    layout = next;
    window.dispatchEvent(new Event('layoutchange'));
  }
  render(layout);
  toggle.onclick = () => {
    const next = layout === 'cards' ? 'groups' : 'cards';
    const update = () => {
      render(next);
      try { localStorage.setItem('studydesk_layout',next); } catch {}
    };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(update);
    } else update();
  };
  return;
}
const nav = document.querySelector('.course-nav');
if (layout === 'cards') {
  const symbols = ['🎙️','📝','📋','💻','🧠','📚','🛡️','📐'];
  const items = groups.flatMap(g => g.items).filter(item => item.key);
  nav.classList.add('direct-links');
  nav.innerHTML = '<a href="../index.html">← 总站</a><a href="../plan/index.html">📅 学习计划</a>' +
    items.map((item,i) => '<a href="../'+url(item)+'"'+(item.dir===course?' aria-current="page"':'')+'>'+symbols[i]+' '+(item.dir==='math'?'高等数学':item.title)+'</a>').join('');
  return;
}
const view = new URLSearchParams(location.search).get('view');
nav.innerHTML = '<a class="course-home" href="../index.html">'+icon('M20 12H4m7-7-7 7 7 7')+'首页</a><a class="course-home" href="../plan/index.html">学习计划</a>' +
  groups.map((group,i) => `
    <button type="button" class="course-switch${group.items.some(item=>item.dir===course)?' current':''}" aria-controls="course-menu-${i}" aria-expanded="false">
      ${group.title}${icon('M6 9l6 6 6-6')}
    </button>
    <div id="course-menu-${i}" class="course-menu" hidden>
      ${group.items.map(item=>`<a href="../${url(item)}" ${course===item.dir&&(item.view||null)===view?'aria-current="page"':''}>${icon(item.icon)}${item.title}</a>`).join('')}
    </div>`).join('');

let active;
function closeMenu(){
  if(!active)return;
  active.nextElementSibling.hidden=true;
  active.setAttribute('aria-expanded','false');
  active=null;
}
function positionMenu(){
  if(!active)return;
  const menu=active.nextElementSibling,box=active.getBoundingClientRect();
  menu.style.left=Math.max(8,Math.min(box.left,innerWidth-menu.offsetWidth-8))+'px';
  menu.style.top=(box.bottom+6)+'px';
}
function toggle(button){
  const closing=active===button;
  closeMenu();
  if(closing)return;
  active=button;
  active.setAttribute('aria-expanded','true');
  active.nextElementSibling.hidden=false;
  positionMenu();
}
nav.querySelectorAll('.course-switch').forEach(button=>{
  button.addEventListener('click',()=>toggle(button));
  button.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){
      e.preventDefault();
      if(active!==button)toggle(button);
      button.nextElementSibling.querySelector('a').focus();
    }
  });
});
nav.addEventListener('keydown',e=>{
  if(active && e.key==='Escape'){
    e.stopPropagation();
    active.focus();
    closeMenu();
  }
});
document.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))closeMenu()});
document.addEventListener('focusin',e=>{if(active&&e.target!==active&&!active.nextElementSibling.contains(e.target))closeMenu()});
window.addEventListener('resize',positionMenu);
window.addEventListener('scroll',closeMenu,{passive:true});
window.addEventListener('pagehide',closeMenu);
nav.addEventListener('scroll',positionMenu,{passive:true});
})();
