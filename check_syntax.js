const fs = require('fs');
const content = fs.readFileSync('src/services/database.ts', 'utf8');
try {
  new Function(content);
  console.log('✅ Syntax is valid');
} catch (e) {
  console.error('❌ Syntax Error found:');
  console.error(e.message);
  if (e.stack) {
    const match = e.stack.match(/<anonymous>:(\d+):(\d+)/);
    if (match) {
      console.log(`Line: ${match[1]}, Col: ${match[2]}`);
    }
  }
}
