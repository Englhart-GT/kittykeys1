// Runs main.js against stubbed electron + uiohook to verify the data flow (not a GUI test).
const Module = require('module'); const path = require('path'); const fs = require('fs'); const os = require('os');
const sent = []; const handlers = {}; const hook = {}; let tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kk-'));
class Win { constructor(o){ if(o.transparent){ global.__ovl=this; global.__w0=o.width; } this.o=o; this.b={x:o.x||0,y:o.y||0,width:o.width,height:o.height}; this.vis=false; this.webContents={send:(c,d)=>sent.push([c,d]),setWindowOpenHandler(){},on(){},session:{setPermissionRequestHandler(){}}}; }
  setAlwaysOnTop(){} setVisibleOnAllWorkspaces(){} setIgnoreMouseEvents(v){ this.ignore=v; } setPosition(x,y){ this.b.x=x; this.b.y=y; } loadFile(){} once(e,f){ if(e==='ready-to-show') setTimeout(f,0);} on(){} showInactive(){this.vis=true} show(){} hide(){this.vis=false} isVisible(){return this.vis} isDestroyed(){return false}
  getBounds(){return this.b} setBounds(b){this.b=b} setFocusable(){} setMenu(){} focus(){} }
const electron = { app:{ requestSingleInstanceLock:()=>true, on(){}, whenReady:()=>({then:(f)=>{ f(); return { catch(){} }; }}), getLocale:()=>'ru-RU', getVersion:()=>'1.0.1', disableHardwareAcceleration(){}, getPath:()=>tmp, setLoginItemSettings(){}, quit(){}, dock:{hide(){}} },
  BrowserWindow: Win, Tray: class { constructor(){} setToolTip(){} on(){} setContextMenu(m){ this.menu=m; } }, Menu:{ buildFromTemplate:(t)=>({items:t,popup(o){ global.__popup=t; }}) }, nativeImage:{ createFromPath:()=>({}) },
  screen:{ getPrimaryDisplay:()=>({workArea:{x:0,y:0,width:1920,height:1080}}), getCursorScreenPoint:()=>global.__cur||({x:1700,y:900}) },
  ipcMain:{ handle:(c,f)=>handlers[c]=f, on:(c,f)=>handlers[c]=f }, dialog:{ showErrorBox:(...a)=>{ console.log('DIALOG',a); } } };
const uio = { on:(e,f)=>hook[e]=f, start(){}, stop(){} };
const orig = Module._load;
Module._load = function(r,...a){ if(r==='electron') return electron; if(r==='uiohook-napi') return { uIOhook: uio }; return orig.call(this,r,...a); };
require('../main.js');
const kinds = () => sent.filter(s=>s[0]==='input').map(s=>s[1]);
const assert = require('assert');
setTimeout(()=>{
  hook.keydown({keycode:30,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false});
  assert.deepStrictEqual(kinds().pop(), {k:'kd',code:30,ctrl:false,alt:false,meta:false}); console.log('normal key forwarded: ok');
  hook.keydown({keycode:25,ctrlKey:true,altKey:true,metaKey:false,shiftKey:false}); // Ctrl+Alt+P -> privacy on
  handlers['settings:get'](); 
  sent.length=0;
  hook.keydown({keycode:30,ctrlKey:false,altKey:false,metaKey:false,shiftKey:false});
  const k = kinds(); assert.deepStrictEqual(k, [{k:'tap'}]); console.log('private mode drops key identity:', JSON.stringify(k));
  hook.keyup({keycode:30}); assert.strictEqual(kinds().length,1); console.log('keyup suppressed in private mode: ok');
  handlers['settings:set'](null,{privacy:false,coat:'x'.repeat(100),size:'mini',desk:{caseColor:'javascript:1',keyColor:'#abcdef'},sleepAfter:99999,customCoats:[{id:'bad id',base:'red',pattern:'evil',name:{en:'a'.repeat(99)}}]});
  const st = handlers['settings:get'](); assert.strictEqual(st.scale,0.38); assert.strictEqual(st.desk.caseColor,'#2b2b2d'); assert.strictEqual(st.desk.keyColor,'#abcdef');
  assert.strictEqual(st.sleepAfter,600); assert.strictEqual(st.customCoats[0].pattern,'solid'); assert.strictEqual(st.customCoats[0].base,'#222222'); assert.strictEqual(st.customCoats[0].name.en.length,24); assert.ok(/^c_/.test(st.customCoats[0].id));
  console.log('settings sanitised: ok');

  // ---- new interaction checks ----
  const win = require('electron').BrowserWindow; 
  handlers['win:hover'](null,true); 
  handlers['win:menu']();
  const labels=(global.__popup||[]).map(i=>i.label).filter(Boolean); assert.ok(labels.length>8); console.log('quick menu items:',labels.slice(0,6).join(' | '),'...');
  const coatMenu=global.__popup.find(i=>i.label==='Окрас'||i.label==='Coat'); assert.strictEqual(coatMenu.submenu.filter(i=>i.type==='radio').length>=15,true); console.log('coat submenu entries:',coatMenu.submenu.length);
  const b0=Object.assign({},global.__ovl.getBounds());
  global.__cur={x:b0.x+100,y:b0.y+100}; handlers['win:dragStart']();
  global.__cur={x:b0.x+400,y:b0.y+250};
  setTimeout(()=>{
    const b1=global.__ovl.getBounds(); assert.strictEqual(b1.x,b0.x+300); assert.strictEqual(b1.y,b0.y+150); console.log('drag moves window by cursor delta: ok');
    hook.mouseup({}); const st=handlers['settings:get'](); assert.deepStrictEqual(st.pos,{x:b1.x,y:b1.y}); console.log('drop saves position: ok');
    const sc0=st.scale; hook.wheel({ctrlKey:true,rotation:-1}); assert.ok(handlers['settings:get']().scale>sc0); console.log('Ctrl+wheel over cat resizes:',sc0,'->',handlers['settings:get']().scale);
    sent.length=0; hook.wheel({ctrlKey:false,rotation:1}); assert.strictEqual(kinds()[0].k,'wh'); console.log('plain wheel -> scroll animation: ok');
    handlers['settings:set'](null,{scale:99}); assert.strictEqual(handlers['settings:get']().scale,1.6); handlers['settings:set'](null,{scale:0.01}); assert.strictEqual(handlers['settings:get']().scale,0.25); console.log('scale clamped 0.25..1.6: ok');
    global.__cur={x:b1.x+5,y:b1.y+5};
    handlers['win:resizeStart'](); global.__cur={x:b1.x+205,y:b1.y+205};
    setTimeout(()=>{ const bb=global.__ovl.getBounds(); console.log('resize drag ->',bb.width+'x'+bb.height); assert.strictEqual(bb.width,300); hook.mouseup({}); console.log('resize saved scale',handlers['settings:get']().scale); done(); },60);
  },60);
  function done(){
  setTimeout(()=>{ const f = path.join(tmp,'settings.json'); const txt = fs.readFileSync(f,'utf8'); assert.ok(!/keycode|"code"/.test(txt)); console.log('settings.json written, contains no key data. size =', txt.length,'bytes'); process.exit(0); }, 600); }
}, 50);
