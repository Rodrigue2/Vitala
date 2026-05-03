const fs = require('fs');
const filepath = 'c:/Users/HP G6/Desktop/vitala/src/screens/PsychologyAssessmentScreen.tsx';
let content = fs.readFileSync(filepath, 'utf8');

// Colors
content = content.replace(/#0c0e11/g, '#F7F5F2');
content = content.replace(/#0b0d12/g, '#F7F5F2');
content = content.replace(/#141724/g, '#FFFFFF'); // Card backgrounds
content = content.replace(/#1E293B/g, '#E2E8F0'); // borders
content = content.replace(/#334155/g, '#CBD5E1'); // secondary borders
content = content.replace(/#F8FAFC/g, '#1a1a1a'); // Primary text
content = content.replace(/#CBD5E1/g, '#64748B'); // Secondary text
content = content.replace(/rgba\(255,255,255,0\.02\)/g, 'rgba(0,0,0,0.02)');
content = content.replace(/rgba\(255,255,255,0\.06\)/g, 'rgba(0,0,0,0.06)');
content = content.replace(/rgba\(255,255,255,0\.08\)/g, 'rgba(0,0,0,0.08)');
content = content.replace(/shadowColor:\s*["']#000["'],\s*shadowOffset:\s*\{\s*width:\s*0,\s*height:\s*2\s*\},\s*shadowOpacity:\s*0\.06,\s*shadowRadius:\s*16,\s*elevation:\s*3,?/g, '');
content = content.replace(/borderWidth:\s*1,\s*borderColor:\s*["']rgba\(255,255,255,0\.08\)["']/g, 'borderWidth: 1, borderColor: "#EDE9E3"');
content = content.replace(/borderWidth:\s*1,\s*borderColor:\s*["']#2a2f4a["']/g, 'borderWidth: 1, borderColor: "#EDE9E3"');

// Fix start btn text color (was hardcoded to #1a1a1a possibly, no wait #fff)
content = content.replace(/color:"#fff"/g, 'color:"#1a1a1a"');
content = content.replace(/color: "#fff"/g, 'color: "#1a1a1a"');

fs.writeFileSync(filepath, content);
console.log('Styles updated');
