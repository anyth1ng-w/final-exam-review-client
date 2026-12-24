const fs=require("fs"),path=require("path");
const site=path.join(__dirname,'site'),out=path.resolve(__dirname,'../../outputs/Mobile-Preview.html')
function build(){
 const pages={}
 for(const dir of ['',...fs.readdirSync(site).filter(name=>fs.existsSync(path.join(site,name,'index.html')))]){
  const read=f=>fs.readFileSync(path.join(site,dir,f),'utf8')
  const html=read('index.html')
    .replace(/<link rel="icon"[^>]*>/g,'')
    .replace(/<link rel="stylesheet" href="([^"]+)"([^>]*)>/g,(_,f,attrs)=>'<style'+attrs+'>'+read(f)+'</style>')
    .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+read(f).replaceAll('new URLSearchParams(location.search)','new URLSearchParams(__VIEW_QUERY__)').replace(/<\/script/gi,'<\\/script')+'</script>')
    .replace('</head>','<style>html{scrollbar-width:none}html::-webkit-scrollbar{display:none}</style></head>')
  pages[dir?'/'+dir+'/':'/']=html
 }
 const pdf=fs.readFileSync(path.join(site,'military/military-reference.pdf')).toString('base64')
 return fs.readFileSync(path.join(__dirname,'shell.html'),'utf8').replace('__PAGES__',()=>JSON.stringify(pages).replaceAll('<','\\u003c')).replace('__PDF__',pdf)
}
module.exports=build
if(require.main===module)fs.writeFileSync(out,build())
