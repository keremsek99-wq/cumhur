// Bundle the exported game's local assets into one file for phone/desktop playtests.
// A preview never initializes the native App Store payment flow.
const fs = require('node:fs');
const path = require('node:path');

function singleFile(folder, site) {
  const read = name => fs.readFileSync(path.join(folder,name));
  const data = name => {
    const type = {'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png',
      '.ico':'image/x-icon','.js':'application/javascript'}[path.extname(name)];
    if (!type) throw Error('Unsupported preview asset: ' + name);
    return 'data:'+type+';base64,'+read(name).toString('base64');
  };
  let entries = 0;
  const html = site
    .replace('href="./favicon.ico"', ()=>'href="'+data('favicon.ico')+'"')
    .replace(/<script src="(\.\/_expo\/[^"]+\.js)"[^>]*><\/script>/g, (_,file)=>{
      entries++;
      const code = read(file).toString('utf8')
        .replace(/"(\.\/(?:assets\/assets|_expo)\/[A-Za-z0-9_./@-]+\.(?:jpg|png|jpeg|js))"/g,
          (_,asset)=>JSON.stringify(data(asset)))
        .replace(/<\/script/gi, '<\\/script');
      return '<script>'+code+'</script>';
    });
  if (entries !== 1 || /uri:"\.\/assets\//.test(html)) throw Error('Check the Expo export format');
  fs.writeFileSync(path.join(folder,'Cumhur-Oyna.html'),html);
}

module.exports = singleFile;
