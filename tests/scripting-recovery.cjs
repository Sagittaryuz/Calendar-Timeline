// Local-only package recovery: removal of the retired Bridge never migrates native data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Scripting');
const legacy=path.resolve(__dirname,'../scripting/scripts/Calendar Timeline Bridge');
assert(!fs.readdirSync(dir).some(name=>/^(?:bridge-|reminder-inventory)/.test(name)));
assert.deepEqual(fs.readdirSync(legacy).sort(),['index.tsx','intent.tsx','script.json']);

const descriptor=JSON.parse(fs.readFileSync(path.join(dir,'script.json')));assert(fs.readFileSync(path.join(dir,'diagnostics.ts'),'utf8').includes("VERSION='"+descriptor.version+"'"));
console.log('PASS recovery: no bridge or clipboard export modules in either installed project.');
