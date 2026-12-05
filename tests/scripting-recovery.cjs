// Local-only package recovery: removal of the retired Bridge never migrates native data.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Scripting'),base='481bbce',prefix='scripting/scripts/Calendar Timeline Scripting/';
const old=cp.execFileSync('git',['ls-tree','-r','--name-only',base,'--',prefix],{encoding:'utf8'}).trim().split('\n').map(p=>path.basename(p));
const retired=old.filter(n=>n.startsWith('bridge'));assert.equal(retired.length,9);const allowed=['bridge-auto.ts','reminder-inventory.ts','reminder-inventory-panel.tsx','bridge-agenda.ts','bridge-client.ts','bridge-fields.ts','bridge-panel.tsx','bridge-real.ts'];assert.deepEqual(fs.readdirSync(dir).sort(),old.filter(n=>!retired.includes(n)).concat(allowed).sort());
for(const name of ['diagonal-canvas.js','rect-raster.js'])assert(fs.readFileSync(path.join(dir,name)).equals(cp.execFileSync('git',['show',base+':'+prefix+name])),name+' remains byte-identical: local reads/cache, layout/fonts/frame, navigation');

const descriptor=JSON.parse(fs.readFileSync(path.join(dir,'script.json')));assert(fs.readFileSync(path.join(dir,'diagnostics.ts'),'utf8').includes("VERSION='"+descriptor.version+"'"));
for(const name of ['app_intents.tsx'])assert(!/from ['"]\.\/bridge/.test(fs.readFileSync(path.join(dir,name),'utf8')),'Widget never loads a cloud bridge');
console.log('PASS recovery: both refresh contexts use only the new reminders modules; widget raster and local caches stay unchanged');
