#!/usr/bin/env node
import * as fs from 'node:fs';
import {join, dirname} from 'node:path';
import {homedir,tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const [cmd,name] = process.argv.slice(2);
const repo = 'https://github.com/KimJong-cun/pi-dlc.git';
const read = p => JSON.parse(fs.readFileSync(p,'utf8'));
const hash = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const stat = p => fs.lstatSync(p,{throwIfNoEntry:false});
const check = (ok,msg) => { if (!ok) throw Error(msg); };
const valid = s => /^[\p{L}\d_-]+$/u.test(s);
function local(rel) {
  let path = process.cwd();
  for (const part of rel.split('/')) {
    check(part && !/^(\.|\.\.)$|[:\\]|[. ]$/.test(part),'无效路径 '+rel);
    path = join(path,part);
    check(!stat(path)?.isSymbolicLink(),'拒绝链接 '+path);
  }
  return path;
}
function collect(dir,prefix='.pi',out=new Map()) {
  for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
    const rel = prefix+'/'+entry.name, path = join(dir,entry.name);
    if (entry.isDirectory()) collect(path,rel,out);
    else {
      check(entry.isFile() && !/^\.pi\/dlc\//i.test(rel),'不支持 '+rel);
      out.set(rel,path);
    }
  }
  return out;
}
function apply(state,old,source,version) {
  const prev = new Map(Object.entries(old?.files ?? {}));
  const next = source ? collect(source) : new Map();
  const files = {}, changes = [];
  for (const rel of new Set([...prev.keys(),...next.keys()])) {
    check(/^\.pi\/(agents|skills|paper-writer|ei-paper-writer)\//.test(rel),'不支持 '+rel);
    const dest=local(rel), src=next.get(rel), exists=stat(dest);
    check(!exists || exists.isFile(),'文件类型冲突 '+rel);
    const current=exists && hash(dest), incoming=src && hash(src);
    if (exists && !prev.has(rel)) throw Error('已有非托管文件，未覆盖：'+rel);
    if (prev.has(rel) && current!==prev.get(rel)) {
      console.log('保留本地变更',rel);
      if (src) files[rel]=prev.get(rel);
      continue;
    }
    if (src) files[rel]=incoming;
    if (current!==incoming) changes.push({dest,src,exists,rel});
  }
  const base=join(homedir(),'.pi','dlc-backups');
  fs.mkdirSync(base,{recursive:true});
  const backup=fs.mkdtempSync(join(base,name+'-'));
  console.log('备份',backup);
  changes.push({dest:state,exists:old,rel:'.pi/dlc/'+name+'.json'});
  for (const c of changes) if (c.exists) {
    c.copy=join(backup,c.rel);
    fs.mkdirSync(dirname(c.copy),{recursive:true});
    fs.copyFileSync(c.dest,c.copy);
  }
  const done=[];
  try {
    for (const c of changes) {
      fs.mkdirSync(dirname(c.dest),{recursive:true});
      done.push(c);
      if (c.dest===state && source) fs.writeFileSync(state,JSON.stringify({name,version,files},null,2));
      else if (c.src) fs.copyFileSync(c.src,c.dest);
      else fs.unlinkSync(c.dest);
    }
  } catch (error) {
    for (const c of done.reverse()) {
      if (c.copy) fs.copyFileSync(c.copy,c.dest);
      else fs.rmSync(c.dest,{force:true});
    }
    throw error;
  }
  console.log(cmd,name,version??'');
}
function run(temp) {
  if (cmd==='installed') {
    const dir=local('.pi/dlc');
    for(const f of fs.existsSync(dir)?fs.readdirSync(dir):[]) if(f.endsWith('.json')) {
      const m=read(local('.pi/dlc/'+f)); console.log(m.name,m.version);
    }
    return;
  }
  if(cmd!=='list' && !(['install','update','remove'].includes(cmd) && name && valid(name))) {
    console.log('pi-dlc list | installed | install <名称> | update <名称> | remove <名称>'); return;
  }
  const state=cmd!=='list' && local('.pi/dlc/'+name+'.json');
  const old=state && fs.existsSync(state) && read(state);
  if(cmd!=='list') check(cmd==='install'?!old:old?.name===name,old?'已安装，请用 update':'当前目录未安装');
  if(cmd==='remove') return apply(state,old);
  const git=(...args)=>execFileSync('git',['-c','core.autocrlf=false',...args],{cwd:temp,stdio:'inherit'});
  git('clone','-q','--filter=blob:none','--depth=1','--sparse','-b','main',repo,'.');
  const index=read(join(temp,'index.json'));
  if(cmd==='list') return index.forEach(m=>console.log(m.name,m.version,m.description));
  const pkg=index.find(m=>m.name===name);
  check(pkg,'未知 DLC：'+name);
  git('sparse-checkout','set','--',name);
  const root=join(temp,name), manifest=read(join(root,'manifest.json'));
  check(manifest.name===name && manifest.version===pkg.version,'清单与索引不一致');
  apply(state,old,join(root,'.pi'),pkg.version);
}
const temp=fs.mkdtempSync(join(tmpdir(),'pi-dlc-'));
try {run(temp);} catch(e) {console.error(e.message);process.exitCode=1;}
finally {fs.rmSync(temp,{recursive:true,force:true,maxRetries:3});}
