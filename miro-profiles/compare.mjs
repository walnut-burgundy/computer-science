import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read = path => readFileSync(new URL(path,import.meta.url),'utf8');
const rows = text => text.trimEnd().split('\n').map(row => row.split('\t'));
const manifest = rows(read('sources.tsv')).slice(1);
assert.equal(manifest.length,6);
for (const [path,sha] of manifest) {
  const data = read(path);
  const actual = createHash('sha1').update('blob '+Buffer.byteLength(data)+'\0').update(data).digest('hex');
  assert.equal(actual,sha,path+' differs from the source blob');
}
const runtime = Object.fromEntries(rows(read('miro-a1-facts.tsv')).filter(([k])=>k && !k.startsWith('#')));
const a1 = Object.fromEntries(rows(read('miro-a1.md').split('## Dated memory observation')[1]).filter(([s])=>s.startsWith('| ')).map(([s])=>s.split('|').slice(1,3).map(v=>v.trim())));
const c67 = new Map();
for (const [section,key,value,evidence] of rows(read('miro-c67-hardware-2026-10-05.tsv')).slice(1)) {
  if (evidence !== 'physical') continue;
  const name = section+'.'+key;
  assert(!c67.has(name),name);
  c67.set(name,value);
}
function counter(text) {
  assert.match(text,/^[1-9]\d*$/);
  assert(Number.isSafeInteger(Number(text)));
  return Number(text);
}
function amount(field) {
  const match = /^(\d+) kB$/.exec(a1[field]);
  assert(match,field);
  return [counter(match[1]),counter(c67.get('memory.'+field+'_kB'))];
}
const mem = amount('MemTotal'), swap = amount('SwapTotal');
assert(a1['Android / ABI'].endsWith(runtime.abi_list));
assert.equal(a1.Kernel,runtime.kernel_release);
assert.equal(runtime.android_api,c67.get('android.sdk'));
const pages = [counter(runtime.page_size_bytes),counter(c67.get('kernel.runtime_page_size_bytes'))];
const out = [['metric','unit','A1','C67','C67_minus_A1','C67_over_A1','source_scope']];
function row(key,unit,values,scope) {
  const [a,b] = values;
  out.push([key,unit,a,b,Number((b-a).toFixed(4)),(b/a).toFixed(4),scope]);
}
row('MemTotal','kernel_kB',mem,'backup_A1_vs_Oct05_C67');
row('SwapTotal','kernel_kB',swap,'backup_A1_vs_Oct05_C67');
row('MemTotal_MiB','MiB',mem.map(x=>x/1024),'derived');
row('SwapTotal_MiB','MiB',swap.map(x=>x/1024),'derived');
row('SwapTotal_per_MemTotal','fraction',swap.map((n,i)=>n/mem[i]),'derived_capacity_ratio');
row('page_size','bytes',pages,'separate_runtime_sessions');
console.log(out.map(row=>row.map(v=>typeof v==='number'&&!Number.isInteger(v)?v.toFixed(4):v).join('\t')).join('\n'));
