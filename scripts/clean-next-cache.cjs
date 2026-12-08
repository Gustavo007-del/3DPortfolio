const fs = require('node:fs');
const path = require('node:path');

// Run after stopping the development server. Never remove source or dependencies.
const root = path.resolve(__dirname, '..');
const cache = path.resolve(root, '.next');
if (path.dirname(cache) !== root || path.basename(cache) !== '.next') {
  throw new Error('Refusing to remove a directory outside the Next cache.');
}
fs.rmSync(cache, { recursive: true, force: true });
console.log('Removed generated Next.js cache. Starting a fresh development session.');
