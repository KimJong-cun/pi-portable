import {createRequire} from 'node:module'
import {mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const [input,out,...sizes]=process.argv.slice(2)
if(!input||!out)throw Error('用法：node audit.mjs 本地HTML或localhost地址 输出目录 [360x800 1440x900]')
const url=/^https?:/i.test(input)?new URL(input):pathToFileURL(resolve(input))
const local=u=>['localhost','127.0.0.1','[::1]'].includes(u.hostname)
if(url.protocol!=='file:'&&!local(url))throw Error('仅支持本机预览')
const viewports=(sizes.length?sizes:['360x800','1440x900']).map(size=>{
  if(!/^\d{3,4}x\d{3,4}$/.test(size))throw Error('尺寸示例 360x800')
  const [width,height]=size.split('x').map(Number)
  if(Math.max(width,height)>4096)throw Error('单边上限 4096')
  return {width,height}
})
const require=createRequire(resolve('package.json'))
const {chromium}=require('playwright')
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.DI_BROWSER||(process.platform==='win32'?'msedge':undefined),timeout:12000})
const results=[]
try{
  for(const viewport of viewports){
    const page=await browser.newPage({viewport,serviceWorkers:'block'})
    const issues=[]
    let blocked=0
    await page.route('**/*',route=>{
      const u=new URL(route.request().url())
      if(local(u)||['file:','data:','blob:'].includes(u.protocol))return route.continue()
      blocked++;return route.abort()
    })
    page.on('pageerror',()=>issues.push({type:'page-error'}))
    const response=await page.goto(url.href,{waitUntil:'load',timeout:15000})
    if(response&&!response.ok())throw Error('预览 HTTP '+response.status())
    if(process.env.DI_READY)await page.locator(process.env.DI_READY).first().waitFor({timeout:6000})
    await page.evaluate(()=>document.fonts.ready)
    const image=join(out,`${viewport.width}x${viewport.height}.png`)
    await page.screenshot({path:image,animations:'disabled',timeout:8000})
    issues.push(...await page.evaluate(()=>{
      const findings=[]
      const root=document.documentElement
      if(root.scrollWidth>root.clientWidth+1)findings.push({type:'overflow',pixels:root.scrollWidth-root.clientWidth})
      if(!document.body.innerText.trim()&&!document.querySelector('canvas,svg,img,video,iframe'))findings.push({type:'empty-check'})
      const controls=document.querySelectorAll('button,a[href],select,textarea,input:not([type=hidden]),[role=button]')
      controls.forEach((el,index)=>{
        const r=el.getBoundingClientRect()
        if(!r.width||!r.height||getComputedStyle(el).visibility!=='visible')return
        const key={tag:el.tagName,index}
        if(Math.min(r.width,r.height)<24)findings.push({...key,type:'small-target',width:Math.round(r.width),height:Math.round(r.height)})
        if(!el.innerText?.trim()&&!el.labels?.length&&!el.getAttribute('aria-label')?.trim()&&!el.hasAttribute('aria-labelledby')&&!el.title&&!el.querySelector('img[alt]')&&!el.matches('input[type=submit],input[type=button][value]'))findings.push({...key,type:'name-check'})
        if(r.bottom<=0||r.top>=innerHeight||r.left<0||r.right>innerWidth||el.matches(':disabled')||getComputedStyle(el).pointerEvents==='none')return
        const hit=document.elementFromPoint(r.left+r.width/2,(Math.max(0,r.top)+Math.min(r.bottom,innerHeight))/2)
        if(hit&&!el.contains(hit))findings.push({...key,type:'covered-center'})
      })
      return findings
    }))
    results.push({viewport,image,blocked,issues})
    await page.close()
  }
}finally{await browser.close()}
console.log(JSON.stringify(results,null,2))
if(results.some(r=>r.issues.length||r.blocked))process.exitCode=1
