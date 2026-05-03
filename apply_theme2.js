const fs = require('fs');
const filepath = 'c:/Users/HP G6/Desktop/vitala/src/screens/PsychologyAssessmentScreen.tsx';
let content = fs.readFileSync(filepath, 'utf8');

content = content.replace(/#0B1120/g, '#F7F5F2');
content = content.replace(/#162032/g, '#FFFFFF');
content = content.replace(/#0F172A/g, '#EDE9E3');
content = content.replace(/#F1F5F9/g, '#1a1a1a');
content = content.replace(/#E2E8F0/g, '#EDE9E3');
content = content.replace(/#e8eaf0/g, '#1a1a1a');
content = content.replace(/#C4B5FD/g, '#8B5CF6'); // Keep primary branding clear
// Note: Some of '#64748B' were already replaced in earlier script, but double checking
content = content.replace(/#94A3B8/g, '#666666'); // Lighter gray text
content = content.replace(/#CBD5E1/g, '#555555'); 
content = content.replace(/color:"#0b0d12"/g, 'color:"#FFFFFF"'); 

// Ensure Question Label is dark
content = content.replace(/color: "#1a1a1a"/g, 'color:"#1a1a1a"'); // normalize if exists
content = content.replace(/color:'#F1F5F9'/g, "color:'#1a1a1a'");

fs.writeFileSync(filepath, content);
console.log('Styles updated part 2');
