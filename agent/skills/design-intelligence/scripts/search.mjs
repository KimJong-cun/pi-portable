import {readFileSync} from 'node:fs'
const normalize=s=>s.normalize('NFKC').toLowerCase()
const query=normalize(process.argv.slice(2).join(' '))
const words=new Set(query.match(/[a-z0-9]+/g)??[])
const input=readFileSync(new URL('../knowledge/patterns.md',import.meta.url),'utf8')
const hits=input.split(/^## /m).slice(1).map(entry=>{
  const [header,...lines]=entry.trim().split('\n')
  const [title,tags]=header.split(' | ')
  const match=normalize(tags).split(' ').filter(t=>/^[a-z]/.test(t)?words.has(t):query.includes(t))
  return {title,score:match.length,body:lines.join('\n')}
}).filter(item=>item.score).sort((a,b)=>b.score-a.score)
console.log(hits.slice(0,4).map(h=>`## ${h.title}\n${h.body}`).join('\n\n')||'未匹配：请改用组件、场景或问题关键词，或查看 knowledge/patterns.md。')
