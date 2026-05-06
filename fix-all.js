const fs = require('fs');
const path = require('path');

function processDir(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.css') || fullPath.endsWith('.jsx')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let original = content;

            // Replace rgba(139, 92, 246, alpha) -> primary color
            content = content.replace(/rgba\(\s*139\s*,\s*92\s*,\s*246\s*,\s*([0-9.]+)\s*\)/g, (match, alpha) => {
                return `color-mix(in srgb, var(--primary-color) ${Math.round(parseFloat(alpha)*100)}%, transparent)`;
            });

            // Replace rgba(167, 139, 250, alpha) -> secondary color
            content = content.replace(/rgba\(\s*167\s*,\s*139\s*,\s*250\s*,\s*([0-9.]+)\s*\)/g, (match, alpha) => {
                return `color-mix(in srgb, var(--secondary-color) ${Math.round(parseFloat(alpha)*100)}%, transparent)`;
            });

            // Replace #8b5cf6 -> var(--primary-color)
            // But skip if it's the root definition in index.css
            content = content.replace(/#8b5cf6/gi, 'var(--primary-color)');

            // Replace #a78bfa -> var(--secondary-color)
            content = content.replace(/#a78bfa/gi, 'var(--secondary-color)');

            // Fix the root declarations back if we mangled them
            content = content.replace(/--primary-color:\s*var\(--primary-color\);/g, '--primary-color: #8b5cf6;');
            content = content.replace(/initial-value:\s*var\(--primary-color\);/g, 'initial-value: #8b5cf6;');
            content = content.replace(/--secondary-color:\s*var\(--secondary-color\);/g, '--secondary-color: #a78bfa;');
            content = content.replace(/initial-value:\s*var\(--secondary-color\);/g, 'initial-value: #a78bfa;');

            if (content !== original) {
                fs.writeFileSync(fullPath, content);
                console.log('Fixed', fullPath);
            }
        }
    }
}

processDir('frontend/src');
