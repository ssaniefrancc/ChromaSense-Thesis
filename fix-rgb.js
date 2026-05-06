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

            // Replace rgb(139, 92, 246) -> primary color
            content = content.replace(/rgb\(\s*139\s*,\s*92\s*,\s*246\s*\)/g, 'var(--primary-color)');

            // Replace rgb(167, 139, 250) -> secondary color
            content = content.replace(/rgb\(\s*167\s*,\s*139\s*,\s*250\s*\)/g, 'var(--secondary-color)');

            if (content !== original) {
                fs.writeFileSync(fullPath, content);
                console.log('Fixed RGB', fullPath);
            }
        }
    }
}

processDir('frontend/src');
