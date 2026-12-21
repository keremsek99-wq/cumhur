// A relocatable demo of the exported web app. StoreKit is unavailable in this build.
const fs = require('node:fs');
const path = require('node:path');
const output = 'dist-preview';
fs.mkdirSync(output, {recursive: true});
let html = fs.readFileSync('dist-web/index.html', 'utf8');
html = html.replace(/<html[^>]*>/i, '<html lang="tr">')
  .replace(/<title>.*?<\/title>/i, '<title>Cumhur · İktidarın Bedeli</title>')
  .replace('</head>', '<style>body{background:#0a1119}#root{width:min(100%,460px);margin:0 auto;background:#101923}</style></head>')
  .replace(/(src|href)="\/(?=[^/])/g, '$1="./');
fs.writeFileSync(path.join(output, 'Cumhur.html'), html);
fs.copyFileSync('dist-web/favicon.ico', path.join(output, 'favicon.ico'));
fs.cpSync('dist-web/assets', path.join(output, 'assets'), {recursive:true});
for (const entry of fs.readdirSync('dist-web/_expo', {recursive:true})) {
  if (!entry.endsWith('.js')) continue;
  const dest = path.join(output, '_expo', entry);
  fs.mkdirSync(path.dirname(dest), {recursive:true});
  // Expo normally assumes the web server's origin is the project root.
  const code = fs.readFileSync(path.join('dist-web/_expo',entry), 'utf8')
    .replace(/(["'])\/(assets|_expo)(?=["'/])/g, '$1./$2');
  fs.writeFileSync(dest, code);
}

require('./standalone.cjs')(output, html);
