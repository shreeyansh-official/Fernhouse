const devices = [
  {id:'living',name:'Living room lamp',room:'Living room',icon:'☼',value:65,unit:'%',setting:'Brightness',min:1,max:100},
  {id:'climate',name:'Thermostat',room:'Living room',icon:'♨',value:22,unit:' °C',setting:'Target',min:16,max:30},
  {id:'kitchen',name:'Kitchen lights',room:'Kitchen',icon:'☼',value:80,unit:'%',setting:'Brightness',min:1,max:100},
  {id:'fan',name:'Bedroom fan',room:'Bedroom',icon:'✣',value:2,unit:' / 3',setting:'Speed',min:1,max:3},
  {id:'bed',name:'Bedside lamp',room:'Bedroom',icon:'☼',value:35,unit:'%',setting:'Brightness',min:1,max:100},
  {id:'porch',name:'Porch light',room:'Outdoors',icon:'☼',value:100,unit:'%',setting:'Brightness',min:1,max:100},
  {id:'blinds',name:'Motorized blinds',room:'Living room',icon:'▤',value:65,unit:'%',setting:'Open position',min:0,max:100},
  {id:'speaker',name:'Smart speaker',room:'Living room',icon:'♫',value:35,unit:'%',setting:'Volume',min:0,max:100},
  {id:'tv',name:'Smart TV',room:'Living room',icon:'▣'},
  {id:'plug',name:'Coffee maker outlet',room:'Kitchen',icon:'⌁'},
  {id:'vacuum',name:'Robot vacuum',room:'Utility',icon:'◉'},
  {id:'purifier',name:'Air purifier',room:'Bedroom',icon:'✧',value:1,unit:' / 3',setting:'Fan speed',min:1,max:3},
  {id:'garage',name:'Garage door',room:'Outdoors',icon:'▥',onLabel:'Open',offLabel:'Closed',onAction:'Open',offAction:'Close'},
  {id:'sprinkler',name:'Garden irrigation',room:'Outdoors',icon:'♒'}
];
const scenes = {'Good morning':['living','kitchen','climate','blinds'],'Movie night':['living','climate','tv'],'Bedtime':['bed','fan'],'Away':[]};
const key = 'habitat-home-v1';
const cameraDefinitions = [{id:'front',name:'Front porch'},{id:'drive',name:'Driveway'}];
const $ = id => document.getElementById(id);
const getDevice = id => devices.find(device => device.id === id);
const defaults = () => ({
  devices:Object.fromEntries(devices.map(d => [d.id,{on:['living','climate','porch'].includes(d.id),value:d.value}])),
  security:{doorOpen:false,locked:true,armed:false,alarm:false,cameras:{front:true,drive:true}},
  rules:[], customRoutines:[], activity:[{message:'Demo home ready',time:Date.now()}]
});
let state = defaults();
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved) state = {
    ...state,...saved,
    devices:{...state.devices,...saved.devices},
    security:{...state.security,...saved.security,cameras:{...state.security.cameras,...saved.security?.cameras}}
  };
} catch {}
let room = 'All rooms';
let toastTimer;
let focusedCamera;
const floorRooms = [
  ['Living room','living','▣'],['Kitchen','kitchen','♨'],['Bedroom','bed','☾'],
  ['Utility','utility','◉'],['Outdoors','outside','✧']
];
function renderFloorPlan() {
  for (const [name] of floorRooms) {
    const button = [...$('floor-plan').children].find(item=>item.dataset.room===name);
    const count = devices.filter(device=>device.room===name && state.devices[device.id].on).length;
    button.querySelector('small').textContent = count ? count + ' on' : 'All off';
    button.dataset.on = String(count > 0);
    button.setAttribute('aria-pressed',String(room===name));
  }
}
for (const [name,area,icon] of floorRooms) {
  const button = element('button');
  button.className = 'room';
  button.style.gridArea = area;
  button.dataset.room = name;
  const symbol = element('span',icon);
  symbol.className = 'room-icon';
  symbol.setAttribute('aria-hidden','true');
  button.append(symbol,element('strong',name),element('small'));
  button.onclick = () => {
    room = name;
    $('device-search').value = '';
    renderFilters();
    renderDevices();
    $('devices-title').focus();
  };
  $('floor-plan').append(button);
}
function notify(message) {
  $('notice').textContent = message;
  const toast = $('toast');
  toast.textContent = message;
  toast.dataset.alarm = String(state.security.alarm);
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove('show'),3500);
}
function save() {
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { $('notice').textContent = 'Browser storage is unavailable. Changes last until you close this page.'; }
}
function log(message) {
  state.activity.unshift({message,time:Date.now()});
  state.activity = state.activity.slice(0,30);
  notify(message);
}
function element(tag,text) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  return item;
}
function renderSummary() {
  renderFloorPlan();
  const security = state.security;
  const homeState = $('home-state');
  const indicator = element('i');
  indicator.setAttribute('aria-hidden','true');
  homeState.replaceChildren(indicator,element('span',security.alarm ? 'Alarm triggered' : security.armed ? 'Alarm armed' : security.locked ? 'Front door locked' : 'Front door unlocked'));
  homeState.dataset.alarm = String(security.alarm);
  $('active').textContent = Object.values(state.devices).filter(d => d.on).length;
  $('rule-count').textContent = state.rules.length;
  $('activity').replaceChildren(...state.activity.slice(0,8).map(entry => {
    const li = element('li');
    const time = new Date(entry.time);
    li.append(element('span',entry.message),element('time',time.toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})));
    li.lastChild.dateTime = time.toISOString();
    return li;
  }));
}
function renderFilters() {
  renderFloorPlan();
  $('filters').replaceChildren(...['All rooms',...new Set(devices.map(d=>d.room))].map(name=>{
    const button = element('button',name);
    button.setAttribute('aria-pressed',String(name === room));
    button.onclick = () => { room = name; renderFilters(); renderDevices(); [...$('filters').children].find(item=>item.textContent===name).focus(); };
    return button;
  }));
}
function renderDevices() {
  const query = $('device-search').value.trim().toLowerCase();
  const matches = devices.filter(device =>
    (room === 'All rooms' || room === device.room) &&
    (device.name + ' ' + device.room).toLowerCase().includes(query)
  );
  $('device-empty').hidden = matches.length > 0;
  $('devices').replaceChildren(...matches.map(d=>{
    const card = element('article');
    const current = state.devices[d.id];
    card.className = 'device';
    card.innerHTML = '<div class="top"><span class="icon" aria-hidden="true"></span><button class="switch" role="switch"></button></div><h3></h3><p></p><label class="setting"><span></span><input type="range"><output></output></label>';
    const button = card.querySelector('button');
    const slider = card.querySelector('input');
    const output = card.querySelector('output');
    const update = () => {
      card.classList.toggle('active',current.on);
      button.setAttribute('aria-checked',String(current.on));
      card.querySelector('p').textContent = d.room + ' · ' + (current.on ? d.onLabel || 'On' : d.offLabel || 'Off');
      if (d.setting) {
        slider.value = current.value;
        output.value = current.value + d.unit;
      }
    };
    card.querySelector('.icon').textContent = d.icon;
    card.querySelector('h3').textContent = d.name;
    button.setAttribute('aria-label',d.name);
    button.onclick = () => { current.on = !current.on; log(deviceMessage(d,current.on)); save(); update(); renderSummary(); };
    if (d.setting) {
      card.querySelector('label span').textContent = d.setting;
      slider.setAttribute('aria-label',d.name + ' ' + d.setting.toLowerCase());
      slider.min = d.min;
      slider.max = d.max;
      slider.oninput = () => { current.value = Number(slider.value); update(); save(); };
    } else {
      card.querySelector('label').remove();
    }
    update();
    return card;
  }));
}
function deviceMessage(device,on) {
  if (device.id === 'garage') return device.name + (on ? ' opened' : ' closed');
  return device.name + (on ? ' turned on' : ' turned off');
}
function actionLabel(device,on) {
  return on ? device.onAction || 'Turn on' : device.offAction || 'Turn off';
}
function renderRules() {
  $('rules').replaceChildren(...state.rules.map(rule=>{
    const row = element('li');
    const description = rule.time + ' · ' + getDevice(rule.device).name + ' · ' + actionLabel(getDevice(rule.device),rule.action === 'on');
    const remove = element('button','Remove');
    remove.setAttribute('aria-label','Remove schedule for ' + description);
    remove.onclick = () => { state.rules = state.rules.filter(item=>item.id!==rule.id); log('Removed schedule for ' + getDevice(rule.device).name); save(); renderRules(); renderSummary(); $('schedule').elements.time.focus(); };
    row.append(element('span',description),remove);
    return row;
  }));
}
for (const [name,enabled] of Object.entries(scenes)) {
  const button = element('button');
  button.className = 'scene routine';
  const icon = element('span',{'Good morning':'☼','Movie night':'▷','Bedtime':'☾','Away':'↗'}[name]);
  icon.setAttribute('aria-hidden','true');
  const copy = element('span');
  copy.className = 'routine-copy';
  const descriptions = {
    'Good morning':'Lights, heat & blinds',
    'Movie night':'Dim lights & TV',
    'Bedtime':'Bedroom & security',
    'Away':'Secure the house'
  };
  copy.append(element('strong',name),element('small',descriptions[name]));
  button.append(icon,copy);
  button.onclick = () => {
    for (const device of devices) state.devices[device.id].on = enabled.includes(device.id);
    if (name === 'Movie night') state.devices.living.value = 25;
    if (name === 'Away' || name === 'Bedtime') {
      state.security.doorOpen = false;
      state.security.locked = true;
      state.security.armed = true;
    }
    if (name === 'Good morning') { state.security.armed = false; state.security.alarm = false; }
    markRoutine(button);
    log('Ran ' + name);
    save(); renderDevices(); renderSecurity(); renderSummary();
  };
  $('scenes').append(button);
}
function markRoutine(selected) {
  for (const button of document.querySelectorAll('#scenes button, .run-saved')) {
    button.dataset.ran = String(button === selected);
  }
}
function renderCustomRoutines() {
  $('saved-routines').replaceChildren(...state.customRoutines.map(routine => {
    const row = element('li');
    const run = actionButton(routine.name,() => {
      for (const device of devices) {
        const saved = routine.devices[device.id];
        if (saved) Object.assign(state.devices[device.id],saved);
      }
      markRoutine(run);
      log('Ran ' + routine.name);
      save(); renderDevices(); renderSummary();
    });
    run.classList.add('run-saved');
    const remove = actionButton('Remove',() => {
      state.customRoutines = state.customRoutines.filter(item=>item.name!==routine.name);
      log('Removed routine ' + routine.name);
      save(); renderCustomRoutines(); renderSummary();
      $('new-routine').focus();
    });
    remove.classList.add('remove-saved');
    remove.setAttribute('aria-label','Remove routine ' + routine.name);
    row.append(run,remove);
    return row;
  }));
}
$('device-search').oninput = renderDevices;
const routineDialog = $('routine-dialog');
const routineName = $('routine-form').elements.name;
$('new-routine').onclick = () => {
  $('routine-form').reset();
  routineName.setCustomValidity('');
  routineDialog.showModal();
};
$('cancel-routine').onclick = () => routineDialog.close();
routineName.oninput = () => routineName.setCustomValidity('');
$('routine-form').onsubmit = event => {
  event.preventDefault();
  const name = routineName.value.trim();
  const names = [...Object.keys(scenes),...state.customRoutines.map(item=>item.name)];
  if (!name || names.some(item=>item.toLowerCase()===name.toLowerCase())) {
    routineName.setCustomValidity(name ? 'Choose a unique routine name.' : 'Enter a routine name.');
    routineName.reportValidity();
    return;
  }
  state.customRoutines.push({name,devices:structuredClone(state.devices)});
  log('Saved routine ' + name);
  save(); renderCustomRoutines(); renderSummary();
  routineDialog.close();
};

for (const d of devices) $('schedule').elements.device.add(new Option(d.name,d.id));
function renderScheduleActions() {
  const {device,action} = $('schedule').elements;
  const selected = getDevice(device.value);
  action.options[0].textContent = actionLabel(selected,true);
  action.options[1].textContent = actionLabel(selected,false);
}
$('schedule').elements.device.onchange = renderScheduleActions;
$('schedule').onsubmit = event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const rule = {time:data.get('time'),device:data.get('device'),action:data.get('action')};
  if (state.rules.some(item=>item.time===rule.time && item.device===rule.device)) {
    notify('A schedule already controls this device at that time.');
    return;
  }
  state.rules.push({...rule,id:Date.now(),lastRun:null});
  log('Added schedule for ' + getDevice(rule.device).name);
  save(); renderRules(); renderSummary(); checkSchedules();
};
function checkSchedules() {
  const now = new Date();
  const minute = [now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
  const day = [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
  const due = state.rules.filter(rule => rule.time === minute && rule.lastRun !== day);
  if (!due.length) return;
  for (const rule of due) {
    state.devices[rule.device].on = rule.action === 'on';
    rule.lastRun = day;
    log('Schedule: ' + deviceMessage(getDevice(rule.device),rule.action === 'on'));
  }
  save(); renderDevices(); renderSummary();
}

function actionButton(label,handler,pressed) {
  const button = element('button',label);
  button.className = 'scene';
  if (pressed !== undefined) button.setAttribute('aria-pressed',String(pressed));
  button.onclick = handler;
  return button;
}
function securityChange(message) {
  const focused = document.activeElement?.dataset.control;
  log(message);
  save();
  renderSecurity();
  renderSummary();
  if (focused) document.querySelector('[data-control="' + focused + '"]')?.focus();
}
function securityButton(id,label,handler,pressed) {
  const button = actionButton(label,handler,pressed);
  button.dataset.control = id;
  return button;
}
function renderSecurity() {
  const security = state.security;
  $('door-status').textContent = security.doorOpen ? 'Open · Unlocked' : security.locked ? 'Closed · Locked' : 'Closed · Unlocked';
  $('alarm-status').dataset.alarm = String(security.alarm);
  $('alarm-status').textContent = security.alarm ? 'Alarm triggered' : security.armed ? 'Armed' : 'Disarmed';
  $('door-actions').replaceChildren(
    securityButton('lock',security.locked ? 'Unlock' : 'Lock',() => {
      if (security.doorOpen) { notify('Close the front door before locking it.'); return; }
      security.locked = !security.locked;
      securityChange(security.locked ? 'Front door locked' : 'Front door unlocked');
    }),
    securityButton('door',security.doorOpen ? 'Close door' : 'Open door',() => {
      if (security.locked) { notify('Unlock the front door before opening it.'); return; }
      security.doorOpen = !security.doorOpen;
      if (security.armed && security.doorOpen) security.alarm = true;
      securityChange(security.alarm && security.doorOpen ? 'Alarm triggered by the front door' : security.doorOpen ? 'Front door opened' : 'Front door closed');
    }),
    securityButton('bell','Ring doorbell',() => securityChange('Front doorbell rang'))
  );
  $('alarm-actions').replaceChildren(securityButton('alarm',security.armed || security.alarm ? 'Clear alarm / disarm' : 'Arm alarm',() => {
    if (!security.armed && !security.alarm && security.doorOpen) { notify('Close the front door before arming.'); return; }
    security.armed = !(security.armed || security.alarm);
    security.alarm = false;
    securityChange(security.armed ? 'Alarm armed' : 'Alarm disarmed');
  }));
  $('sensors').replaceChildren(...[
    {id:'motion',label:'Porch motion',button:'Simulate motion',run() {
      state.devices.porch.on = true;
      if (security.armed) security.alarm = true;
      renderDevices();
      securityChange(security.armed ? 'Porch motion triggered the alarm and turned on the porch light' : 'Porch motion turned on the porch light');
    }},
    {id:'leak',label:'Water leak',button:'Simulate leak',run() {
      state.devices.sprinkler.on = false;
      renderDevices();
      securityChange('Water leak detected · irrigation turned off');
    }},
    {id:'smoke',label:'Smoke detector',button:'Simulate smoke',run() {
      security.alarm = true;
      securityChange('Smoke detector triggered the alarm');
    }}
  ].map(sensor => {
    const row = element('li');
    row.append(element('span',sensor.label),securityButton(sensor.id,sensor.button,sensor.run));
    return row;
  }));
  $('cameras').replaceChildren(...cameraDefinitions.map(camera => {
    const card = element('div');
    card.className = 'camera';
    const feed = securityButton(camera.id+'-view','',() => {
      focusedCamera = camera.id;
      $('camera-title').textContent = camera.name;
      $('camera-dialog').showModal();
      drawCameras();
    });
    feed.className = 'feed feed-open';
    feed.disabled = !security.cameras[camera.id];
    feed.setAttribute('aria-label','Enlarge ' + camera.name.toLowerCase() + ' camera');
    const canvas = element('canvas');
    canvas.id = 'feed-' + camera.id;
    canvas.width = 400;
    canvas.height = 225;
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',camera.name + ' simulated camera view');
    const status = element('span',security.cameras[camera.id] ? '● SIMULATED' : 'Offline');
    status.className = 'feed-label';
    feed.append(canvas,status);
    if (!feed.disabled) {
      const expand = element('span','⤢');
      expand.className = 'feed-expand';
      expand.setAttribute('aria-hidden','true');
      feed.append(expand);
    }
    const controls = element('div');
    controls.className = 'camera-controls';
    const button = securityButton(camera.id,security.cameras[camera.id] ? 'Turn off' : 'Turn on',() => {
      security.cameras[camera.id] = !security.cameras[camera.id];
      securityChange(camera.name + (security.cameras[camera.id] ? ' camera turned on' : ' camera turned off'));
    });
    button.setAttribute('aria-label',button.textContent + ' ' + camera.name + ' camera');
    controls.append(element('strong',camera.name),button);
    card.append(feed,controls);
    return card;
  }));
  drawCameras();
}
function drawCameras() {
  for (const camera of cameraDefinitions) {
    const ctx = $('feed-' + camera.id).getContext('2d');
    ctx.clearRect(0,0,400,225);
    if (!state.security.cameras[camera.id]) continue;
    const rect = (color,x,y,w,h) => { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); };
    const shape = (color,points) => {
      ctx.fillStyle=color;
      ctx.beginPath();
      for (const [x,y] of points) ctx.lineTo(x,y);
      ctx.closePath();
      ctx.fill();
    };
    const sky = ctx.createLinearGradient(0,0,0,155);
    sky.addColorStop(0,'#162a4b'); sky.addColorStop(1,'#456071');
    rect(sky,0,0,400,225);
    shape('#172c35',[[0,117],[67,77],[114,105],[166,79],[225,116],[302,71],[400,117],[400,225],[0,225]]);
    rect('#263c3e',0,141,400,84);
    if (camera.id === 'front') {
      rect('#455365',0,69,117,156);
      rect('#2b394c',27,87,77,123);
      rect(state.security.doorOpen ? '#091019' : '#777571',35,93,61,111);
      rect('#ceb68d',83,151,5,5);
      shape('#657078',[[110,169],[199,141],[225,141],[276,225],[74,225]]);
      rect('#dec28a',120,98,9,18);
    } else {
      shape('#555f6b',[[141,225],[194,142],[249,142],[381,225]]);
      rect('#3d4a5b',258,79,142,68);
      shape('#253248',[[247,87],[324,49],[400,85]]);
      rect('#758294',276,101,86,46);
      for (let y=107;y<147;y+=8) rect('#4f5e72',276,y,86,2);
    }
    ctx.font='12px monospace';
    ctx.fillStyle='#e2effc';
    ctx.fillText(new Date().toLocaleTimeString(),12,20);
    if (focusedCamera === camera.id && $('camera-dialog').open) {
      $('camera-detail').getContext('2d').drawImage(ctx.canvas,0,0);
    }
  }
}

$('reset').onclick = () => {
  if (!confirm('Reset your devices, routines, schedules, and activity to the demo defaults?')) return;
  state = defaults();
  $('schedule').reset();
  renderScheduleActions();
  room = 'All rooms';
  $('device-search').value = '';
  markRoutine();
  renderCustomRoutines();
  notify('Demo reset');
  save(); renderFilters(); renderDevices(); renderRules(); renderSecurity(); renderSummary();
};
const today = new Date();
$('today').textContent = today.toLocaleDateString([], {weekday:'long',month:'long',day:'numeric'});
renderFilters(); renderDevices(); renderCustomRoutines(); renderRules(); renderScheduleActions(); renderSecurity(); renderSummary(); checkSchedules();
$('close-camera').onclick = () => $('camera-dialog').close();
$('camera-dialog').onclose = () => {
  if (focusedCamera) document.querySelector('[data-control="' + focusedCamera + '-view"]')?.focus();
  focusedCamera = undefined;
};
function updateClock() {
  $('clock').textContent = new Date().toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
}
updateClock();
setInterval(() => { drawCameras(); updateClock(); },1000);
setInterval(checkSchedules,1000);
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) checkSchedules(); });
