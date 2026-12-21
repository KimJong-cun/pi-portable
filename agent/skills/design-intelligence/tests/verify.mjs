import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const run=(script,...args)=>execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/'+script+'.mjs',import.meta.url)),...args],{encoding:'utf8',stdio:'pipe'})
for(const [query,term] of [['侧边栏工作空间删除','就近操作'],['触屏表单','触屏'],['dashboard table','表格'],['暗色主题','主题'],['落地页','首屏']])assert(run('search',query).includes(term))
assert.match(run('search','xyzabc'),/未匹配/)
assert.throws(()=>run('audit','https://example.com','x'))
const dir=mkdtempSync(join(tmpdir(),'design-intelligence-'))
try{
 const file=join(dir,'sample.html')
 writeFileSync(file,'<meta charset=utf-8><style>button{height:8px;width:8px;padding:0}div{width:900px}</style><button></button><div>测试</div>')
 let report
 try{run('audit',file,dir,'360x640')}catch(e){assert.equal(e.status,1,e.stderr);report=JSON.parse(e.stdout)}
 for(const key of ['overflow','small-target','name-check'])assert(report[0].issues.some(i=>i.type===key))
 assert(existsSync(join(dir,'360x640.png')))
 writeFileSync(file,'<meta charset=utf-8><button style="height:44px;width:96px">确认</button>')
 const clean=JSON.parse(run('audit',file,dir,'360x640','1280x800'))
 assert.deepEqual(clean.map(r=>r.issues),[[],[]]); console.log('PASS bilingual retrieval, scope, failure detection, clean fixtures and screenshots')
}finally{rmSync(dir,{recursive:true,force:true})}
