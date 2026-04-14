const fs = require('fs');
const files = fs.readdirSync('./client/src/Pages').filter(f => f.endsWith('.jsx'));
let updated = 0;
for(let file of files) {
  let path = './client/src/Pages/' + file;
  let text = fs.readFileSync(path, 'utf8');
  // Match relative container blocks, usually have pt-something near the beginning
  let newText = text.replace(/className=['"`](?:[^'"`]* )?(?:relative|container)(?: [^'"`]*)?(pt-20|pt-24|pt-28)(?: [^'"`]*)?['"`]/, (match, group) => {
    return match.replace(group, 'pt-[140px]');
  });
  if(text !== newText) {
    fs.writeFileSync(path, newText);
    updated++;
    console.log('Updated ' + file);
  }
}
console.log('Total files updated: ' + updated);
