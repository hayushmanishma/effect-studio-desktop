const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { validCommand } = require('./validation.cjs');
const PORT = 20000 + ([...app.getName()].reduce((h,c) => (h*31+c.charCodeAt(0))>>>0,0)%12000);
const HOST = `127.0.0.1:${PORT}`;
const ORIGIN = `http://${HOST}`;
const DIST = path.join(__dirname,'dist');
let win, worker, stopTimer;
function send(event) { if (win && !win.isDestroyed()) win.webContents.send('engine-event',event); }
function stopWorker() {
  const child = worker;
  if (!child) return;
  if (child.stdin.writable) child.stdin.write('{"action":"stop"}\n');
  clearTimeout(stopTimer);
  stopTimer = setTimeout(() => { if (child.exitCode === null) child.kill(); },2000);
}
function startWorker(config) {
  const python = path.join(__dirname,'python','python.exe');
  const script = path.join(__dirname,'native','worker.py');
  if (!fs.existsSync(python) || !fs.existsSync(script)) throw new Error('The desktop camera engine is missing. Extract the entire download before opening VanishCam.exe.');
  const child = spawn(python,['-u',script,'--config',JSON.stringify(config)],{cwd:path.dirname(script),windowsHide:true,stdio:['pipe','pipe','pipe']});
  worker = child;
  let pending = '', diagnostics = '', reportedError = false;
  child.stdout.setEncoding('utf8');
  child.stdout.on('data',chunk => {
    pending += chunk;
    if (pending.length > 2*1024*1024) { pending=''; send({type:'error',message:'Camera preview exceeded the safety limit.'}); stopWorker(); return; }
    let i;
    while ((i=pending.indexOf('\n'))>=0) {
      const line=pending.slice(0,i); pending=pending.slice(i+1);
      try { const event=JSON.parse(line); if (event.type === 'error') reportedError = true; if (['status','frame','error','stopped'].includes(event.type)) send(event); } catch { /* Native diagnostics are not commands. */ }
    }
  });
  child.stderr.on('data',chunk => { diagnostics=(diagnostics+chunk.toString()).slice(-4096); });
  child.stdin.on('error',() => {});
  child.on('error',() => { reportedError=true; send({type:'error',message:'Windows could not start the camera engine. Extract all files and install the Microsoft Visual C++ x64 Runtime.'}); });
  child.on('exit',(code,signal) => { if (worker === child) {
    if (!reportedError && (code !== 0 || signal)) {
      const detail=diagnostics.split(/\r?\n/).filter(line => /(?:ImportError|ModuleNotFoundError|OSError|RuntimeError|Error:)/.test(line)).pop();
      send({type:'error',message:`Camera engine stopped unexpectedly (${signal || code}). ${detail ? detail.slice(0,500) : 'Extract the entire ZIP, allow camera access in Windows settings, and install the Microsoft Visual C++ x64 Runtime.'}`});
    }
    worker=undefined; clearTimeout(stopTimer); send({type:'stopped'});
  } });
}
function trusted(event) { return win && event.sender === win.webContents && event.senderFrame?.url.startsWith(`${ORIGIN}/`); }
ipcMain.handle('engine-command',(event,command) => {
  if (!trusted(event) || !validCommand(command)) return {ok:false,message:'Invalid camera command.'};
  try {
    if (command.action === 'stop') { stopWorker(); return {ok:true}; }
    if (command.action === 'start' && !worker) { startWorker(command); return {ok:true}; }
    if (!worker?.stdin.writable || worker.stdin.writableLength > 65536) return {ok:false,message:'Camera is not ready. Stop and start it again.'};
    worker.stdin.write(JSON.stringify(command)+'\n'); return {ok:true};
  } catch (error) { return {ok:false,message:error.message}; }
});
ipcMain.on('window-action',(event,action) => { if (!trusted(event)) return; if (action==='minimize') win.minimize(); if (action==='maximize') win.isMaximized()?win.unmaximize():win.maximize(); if (action==='close') win.close(); });
ipcMain.on('open-external',(event,url) => { if (trusted(event) && url === 'https://obsproject.com/download') shell.openExternal(url); });
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.mp3':'audio/mpeg'};
const server=http.createServer((req,res) => {
  if (req.headers.host !== HOST || !['GET','HEAD'].includes(req.method) || (req.headers['sec-fetch-site'] && !['same-origin','none'].includes(req.headers['sec-fetch-site']))) return res.writeHead(403).end();
  try {
    const url=new URL(req.url,ORIGIN);
    const file=path.resolve(DIST, '.'+decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!file.startsWith(DIST+path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
    res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()] || 'application/octet-stream','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'"});
    if (req.method==='HEAD') res.end(); else fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(400).end(); }
});
function createWindow() {
  win=new BrowserWindow({width:1440,height:940,minWidth:900,minHeight:650,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true}});
  win.webContents.setWindowOpenHandler(() => ({action:'deny'}));
  win.webContents.on('will-navigate',(event,url) => { if (new URL(url).origin !== ORIGIN) event.preventDefault(); });
  win.loadURL(`${ORIGIN}/`);
  win.on('closed',stopWorker);
}
if (!app.requestSingleInstanceLock()) app.exit(0);
app.on('second-instance',() => { if (win?.isMinimized()) win.restore(); win?.focus(); });
app.on('window-all-closed',() => app.quit());
app.on('will-quit',() => { worker?.kill(); server.close(); });
app.whenReady().then(() => { server.once('error',error => { dialog.showErrorBox('VanishCam',`Could not open the local camera workspace (${error.code}). Close any other VanishCam copy and try again.`); app.quit(); }); server.listen(PORT,'127.0.0.1',createWindow); });
