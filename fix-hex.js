const fs = require('fs');
let css = fs.readFileSync('frontend/src/index.css', 'utf8');
// replace #8b5cf6 outside of root definition
css = css.replace(/#8b5cf6/gi, 'var(--primary-color)');
// wait, the root definition has --primary-color: #8b5cf6;
// we should put it back for the root if we replaced it.
css = css.replace(/--primary-color: var\(--primary-color\);/g, '--primary-color: #8b5cf6;');
css = css.replace(/initial-value: var\(--primary-color\);/g, 'initial-value: #8b5cf6;');
fs.writeFileSync('frontend/src/index.css', css);
console.log('Fixed Hex CSS');
