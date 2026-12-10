const demoUrl = process.argv[2] ?? 'http://127.0.0.1:8765/demo/fernhouse.html';
const debuggerUrl = process.argv[3] ?? 'http://127.0.0.1:9339';
const parsed = new URL(demoUrl);
if (parsed.protocol !== 'http:' || parsed.hostname !== '127.0.0.1') {
  throw new Error('Run this test against a disposable local server on 127.0.0.1.');
}
const tab = await (await fetch(debuggerUrl + '/json/new?' + demoUrl,{method:'PUT'})).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
const pending = new Map();
let id = 0;
ws.onmessage = ({data}) => {
  const message = JSON.parse(data);
  pending.get(message.id)?.(message.result);
  pending.delete(message.id);
};
await new Promise(resolve=>ws.onopen=resolve);
const send = (method,params={}) => new Promise(resolve=>{
  pending.set(++id,resolve);
  ws.send(JSON.stringify({id,method,params}));
});
async function run(fn) {
  const result = await send('Runtime.evaluate',{expression:'('+fn+')()',returnByValue:true});
  if (result.exceptionDetails) throw new Error(result.result.description);
  return result.result.value;
}
try {
  await send('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:1,mobile:true});
  await run(()=>localStorage.setItem('habitat-home-v1',JSON.stringify({devices:{living:{on:false,value:47}},rules:[],activity:[]})));
  await send('Page.reload');
  for(let i=0;i<30;i++){
    await new Promise(resolve=>setTimeout(resolve,100));
    if(await run(()=>document.querySelector('[aria-label="Living room lamp brightness"]')?.value==='47')) break;
  }
  const result = await run(()=>{
    const assert = (condition,label)=>{if(!condition) throw Error(label)};
    const click = id=>document.querySelector('[data-control="'+id+'"]').click();
    assert(document.title === 'Fernhouse · Smart Home Dashboard','project title');
    assert(document.documentElement.scrollWidth===360,'mobile page overflow');
    assert($('devices').children.length===14,'device count ' + $('devices').children.length + ' definitions ' + devices.length);
    assert(state.devices.living.value===47,'legacy settings');
    assert($('door-status').textContent==='Closed · Locked','default door');
    click('door');
    assert(!state.security.doorOpen,'locked door must stay closed');
    click('lock'); click('door');
    assert(state.security.doorOpen,'unlocked door opens');
    click('lock');
    assert(!state.security.locked,'open door cannot lock');
    click('door'); click('lock'); click('alarm');
    assert(state.security.armed,'arming');
    click('front');
    assert(!state.security.cameras.front && $('cameras').textContent.includes('Offline'),'camera offline');
    click('motion');
    assert(state.security.alarm && state.devices.porch.on,'motion automation');
    click('alarm');
    assert(!state.security.alarm && !state.security.armed,'clear alarm');
    document.querySelector('[aria-label="Garden irrigation"]').click();
    assert(state.devices.sprinkler.on,'irrigation on');
    click('leak');
    assert(!state.devices.sprinkler.on,'leak automation');
    click('smoke'); assert(state.security.alarm,'smoke alarm');
    click('alarm');
    click('bell'); assert($('activity').textContent.includes('Front doorbell rang'),'doorbell log');
    const form=$('schedule');
    form.elements.device.value='garage';
    form.elements.device.dispatchEvent(new Event('change'));
    assert(form.elements.action.options[0].textContent==='Open','garage schedule label');
    const now = new Date();
    form.elements.time.value=[now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
    form.requestSubmit();
    assert(state.devices.garage.on,'garage scheduled to open');
    [...$('scenes').children].find(el=>el.querySelector('strong').textContent==='Away').click();
    assert(state.security.armed && state.security.locked && !state.devices.garage.on,'away secures home');
    assert(JSON.parse(localStorage.getItem(key)).security.cameras.front===false,'camera setting persisted');
    document.querySelector('[data-room="Bedroom"]').click();
    assert($('devices').children.length===3,'floor plan filters devices');
    assert(document.activeElement.id==='devices-title','floor plan focuses devices heading');
    assert(document.querySelector('[data-room="Bedroom"]').getAttribute('aria-pressed')==='true','floor plan selection');
    click('drive-view');
    assert($('camera-dialog').open && $('camera-title').textContent==='Driveway','enlarged camera');
    $('close-camera').click();
    assert(!$('camera-dialog').open,'close enlarged camera');
    assert($('toast').classList.contains('show'),'action toast');
    assert($('clock').textContent.length>0,'clock');
    [...$('filters').children].find(item=>item.textContent==='All rooms').click();
    const search=$('device-search');
    search.value='garage';
    search.dispatchEvent(new Event('input'));
    assert($('devices').children.length===1 && $('devices').textContent.includes('Garage door'),'search');
    search.value='xyz';
    search.dispatchEvent(new Event('input'));
    assert(!$('device-empty').hidden,'empty search');
    search.value='';
    search.dispatchEvent(new Event('input'));
    const living=()=>document.querySelector('[aria-label="Living room lamp"]');
    living().click();
    const slider=document.querySelector('[aria-label="Living room lamp brightness"]');
    slider.value='37'; slider.dispatchEvent(new Event('input'));
    $('new-routine').click();
    assert(routineDialog.open,'save dialog');
    routineName.value='Reading';
    $('routine-form').requestSubmit();
    assert(!routineDialog.open && $('saved-routines').textContent.includes('Reading'),'save routine');
    living().click();
    slider.value='76'; slider.dispatchEvent(new Event('input'));
    document.querySelector('.run-saved').click();
    assert(state.devices.living.on && state.devices.living.value===37,'restore snapshot');
    assert(JSON.parse(localStorage.getItem(key)).customRoutines[0].name==='Reading','persistent routine');
    $('new-routine').click();
    routineName.value='reading';
    $('routine-form').requestSubmit();
    assert(routineDialog.open && !routineName.validity.valid,'duplicate name');
    $('cancel-routine').click();
    document.querySelector('.remove-saved').click();
    assert(!$('saved-routines').children.length,'remove routine');
    return 'Custom routines, search, floor plan, camera dialog, toast, clock, 14 devices, mobile layout, migration, security, sensors, scenes and schedules passed';
  });
  console.log(result);
} finally {
  ws.close();
  await fetch(debuggerUrl + '/json/close/' + tab.id);
}
