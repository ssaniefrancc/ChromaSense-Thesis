const fs = require('fs');
let css = fs.readFileSync('frontend/src/index.css', 'utf8');
css = css.replace(/rgba\(139,\s*92,\s*246,\s*([0-9.]+)\)/g, (match, alpha) => {
    return `color-mix(in srgb, var(--primary-color) ${Math.round(parseFloat(alpha)*100)}%, transparent)`;
});
fs.writeFileSync('frontend/src/index.css', css);
console.log('Fixed CSS');
