from pathlib import Path
import zipfile,hashlib
root=Path('site')
assert not (root/'c-exam').exists() and (root/'index.html').exists()
with zipfile.ZipFile('unsigned.apk','w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as out:
 with zipfile.ZipFile('base.apk') as b:
  for f in b.infolist():out.writestr(f,b.read(f))
 out.write('dex/classes.dex','classes.dex')
 out.write('offline.js','assets/site/offline.js')
 for file in root.rglob('*'):
  if not file.is_file() or file.suffix in ('.py','.md') or file.name.startswith('.'):continue
  path=file.relative_to(root).as_posix()
  data=file.read_bytes()
  if file.suffix=='.html':
   data=data.replace(b'</head>',b'<script src="/offline.js"></script>\n</head>')
  elif path=='shared/exam-print.js':
   marker=b'const html = buildPrintHtml({ ...opts, withToolbar: false });'
   assert marker in data
   data=data.replace(marker,marker+b'\n    if(window.Desk){window.Desk.printPage(html);return true;}')
  out.writestr('assets/site/'+path,data,compress_type=zipfile.ZIP_STORED if file.suffix in ('.gz','.part0','.part1') else zipfile.ZIP_DEFLATED)
