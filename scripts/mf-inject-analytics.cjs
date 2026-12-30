/* Netlify build: add shared first-party consent assets to static HTML.
 * Does not modify source files in Git; changes are only in the build output.
 */
const fs = require('node:fs');
const path = require('node:path');
const root = process.cwd();
const marker = 'data-mf-analytics';
const snippet = '<link rel="stylesheet" href="/mf-assets/mf-analytics.css" '+marker+'><script src="/mf-assets/mf-analytics.js" defer '+marker+'></script>';
const skip = new Set(['node_modules','mf-assets','scripts']);
let count = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    if (entry.name.startsWith('.') || skip.has(entry.name)) continue;
    const filename = path.join(dir,entry.name);
    if (entry.isDirectory()) walk(filename);
    else if (entry.isFile() && /\.html$/i.test(entry.name)) {
      const html = fs.readFileSync(filename,'utf8');
      if (html.includes(marker)) continue;
      if (!/<\/head\s*>/i.test(html)) continue;
      fs.writeFileSync(filename,html.replace(/<\/head\s*>/i,match=>snippet+match),'utf8');
      count++;
    }
  }
}
for(const asset of ['mf-assets/mf-analytics.css','mf-assets/mf-analytics.js']) {
  if (!fs.existsSync(path.join(root,asset))) throw new Error('Missing asset: '+asset);
}
walk(root);
console.log('Mindset Fitness: added consent assets to '+count+' HTML files.');
