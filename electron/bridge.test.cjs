const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const {EventEmitter}=require('node:events');
test('Electron starts only bundled Python and forwards processed output and virtual commands',async () => {
  const handlers=new Map(),sent=[],written=[];
  let window,spawnArgs;
  const child=new EventEmitter();
  child.stdin=new EventEmitter();
  Object.assign(child.stdin,{writable:true,writableLength:0,write:v=>written.push(v)});
  child.stdout=new EventEmitter(); child.stdout.setEncoding=()=>{};
  child.stderr=new EventEmitter(); child.kill=()=>{};
  class Window extends EventEmitter {
    constructor() {super(); window=this; this.webContents=new EventEmitter(); this.webContents.send=(...v)=>sent.push(v); this.webContents.setWindowOpenHandler=()=>{};}
    loadURL(url) {this.url=url;}
    isDestroyed() {return false;}
  }
  const app=new EventEmitter();
  Object.assign(app,{getName:()=> 'VanishCam',requestSingleInstanceLock:()=>true,whenReady:()=>Promise.resolve(),quit:()=>{}});
  const server=new EventEmitter(); server.listen=(_p,_h,cb)=>cb(); server.close=()=>{};
  const mocks={
    electron:{app,BrowserWindow:Window,ipcMain:{handle:(k,v)=>handlers.set(k,v),on:()=>{}},shell:{},dialog:{}},
    'node:fs':{existsSync:()=>true},'node:http':{createServer:()=>server},'node:path':path,
    'node:child_process':{spawn:(...args)=>{spawnArgs=args;return child;}},
    './validation.cjs':require('./validation.cjs'),
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'main.cjs'),'utf8'),{require:n=>mocks[n],__dirname:'/bundled',URL,setTimeout,clearTimeout,console});
  await Promise.resolve();
  const handler=handlers.get('engine-command');
  const event={sender:window.webContents,senderFrame:{url:window.url}};
  const settings={camera:0,width:960,height:540,fps:30,mirror:true,sound:true,hold:1,sensitivity:.65,cooldown:1,intensity:1,quality:'balanced',gesture:'victory',returnGesture:'victory',virtualBackend:'obs'};
  assert.equal(handler(event,{action:'start',effect:'normal',settings}).ok,true);
  assert.equal(spawnArgs[0],'/bundled/python/python.exe');
  assert.equal(spawnArgs[1][1],'/bundled/native/worker.py');
  assert.equal(handler(event,{action:'virtual',enabled:true}).ok,true);
  assert.equal(written[0],'{"action":"virtual","enabled":true}\n');
  child.stdout.emit('data','{"type":"status","virtual":true,"virtualDevice":"OBS Virtual Camera"}\n{"type":"frame","jpeg":"processed"}\n');
  assert.equal(sent[0][1].virtualDevice,'OBS Virtual Camera');
  assert.equal(sent[1][1].jpeg,'processed');
  assert.equal(handler({sender:{}},{action:'stop'}).ok,false);
});
test('startup import failure forwards bounded diagnostics before stopped', async () => {
  const sent=[], handlers=new Map();let window;
  const child=new EventEmitter();
  child.stdin=new EventEmitter();Object.assign(child.stdin,{writable:true,writableLength:0,write:()=>{}});
  child.stdout=new EventEmitter();child.stdout.setEncoding=()=>{};
  child.stderr=new EventEmitter();child.kill=()=>{};
  class Window extends EventEmitter {
    constructor(){super();window=this;this.webContents=new EventEmitter();this.webContents.send=(_name,event)=>sent.push(event);this.webContents.setWindowOpenHandler=()=>{};}
    loadURL(url){this.url=url;} isDestroyed(){return false;}
  }
  const app=new EventEmitter();Object.assign(app,{getName:()=> 'VanishCam',requestSingleInstanceLock:()=>true,whenReady:()=>Promise.resolve(),quit:()=>{}});
  const server=new EventEmitter();server.listen=(_p,_h,cb)=>cb();server.close=()=>{};
  const mocks={electron:{app,BrowserWindow:Window,ipcMain:{handle:(k,v)=>handlers.set(k,v),on:()=>{}},shell:{},dialog:{}},'node:fs':{existsSync:()=>true},'node:http':{createServer:()=>server},'node:path':path,'node:child_process':{spawn:()=>child},'./validation.cjs':require('./validation.cjs')};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'main.cjs'),'utf8'),{require:n=>mocks[n],__dirname:'/bundled',URL,setTimeout,clearTimeout,console});
  await Promise.resolve();
  const settings={camera:0,width:960,height:540,fps:30,mirror:true,sound:true,hold:1,sensitivity:.65,cooldown:1,intensity:1,quality:'balanced',gesture:'victory',returnGesture:'victory',virtualBackend:'obs'};
  handlers.get('engine-command')({sender:window.webContents,senderFrame:{url:window.url}},{action:'start',effect:'normal',settings});
  child.stderr.emit('data','native noise\n'.repeat(1000)+"ImportError: cannot import name 'vision'\n");
  child.emit('exit',1,null);
  assert.equal(sent[0].type,'error');assert.match(sent[0].message,/ImportError: cannot import name 'vision'/);
  assert.ok(sent[0].message.length<700);assert.equal(sent[1].type,'stopped');
});
