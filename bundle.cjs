const fs=require('fs');
let html=fs.readFileSync('dist/index.html','utf8');
const css=fs.readFileSync('dist/style.css','utf8').replace(/^@import[^;]+;\s*/, '');
const js=fs.readFileSync('dist/game.js','utf8');
html=html.replace('<link rel="stylesheet" href="style.css?v=missions1">',`<style>${css}</style>`).replace('<script src="game.js?v=missions1"></script>',`<script>${js}</script>`);
fs.mkdirSync('../../outputs',{recursive:true});
fs.writeFileSync('../../outputs/little-sweep.html',html);
