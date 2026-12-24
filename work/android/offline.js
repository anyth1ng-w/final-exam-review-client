(() => {
  // Use Android's document picker for exports from the existing download buttons.
  const original = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    if (this.download && this.href.startsWith('blob:')) {
      const name=this.download;
      fetch(this.href).then(r=>r.text()).then(t=>Desk.save(name,t)).catch(()=>alert('导出失败，请重试'));
      return;
    }
    return original.call(this);
  };
  window.print=()=>Desk.printPage('');
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(!link)return;
    if(link.pathname.endsWith('/military-reference.pdf')){
      event.preventDefault(); location.href=link.href;
    } else if(/^https?:/.test(link.protocol)&&link.origin!==location.origin){
      event.preventDefault();alert('这是外部资料链接，离线版仅提供内置内容。');
    }
  },true);
})();
