'use strict';
/* Personal Dashboard 2027. Everything is stored on this device only. */
const KEY='personalDashboard2027_v1';
const CATS=['Academic','Financial','Wellness','Personal'];
const TABS=['Home','Today','Planner','Academic','Financial','Wellness','Personal','Calendar','Progress'];
const FUNDS={christmas:'Christmas savings',regular:'Regular savings',emergency:'Emergency savings',spending:'Personal spending',debt:'Debt'};
const SAVINGS=['christmas','regular','emergency'];
const EVENT_TYPES=['Appointment','Birthday','Important date','Deadline','Event','Holiday'];

/* ---------- small helpers ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad=n=>String(n).padStart(2,'0');
/* Dates use the iPad's own clock (not UTC), so evenings stay on the right day. */
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const today=()=>iso(new Date());
const addDays=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const monday=s=>addDays(s,-((parse(s).getDay()+6)%7));
const nice=(s,o)=>parse(s).toLocaleDateString('en-US',o||{weekday:'short',month:'short',day:'numeric'});
const isDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&iso(parse(s))===s;
const isWeekend=s=>[0,6].includes(parse(s).getDay());
const dollars=c=>(c<0?'−$':'$')+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const toCents=v=>{const n=Number(String(v).replace(/[$,\s]/g,''));return String(v).trim()!==''&&isFinite(n)&&n>=0?Math.round(n*100):null};
const monthName=m=>parse(m+'-01').toLocaleDateString('en-US',{month:'long',year:'numeric'});
const shiftMonth=(m,n)=>{const d=parse(m+'-01');d.setMonth(d.getMonth()+n);return iso(d).slice(0,7)};

/* ---------- data ---------- */
function defaults(){
  const ev=(id,date,name,type,details='')=>({id,date,name,type,details,yearly:false});
  const step=(id,title)=>({id,title,done:false,doneOn:'',due:''});
  return {version:2,initials:'',tasks:[],
    events:[
      ev('ev-valentine','2027-02-14',"Valentine's Day",'Holiday'),
      ev('ev-usmom','2027-05-09',"U.S. Mother's Day",'Holiday'),
      ev('ev-thanks','2027-11-25','U.S. Thanksgiving','Holiday'),
      ev('ev-pamom','2027-12-08',"Panama Mother's Day",'Holiday'),
      ev('ev-xmas','2027-12-25','Christmas','Holiday')],
    routine:[
      {id:'r1',when:'Weekday morning',title:'Keep it simple',note:'Get ready and head to work.'},
      {id:'r2',when:'Work hours',title:'Work',note:'Monday to Friday.'},
      {id:'r3',when:'After work',title:'Home and personal time',note:'Flexible blocks, no rigid timetable.'},
      {id:'r4',when:'Evening',title:'Wind down',note:'Pajamas, skincare, reading if you like, prayer and devotion.'}],
    thesisTarget:'',
    thesis:[step('th1','Finalize the anteproyecto'),step('th2','Complete the research timeline (cronograma)'),step('th3','Polish the methodology (metodología)'),step('th4','Check APA formatting'),step('th5','Proofread the full anteproyecto'),step('th6','Submit to the Bioethics Committee (Comité de Bioética)')],
    magazine:[step('mg1','Plan milestones before participant activities begin')],
    anchors:['Pilates on Saturdays','Nourishing meals; less takeout','Enough water','Protected sleep and wind-down','Skincare','Preventive appointments on the calendar'].map((t,i)=>({id:'an'+i,title:t})),
    lists:{faith:[],motherhood:[],enjoyment:[]},
    wellbeing:{},rewards:[],redeemed:[],habits:[['meal','Nourishing meal'],['am','Morning skincare'],['pm','Evening skincare'],['water','Enough water'],['devotion','Prayer and devotion']].map(([id,title])=>({id,title})),money:{entries:[],plans:{},goals:{},opening:{},debtBase:null,debtHint:null},
    verses:{},weeks:{},months:{},lastBackup:''};
}

/* Cleans anything loaded from storage or a backup file so bad data cannot break the app. */
function clean(raw){
  const d=defaults(), o=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{}, a=x=>Array.isArray(x)?x.filter(i=>i&&typeof i==='object'):null;
  const s=(x,n=2000)=>typeof x==='string'?x.slice(0,n):'', dt=x=>isDate(x)?x:'', id=x=>s(x,60).replace(/[^\w-]/g,'')||(typeof x==='number'?'n'+x:uid());
  const cents=x=>Number.isFinite(x)?Math.round(x):null;
  raw=o(raw); if(raw.version!==2&&Object.keys(raw).length) raw=migrate(raw,d);
  const steps=(x,def)=>a(x)?a(x).map(t=>({id:id(t.id),title:s(t.title),done:!!t.done,doneOn:dt(t.doneOn),due:dt(t.due)})):def;
  if(a(raw.tasks)) d.tasks=a(raw.tasks).map(t=>({id:id(t.id),title:s(t.title),cat:CATS.includes(t.cat)?t.cat:'Personal',date:dt(t.date),due:dt(t.due),major:!!t.major,done:!!t.done,doneOn:dt(t.doneOn),notes:s(t.notes),link:s(t.link,60)}));
  if(a(raw.events)) d.events=a(raw.events).filter(e=>isDate(e.date)).map(e=>({id:id(e.id),date:e.date,name:s(e.name),details:s(e.details),type:EVENT_TYPES.includes(e.type)?e.type:'Event',yearly:!!e.yearly}));
  if(a(raw.routine)) d.routine=a(raw.routine).map(r=>({id:id(r.id),when:s(r.when,80),title:s(r.title),note:s(r.note)}));
  d.thesis=steps(raw.thesis,d.thesis); d.magazine=steps(raw.magazine,d.magazine);
  if(a(raw.anchors)) d.anchors=a(raw.anchors).map(t=>({id:id(t.id),title:s(t.title)}));
  for(const k of Object.keys(d.lists)) d.lists[k]=steps(o(raw.lists)[k],[]);
  for(const [k,v] of Object.entries(o(raw.wellbeing))) if(isDate(k)) d.wellbeing[k]={sleep:s(o(v).sleep,20),meal:!!o(v).meal,am:!!o(v).am,pm:!!o(v).pm,pilates:!!o(v).pilates,hours:Number(o(v).hours)>0?Math.min(14,Number(o(v).hours)):0,habits:Object.fromEntries(Object.entries(o(o(v).habits)).filter(x=>x[1]).map(x=>[id(x[0]),true]))};
  if(a(raw.habits)) d.habits=a(raw.habits).map(h=>({id:id(h.id),title:s(h.title,80)}));
  if(a(raw.rewards)) d.rewards=a(raw.rewards).map(r=>({id:id(r.id),title:s(r.title,120),cost:Math.max(1,Math.round(Number(r.cost))||1)}));
  if(a(raw.redeemed)) d.redeemed=a(raw.redeemed).map(r=>({id:id(r.id),title:s(r.title,120),cost:Math.max(0,Math.round(Number(r.cost))||0),date:dt(r.date)||today()}));
  const m=o(raw.money);
  d.money.entries=(a(m.entries)||[]).filter(e=>FUNDS[e.fund]&&Number.isFinite(e.cents)).map(e=>({id:id(e.id),fund:e.fund,kind:e.kind==='out'?'out':'in',cents:Math.abs(Math.round(e.cents)),date:dt(e.date)||today(),note:s(e.note,200)}));
  for(const k of Object.keys(FUNDS)){ if(s(o(m.plans)[k])) d.money.plans[k]=s(o(m.plans)[k],200); for(const f of ['goals','opening']) if(cents(o(m[f])[k])!==null) d.money[f][k]=cents(o(m[f])[k]); }
  d.money.debtBase=cents(m.debtBase); d.money.debtHint=cents(m.debtHint);
  for(const [k,v] of Object.entries(o(raw.verses))) if(isDate(k)) d.verses[k]={ref:s(o(v).ref,120),text:s(o(v).text,4000),url:/^https?:\/\//i.test(o(v).url)?s(o(v).url,500):''};
  for(const [k,v] of Object.entries(o(raw.weeks))) if(isDate(k)) d.weeks[k]={focus:[0,1,2].map(i=>s((o(v).focus||[])[i],300)),note:s(o(v).note,4000)};
  for(const [k,v] of Object.entries(o(raw.months))) if(/^\d{4}-\d{2}$/.test(k)) d.months[k]={improved:s(o(v).improved,4000),didnt:s(o(v).didnt,4000),adjust:s(o(v).adjust,4000)};
  d.initials=s(raw.initials,3); d.thesisTarget=dt(raw.thesisTarget); d.lastBackup=dt(raw.lastBackup);
  return d;
}

/* Converts data saved by the first (starter) version. */
function migrate(old,d){
  const out={...d,version:2};
  if(Array.isArray(old.tasks)) out.tasks=old.tasks.filter(Boolean).map(t=>({id:t.id,title:t.text,cat:'Personal',date:t.date,major:true,done:t.done,doneOn:t.done?t.date:''}));
  if(Array.isArray(old.events)) out.events=old.events.filter(Boolean).map(e=>({...e,id:uid(),type:'Important date'}));
  if(Array.isArray(old.academic)) out.thesis=old.academic.map(x=>typeof x==='string'?{title:x}:{title:x&&x.text,done:x&&x.done});
  const map={'Christmas':'christmas','Regular savings':'regular','Emergency fund':'emergency','Personal spending':'spending','Debt payment':'debt'};
  if(Array.isArray(old.funds)) out.money={entries:old.funds.filter(f=>f&&map[f.name]).map(f=>({id:f.id,fund:map[f.name],kind:f.name==='Personal spending'?'out':'in',cents:Math.round(Number(f.amount)*100),date:f.date,note:f.note}))};
  if(old.verse&&(old.verse.ref||old.verse.text)) out.verses={[today()]:old.verse};
  if(old.weekly) out.weeks={[monday(today())]:{note:old.weekly}};
  if(old.monthly) out.months={[today().slice(0,7)]:{improved:old.monthly}};
  return out;
}

let data, loadProblem=false;
function load(){
  let raw=null;
  try{raw=localStorage.getItem(KEY);return clean(raw?JSON.parse(raw):{})}
  catch(e){ if(raw){loadProblem=true;try{localStorage.setItem(KEY+'_damaged',raw)}catch(_){}} return defaults(); }
}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(data));return true}
  catch(e){toast('Could not save. Storage may be full or blocked (private browsing).');return false}
}
function save(msg){ const ok=persist(); render(); if(ok&&msg) toast(msg); }

/* ---------- toast + undo ---------- */
let toastTimer, undoState=null;
function toast(text,undo){
  clearTimeout(toastTimer); $('toastText').textContent=text; $('undoBtn').hidden=!undo; $('toast').classList.add('show');
  toastTimer=setTimeout(()=>{$('toast').classList.remove('show');undoState=null},undo?7000:2600);
}
function withUndo(msg,fn){ const before=JSON.stringify(data); fn(); if(persist()){render();undoState=before;toast(msg,true)} else render(); }

/* ---------- form dialog ---------- */
let dlgSubmit=null;
function openForm(title,fields,onSave,opts={}){
  const d=$('dlg');
  const input=f=>{
    const v=f.value??'', n=`name="${f.name}" id="f_${f.name}"`;
    if(f.type==='select') return `<label class="label" for="f_${f.name}">${f.label}</label><select class="field" ${n}>${f.options.map(o=>{const [val,lab]=Array.isArray(o)?o:[o,o];return `<option value="${esc(val)}" ${String(val)===String(v)?'selected':''}>${esc(lab)}</option>`}).join('')}</select>`;
    if(f.type==='textarea') return `<label class="label" for="f_${f.name}">${f.label}</label><textarea class="field" rows="4" ${n} placeholder="${esc(f.placeholder||'')}">${esc(v)}</textarea>`;
    if(f.type==='checkbox') return `<label class="row" style="margin:4px 0 8px"><span class="check"><input type="checkbox" ${n} ${v?'checked':''}></span><span>${f.label}</span></label>`;
    return `<label class="label" for="f_${f.name}">${f.label}</label><input class="field" type="${f.type||'text'}" ${n} value="${esc(v)}" placeholder="${esc(f.placeholder||'')}" ${f.type==='money'?'inputmode="decimal"':''}>`;
  };
  d.innerHTML=`<form method="dialog" novalidate><h2>${esc(title)}</h2>${opts.intro?`<p class="muted small">${opts.intro}</p>`:''}${fields.map(input).join('')}<p class="small" id="dlgError" style="color:#ffb8c6" role="alert"></p><div class="row between"><button type="button" class="btn secondary" data-act="closeDlg">Cancel</button><button type="submit" class="btn">${opts.ok||'Save'}</button></div></form>`;
  d.querySelector('form').addEventListener('submit',e=>{
    e.preventDefault(); const vals={};
    fields.forEach(f=>{const el=d.querySelector(`[name="${f.name}"]`);vals[f.name]=f.type==='checkbox'?el.checked:el.value.trim()});
    const err=onSave(vals); if(err){$('dlgError').textContent=err;return} d.close();
  });
  d.showModal();
}

/* ---------- tasks ---------- */
const findTask=id=>data.tasks.find(t=>t.id===id);
const majorsOn=(date,except)=>data.tasks.filter(t=>t.major&&t.date===date&&t.id!==except);
const waiting=()=>data.tasks.filter(t=>!t.done&&t.date&&t.date<today());
const unscheduled=()=>data.tasks.filter(t=>!t.done&&!t.date);
function canBeMajor(date,id){ return !date||majorsOn(date,id).length<3; }
const FULL='That day already has three major priorities. Choose “Smaller task” or another day.';

function taskForm(id,preset={}){
  const t=id?findTask(id):{title:'',cat:'Personal',date:today(),due:'',major:false,notes:'',...preset};
  openForm(id?'Edit task':'New task',[
    {name:'title',label:'What is it?',value:t.title},
    {name:'cat',label:'Life area',type:'select',options:CATS,value:t.cat},
    {name:'major',label:'Size',type:'select',options:[['1','Major priority (max 3 a day)'],['0','Smaller task (optional)']],value:t.major?'1':'0'},
    {name:'date',label:'Planned day (leave empty for “someday”)',type:'date',value:t.date},
    {name:'due',label:'Deadline (optional)',type:'date',value:t.due},
    {name:'notes',label:'Notes (optional)',type:'textarea',value:t.notes}
  ],v=>{
    if(!v.title) return 'Please type a name for the task.';
    const major=v.major==='1';
    if(major&&!canBeMajor(v.date,id)) return FULL;
    const vals={title:v.title,cat:v.cat,major,date:v.date,due:v.due,notes:v.notes};
    if(id) Object.assign(t,vals); else data.tasks.push({id:uid(),done:false,doneOn:'',link:t.link||'',...vals});
    save('Saved.');
  });
}
function moveForm(id){
  const t=findTask(id);
  openForm('Postpone',[{name:'date',label:'Move to (empty = someday)',type:'date',value:t.date&&t.date>=today()?addDays(t.date,1):addDays(today(),1)}],v=>{
    if(t.major&&!canBeMajor(v.date,id)) return 'That day already has three major priorities. Pick another day.';
    t.date=v.date; save(v.date?'Moved to '+nice(v.date)+'.':'Moved to someday.');
  },{intro:esc(t.title)+(t.due?'<br>The deadline stays '+esc(nice(t.due))+'.':''),ok:'Move'});
}
function linkedDone(t){ if(!t.link) return; const s=[...data.thesis,...data.magazine].find(x=>x.id===t.link); if(s){s.done=t.done;s.doneOn=t.doneOn} }

function taskRow(t,showDate){
  const meta=[t.cat,t.major?'Major':'',showDate?(t.date?nice(t.date):'Someday'):'',t.due?'Deadline '+nice(t.due):''].filter(Boolean).join(' · ');
  return `<div class="line ${t.done?'done':''}"><label class="check"><input type="checkbox" data-act="toggleTask" data-id="${t.id}" ${t.done?'checked':''} aria-label="Complete ${esc(t.title)}"></label><div class="grow"><div class="title">${esc(t.title)}</div><div class="muted small">${esc(meta)}${t.notes?'<br>'+esc(t.notes):''}</div></div><button class="icon" data-act="editTask" data-id="${t.id}">Edit</button>${t.done?'':`<button class="icon" data-act="moveTask" data-id="${t.id}">Later</button>`}<button class="icon" data-act="delTask" data-id="${t.id}" aria-label="Delete">✕</button></div>`;
}
const rows=(list,empty,showDate)=>list.length?list.map(t=>taskRow(t,showDate)).join(''):`<div class="empty">${empty}</div>`;

/* ---------- recommendations (nothing changes until approved) ---------- */
const eventsOn=date=>data.events.filter(e=>e.date===date||(e.yearly&&e.date<=date&&e.date.slice(5)===date.slice(5)));
const busyOn=date=>eventsOn(date).some(e=>e.type!=='Holiday');
const dayCapacity=date=>(isWeekend(date)?3:2)-(busyOn(date)?1:0);
function recommend(){
  const now=today(), room=Math.max(0,Math.min(3,dayCapacity(now))-majorsOn(now).length), soon=addDays(now,7), list=[];
  data.tasks.filter(t=>!t.done&&!(t.date===now&&t.major)&&(!t.date||t.date<=now||(t.due&&t.due<=soon))).forEach(t=>{
    let score=1,why=t.date?'Still open from '+nice(t.date):'On your someday list';
    if(t.date===now){score=3;why='Already on today as a smaller task'}
    if(t.due&&t.due<=soon){score=t.due<now?9:8;why=t.due<now?'Its deadline ('+nice(t.due)+') has passed':'Deadline '+nice(t.due)}
    list.push({taskId:t.id,title:t.title,why,score});
  });
  const next=data.thesis.find(s=>!s.done);
  if(next&&!data.tasks.some(t=>!t.done&&t.cat==='Academic'&&(t.link===next.id||t.date===now)))
    list.push({stepId:next.id,title:next.title,why:'Your next thesis step'+(data.thesisTarget?' · target '+nice(data.thesisTarget):''),score:5});
  if(parse(now).getDay()===6&&!(data.wellbeing[now]||{}).pilates&&!data.tasks.some(t=>t.date===now&&/pilates/i.test(t.title)))
    list.push({pilates:true,title:'Pilates',why:'It is Saturday',score:7});
  return {room,list:list.sort((a,b)=>b.score-a.score).slice(0,room)};
}
function suggestToday(){
  const {room,list}=recommend();
  const why=busyOn(today())?' You also have something on the calendar, so this stays lighter.':isWeekend(today())?'':' It is a workday, so this stays light.';
  if(!list.length){toast(room?'Nothing is pressing. Your day is open.':'Today is already full enough.');return}
  openForm('A gentle plan for today',list.map((c,i)=>({name:'s'+i,type:'checkbox',value:true,label:`${esc(c.title)}<br><span class="muted small">${esc(c.why)}</span>`})),v=>{
    let n=0;
    list.forEach((c,i)=>{
      if(!v['s'+i]||!canBeMajor(today(),c.taskId)) return; n++;
      if(c.taskId) Object.assign(findTask(c.taskId),{date:today(),major:true});
      else data.tasks.push({id:uid(),title:c.title,cat:c.pilates?'Wellness':'Academic',date:today(),due:'',major:true,done:false,doneOn:'',notes:'',link:c.stepId||''});
    });
    save(n?'Added to today.':'Nothing changed.');
  },{intro:'Untick anything you do not want. Nothing changes until you approve.'+why,ok:'Approve'});
}
/* Offers days for unfinished tasks. Deadlines are never changed. */
function suggestMoves(){
  const now=today(), load={}, plan=[];
  waiting().sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')).forEach(t=>{
    for(let i=0;i<14;i++){
      const day=addDays(now,i), used=majorsOn(day).length+(load[day]||0);
      if(!t.major||used<Math.max(1,dayCapacity(day))){ const d=t.major?day:addDays(now,1); if(t.major) load[d]=(load[d]||0)+1; plan.push({t,day:d}); break }
    }
  });
  if(!plan.length){toast('No open day found in the next two weeks. Use “Later” on a task to choose.');return}
  openForm('Suggested new days',plan.map((p,i)=>({name:'s'+i,type:'checkbox',value:true,label:`${esc(p.t.title)}<br><span class="muted small">Move to ${nice(p.day)}${p.t.due&&p.day>p.t.due?' (after its deadline)':''}</span>`})),v=>{
    let n=0; plan.forEach((p,i)=>{if(v['s'+i]&&(!p.t.major||canBeMajor(p.day,p.t.id))){p.t.date=p.day;n++}});
    save(n?`Moved ${n} task${n>1?'s':''}.`:'Nothing changed.');
  },{intro:'Only ticked tasks move. Deadlines stay as they are.',ok:'Approve'});
}

/* ---------- money ---------- */
const entriesFor=k=>data.money.entries.filter(e=>e.fund===k);
const net=k=>entriesFor(k).reduce((n,e)=>n+(e.kind==='in'?e.cents:-e.cents),0);
const saved=k=>(data.money.opening[k]||0)+net(k);
/* Debt: a payment ("in") lowers the balance, a new charge ("out") raises it. */
const debtLeft=()=>data.money.debtBase===null?null:data.money.debtBase-net('debt');
const spentIn=m=>entriesFor('spending').filter(e=>e.date.startsWith(m)).reduce((n,e)=>n+(e.kind==='out'?e.cents:-e.cents),0);
const kindLabel=(fund,kind)=>fund==='debt'?(kind==='in'?'Payment':'New charge'):fund==='spending'?(kind==='out'?'Spent':'Refund'):(kind==='in'?'Contribution':'Withdrawal');

function moneyForm(fund,id){
  const e=id?data.money.entries.find(x=>x.id===id):{fund,kind:fund==='spending'?'out':'in',cents:null,date:today(),note:''};
  const kinds=(e.fund==='spending'?['out','in']:['in','out']).map(k=>[k,kindLabel(e.fund,k)]);
  openForm((id?'Edit entry · ':'Record · ')+FUNDS[e.fund],[
    {name:'kind',label:'Type',type:'select',options:kinds,value:e.kind},
    {name:'amount',label:'Amount ($)',type:'money',value:e.cents===null?'':(e.cents/100).toFixed(2)},
    {name:'date',label:'Date',type:'date',value:e.date},
    {name:'note',label:'Note (optional)',value:e.note}
  ],v=>{
    const c=toCents(v.amount); if(!c) return 'Enter an amount above zero, like 25 or 10.50.';
    if(!v.date) return 'Choose a date.';
    const vals={kind:v.kind,cents:c,date:v.date,note:v.note};
    if(id) Object.assign(e,vals); else data.money.entries.push({id:uid(),fund:e.fund,...vals});
    save('Saved.');
  });
}
function fundSetup(k){
  const m=data.money, val=c=>c===null||c===undefined?'':(c/100).toFixed(2);
  const fields=[]; let intro='';
  if(k==='debt'){
    fields.push({name:'balance',label:'What you owe right now ($)',type:'money',value:val(debtLeft()??m.debtHint)});
    intro='Enter the balance from your latest statement. You can correct it any time (for example, after interest).';
  }else{
    if(k!=='spending') fields.push({name:'opening',label:'Already saved before using this dashboard ($, optional)',type:'money',value:val(m.opening[k])});
    fields.push({name:'goal',label:k==='spending'?'Monthly spending limit ($, optional)':'Savings goal ($, optional)',type:'money',value:val(m.goals[k])});
    intro='Leave anything empty if you have not decided.';
  }
  fields.push({name:'plan',label:'Your plan, in your words (optional)',value:m.plans[k]||''});
  openForm('Set up · '+FUNDS[k],fields,v=>{
    for(const f of ['balance','opening','goal']) if(v[f]&&toCents(v[f])===null) return 'Use numbers only, like 500 or 10.50.';
    if(k==='debt') m.debtBase=v.balance?toCents(v.balance)+net('debt'):null;
    else{
      if(v.goal) m.goals[k]=toCents(v.goal); else delete m.goals[k];
      if(k!=='spending'){if(v.opening) m.opening[k]=toCents(v.opening); else delete m.opening[k]}
    }
    if(v.plan) m.plans[k]=v.plan; else delete m.plans[k];
    save('Saved.');
  },{intro});
}
function fundCard(k){
  const m=data.money, month=today().slice(0,7), goal=m.goals[k];
  let big,sub='',ratio=null;
  if(k==='debt'){const l=debtLeft();big=l===null?'Not entered':dollars(l);sub=l===null?'Tap “Set up” to enter your balance.':'Balance remaining';
    const paid=entriesFor('debt').filter(e=>e.kind==='in').reduce((n,e)=>n+e.cents,0); if(paid) sub+=' · '+dollars(paid)+' paid so far';}
  else if(k==='spending'){const s=spentIn(month);big=dollars(s);sub='Spent in '+monthName(month)+(goal?' · your limit '+dollars(goal):'');if(goal)ratio=s/goal}
  else{big=dollars(saved(k));sub='Saved'+(goal?' · your goal '+dollars(goal):'');if(goal)ratio=saved(k)/goal}
  return `<div class="card"><div class="row between"><h2>${FUNDS[k]}</h2><button class="btn tiny secondary" data-act="fundSetup" data-fund="${k}">Set up</button></div><div class="money">${big}</div><div class="muted small">${esc(sub)}</div>${ratio===null?'':`<div class="bar"><span style="width:${Math.max(0,Math.min(100,ratio*100))}%"></span></div>`}${m.plans[k]?`<div class="small mt">${esc(m.plans[k])}</div>`:''}<button class="btn tiny mt" data-act="addMoney" data-fund="${k}">${k==='debt'?'Record payment':k==='spending'?'Record spending':'Add contribution'}</button></div>`;
}

/* ---------- editable lists (thesis, magazine, personal) ---------- */
const listOf=key=>data.lists[key]||data[key];
function stepForm(key,id){
  const list=listOf(key), s=list.find(x=>x.id===id);
  openForm('Edit',[{name:'title',label:'Name',value:s.title},{name:'due',label:'Target date (optional)',type:'date',value:s.due}],v=>{
    if(!v.title) return 'Please type a name.'; Object.assign(s,v); save('Saved.');
  });
}
function stepList(key,cat,empty,canPlan){
  const list=listOf(key);
  return (list.length?list.map(s=>`<div class="line ${s.done?'done':''}"><label class="check"><input type="checkbox" data-act="toggleStep" data-list="${key}" data-id="${s.id}" ${s.done?'checked':''} aria-label="Complete ${esc(s.title)}"></label><div class="grow"><div class="title">${esc(s.title)}</div>${s.due?`<div class="muted small">Target ${nice(s.due)}</div>`:''}</div>${canPlan&&!s.done?`<button class="icon" data-act="planStep" data-list="${key}" data-id="${s.id}" data-cat="${cat}">Plan</button>`:''}<button class="icon" data-act="editStep" data-list="${key}" data-id="${s.id}">Edit</button><button class="icon" data-act="delStep" data-list="${key}" data-id="${s.id}" aria-label="Delete">✕</button></div>`).join(''):`<div class="empty">${empty}</div>`)
  +`<form class="addrow" data-add="${key}"><input class="field" name="v" id="add_${key}" placeholder="Add…" aria-label="Add item"><button class="btn">Add</button></form>`;
}

/* ---------- events ---------- */
function eventForm(id,date){
  const e=id?data.events.find(x=>x.id===id):{date:date||today(),name:'',type:'Appointment',details:'',yearly:false};
  openForm(id?'Edit event':'New event',[
    {name:'name',label:'Name',value:e.name},{name:'date',label:'Date',type:'date',value:e.date},
    {name:'type',label:'Kind',type:'select',options:EVENT_TYPES,value:e.type},
    {name:'details',label:'Details (optional)',type:'textarea',value:e.details,placeholder:'Time, place, gift idea…'},
    {name:'yearly',label:'Repeats every year',type:'checkbox',value:e.yearly}
  ],v=>{
    if(!v.name) return 'Please type a name.'; if(!v.date) return 'Choose a date.';
    if(id) Object.assign(e,v); else data.events.push({id:uid(),...v});
    ui.calDay=v.date; ui.calMonth=v.date.slice(0,7); save('Saved.');
  });
}
function eventRow(e,date){
  return `<div class="line"><div class="grow"><div>${esc(e.name)}</div><div class="muted small">${nice(date||e.date,{weekday:'short',month:'short',day:'numeric',year:'numeric'})} · ${esc(e.type)}${e.yearly?' · yearly':''}${e.details?'<br>'+esc(e.details):''}</div></div><button class="icon" data-act="editEvent" data-id="${e.id}">Edit</button><button class="icon" data-act="delEvent" data-id="${e.id}" aria-label="Delete">✕</button></div>`;
}
function upcoming(limit){
  const now=today(), out=[];
  data.events.forEach(e=>{
    let d=e.date;
    if(e.yearly&&d<now){d=now.slice(0,4)+e.date.slice(4);if(d<now)d=(Number(now.slice(0,4))+1)+e.date.slice(4)}
    if(d>=now) out.push({e,d});
  });
  return out.sort((a,b)=>a.d.localeCompare(b.d)).slice(0,limit);
}

/* ---------- progress ---------- */
function monthStats(m){
  const inM=d=>d&&d.startsWith(m), tasks=data.tasks.filter(t=>t.done&&inM(t.doneOn));
  const days=Object.entries(data.wellbeing).filter(([d])=>inM(d)).map(x=>x[1]);
  return {tasks,by:Object.fromEntries(CATS.map(c=>[c,tasks.filter(t=>t.cat===c).length])),
    pilates:days.filter(x=>x.pilates).length,sleep:days.filter(x=>x.sleep==='Rested').length,meal:days.filter(x=>x.meal).length,skin:days.filter(x=>x.am||x.pm).length,
    money:data.money.entries.filter(e=>inM(e.date))};
}
function overview(){
  const s=monthStats(today().slice(0,7)), done=data.thesis.filter(x=>x.done).length, total=data.thesis.length;
  const dep=s.money.filter(e=>e.kind==='in'&&SAVINGS.includes(e.fund)).reduce((n,e)=>n+e.cents,0);
  const line=(n,t,p)=>`<div class="item"><div class="row between"><span>${n}</span><span class="muted small">${t}</span></div>${p===undefined?'':`<div class="bar"><span style="width:${p}%"></span></div>`}</div>`;
  return line('Academic',`${done} of ${total} thesis steps`,total?done/total*100:0)
    +line('Financial',dollars(dep)+' saved this month')
    +line('Wellness',`${s.pilates} Pilates this month`)
    +line('Personal',`${s.by.Personal} done this month`);
}


/* ---------- habits, progress wheel, tokens (fichas) ---------- */
const BUILT_IN=['meal','am','pm'];
const habitDone=(d,id)=>{const w=data.wellbeing[d]||{};return BUILT_IN.includes(id)?!!w[id]:!!(w.habits||{})[id]};
function tokensEarned(){
  let n=0;
  data.tasks.forEach(t=>{if(t.done&&!t.link)n+=t.major?3:1});
  [data.thesis,data.magazine,...Object.values(data.lists)].forEach(l=>l.forEach(s=>{if(s.done)n+=3}));
  Object.values(data.wellbeing).forEach(w=>{n+=BUILT_IN.filter(k=>w[k]).length+Object.keys(w.habits||{}).length+(w.pilates?3:0)});
  return n+2*data.money.entries.filter(e=>e.kind==='in').length;
}
const tokenBalance=()=>Math.max(0,tokensEarned()-data.redeemed.reduce((n,r)=>n+r.cost,0));
function wheel(){
  const now=today(), t=data.tasks.filter(x=>x.date===now), major=t.filter(x=>x.major), small=t.filter(x=>!x.major);
  const rings=[['Priorities',major.filter(x=>x.done).length,major.length,'#ff5fa8'],['Habits',data.habits.filter(h=>habitDone(now,h.id)).length,data.habits.length,'#e9e4f0'],['Small tasks',small.filter(x=>x.done).length,small.length,'#b79cff']];
  const done=rings.reduce((n,r)=>n+r[1],0), all=rings.reduce((n,r)=>n+r[2],0), pct=all?Math.round(done/all*100):0;
  const svg=rings.map((r,i)=>{const rad=84-i*17,c=2*Math.PI*rad,p=r[2]?r[1]/r[2]:0;return `<circle cx="100" cy="100" r="${rad}" stroke="${r[3]}" stroke-opacity=".17"/>${p?`<circle cx="100" cy="100" r="${rad}" stroke="${r[3]}" stroke-linecap="round" stroke-dasharray="${c*p} ${c}" transform="rotate(-90 100 100)"/>`:''}`}).join('');
  return `<div class="card"><h2>✦ Daily progress</h2><svg class="wheel" viewBox="0 0 200 200" role="img" aria-label="${pct} percent complete"><circle class="ticks" cx="100" cy="100" r="96"/><g fill="none" stroke-width="11">${svg}</g><text x="100" y="105" class="pct">${pct}%</text><text x="100" y="122" class="pctsub">complete</text></svg>${rings.map(r=>`<div class="row between small legend"><span><i style="background:${r[3]}"></i>${r[0]}</span><b>${r[1]} / ${r[2]}</b></div>`).join('')}</div>`;
}
function tokenCard(){
  const bal=tokenBalance();
  return `<div class="card"><div class="row between"><h2>♡ My fichas</h2><button class="btn tiny secondary" data-act="editReward">Add reward</button></div><div class="tokens chrome">${bal}</div><div class="muted small">Big priority or step 3 · saving or payment 2 · habit or small task 1 · Pilates 3</div>
  ${data.rewards.length?data.rewards.map(r=>`<div class="line"><div class="grow">${esc(r.title)}<div class="muted small">${r.cost} fichas</div></div><button class="btn tiny" data-act="redeem" data-id="${r.id}" ${bal<r.cost?'disabled':''}>Redeem</button><button class="icon" data-act="editReward" data-id="${r.id}">Edit</button><button class="icon" data-act="delReward" data-id="${r.id}" aria-label="Delete">✕</button></div>`).join(''):'<div class="empty">Add a treat you would love to earn, and choose its price.</div>'}
  ${data.redeemed.length?`<div class="small muted mt">Last enjoyed: ${esc(data.redeemed[data.redeemed.length-1].title)}</div>`:''}</div>`;
}
function weekStrip(){
  const now=today(), start=monday(now);
  return `<div class="strip">${[0,1,2,3,4,5,6].map(i=>{const d=addDays(start,i);return `<button class="${d===now?'on':''}" data-act="openDay" data-date="${d}" aria-label="${nice(d)}"><small>${nice(d,{weekday:'short'})}</small>${parse(d).getDate()}</button>`}).join('')}</div>`;
}
function miniCalendar(){
  const m=today().slice(0,7), first=parse(m+'-01'), count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  let cells=['M','T','W','T','F','S','S'].map(x=>`<b>${x}</b>`).join('')+'<span></span>'.repeat((first.getDay()+6)%7);
  for(let i=1;i<=count;i++){const d=m+'-'+pad(i);cells+=`<button class="${d===today()?'today':''} ${eventsOn(d).length?'has':''}" data-act="openDay" data-date="${d}" aria-label="${nice(d)}">${i}</button>`}
  return `<div class="card"><h2>✦ ${monthName(m)}</h2><div class="mini">${cells}</div></div>`;
}
function habitCard(){
  const now=today(), start=monday(now), days=[0,1,2,3,4,5,6].map(i=>addDays(start,i));
  return `<div class="card wide"><div class="row between"><h2>♡ Habit tracker</h2><button class="btn tiny secondary" data-act="editHabit">Add habit</button></div><div class="habits">${data.habits.map(h=>`<div class="habit"><button class="hname" data-act="editHabit" data-id="${h.id}">${esc(h.title)}</button>${days.map(d=>`<button class="dot" data-act="habit" data-id="${h.id}" data-date="${d}" aria-pressed="${habitDone(d,h.id)}" aria-label="${esc(h.title)} ${nice(d)}" ${d>now?'disabled':''}><span>${habitDone(d,h.id)?'♥':nice(d,{weekday:'narrow'})}</span></button>`).join('')}<button class="icon" data-act="delHabit" data-id="${h.id}" aria-label="Delete habit">✕</button></div>`).join('')||'<div class="empty">Add a habit you want to see.</div>'}</div></div>`;
}
function sleepCard(){
  const h=(data.wellbeing[today()]||{}).hours||0;
  return `<div class="card"><h2>☾ Sleep</h2><svg class="dial" viewBox="0 0 200 112" aria-hidden="true"><path d="M16 104a84 84 0 0 1 168 0" stroke="#ffffff1f"/>${h?`<path d="M16 104a84 84 0 0 1 168 0" stroke="#ff8cc4" pathLength="100" stroke-dasharray="${Math.min(100,h/12*100)} 100"/>`:''}<text x="100" y="92" class="pct">${h?Math.floor(h)+':'+(h%1?'30':'00'):'—'}</text><text x="100" y="108" class="pctsub">hours last night</text></svg><div class="row" style="justify-content:center"><button class="btn tiny" data-act="sleep" data-n="-0.5" aria-label="Less sleep">−</button><button class="btn tiny" data-act="sleep" data-n="0.5" aria-label="More sleep">+</button></div></div>`;
}

/* ---------- verse ---------- */
const verseLink=v=>v.url||(v.ref?'https://www.biblegateway.com/passage/?version=NIV&search='+encodeURIComponent(v.ref):'');
function verseCard(){
  const v=data.verses[today()];
  return `<div class="card scripture"><div class="row between"><div class="eyebrow">Today's Scripture · NIV</div><span class="pill">Daily</span></div>
  ${v?`<div class="verse">${v.text?esc(v.text):'<span class="muted">Add the wording from your NIV Bible.</span>'}</div><div class="small" style="color:var(--gold)">${esc(v.ref)}</div>`:'<div class="verse">Choose a verse for today.</div><div class="muted small">It appears exactly as you type or paste it.</div>'}
  <div class="row mt"><button class="btn tiny" data-act="verse">${v?'Edit verse':'Set today’s verse'}</button>${v&&v.ref?`<a class="btn tiny secondary" target="_blank" rel="noopener" href="${esc(verseLink(v))}">Read NIV ↗</a>`:''}</div></div>`;
}
function verseForm(){
  const v=data.verses[today()]||{ref:'',text:'',url:''};
  openForm('Today’s verse',[
    {name:'ref',label:'Reference (book chapter:verse)',value:v.ref},
    {name:'text',label:'Exact NIV wording',type:'textarea',value:v.text,placeholder:'Type or paste it from your NIV Bible.'},
    {name:'url',label:'Link to the passage (optional)',type:'url',value:v.url}
  ],x=>{
    if(!x.ref&&!x.text){delete data.verses[today()];save('Verse removed.');return}
    if(!x.ref) return 'Please add the reference too.';
    if(x.url&&!/^https?:\/\//i.test(x.url)) return 'The link should start with https://';
    data.verses[today()]=x; save('Verse saved.');
  });
}

/* ---------- screens ---------- */
const ui={tab:'Home',week:null,calMonth:null,calDay:null,month:null};
const head=(title,pill)=>`<div class="sectionhead"><h1>${title}</h1>${pill?`<span class="pill">${pill}</span>`:''}</div>`;

function waitingNote(){
  const w=waiting(); if(!w.length) return '';
  return `<div class="note"><div>${w.length} unfinished task${w.length>1?'s are':' is'} resting from earlier days. Nothing moves unless you say so.</div><div class="row mt"><button class="btn tiny" data-act="suggestMoves">Suggest new days</button><button class="btn tiny secondary" data-act="tab" data-tab="Planner">See them</button></div></div>`;
}
function reminder(){
  const d=new Date(), lastSat=d.getDay()===6&&iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()+7)).slice(0,7)!==today().slice(0,7);
  if(d.getDay()===0) return `<div class="note">It's Sunday, if you'd like to plan your week. <button class="btn tiny" data-act="tab" data-tab="Planner">Open Planner</button></div>`;
  if(lastSat) return `<div class="note">The Monthly Edit is ready when you are. <button class="btn tiny" data-act="tab" data-tab="Progress">Open</button></div>`;
  return '';
}

const screens={
Home(){
  const now=today(), majors=majorsOn(now), h=new Date().getHours(), up=upcoming(3);
  return `<div class="hello"><h1 class="chrome">Good ${h<12?'morning':h<18?'afternoon':'evening'}${data.initials?', '+esc(data.initials):''} ✦</h1></div>${reminder()}${waitingNote()}<div class="bento">
  <div class="card hero"><div class="row between"><h2>Today's plan</h2><span class="pill">${majors.length} of 3</span></div>${weekStrip()}${rows(majors,'Your day is open. Add up to three priorities when you’re ready.')}<div class="row mt">${majors.length<3?'<button class="btn tiny" data-act="newTask" data-major="1">+ Priority</button>':''}<button class="btn tiny secondary" data-act="suggest">Suggest a plan</button></div></div>
  ${wheel()}${tokenCard()}${miniCalendar()}${sleepCard()}
  <div class="card"><h2>♡ Coming up</h2>${up.length?up.map(x=>`<div class="item"><div>${esc(x.e.name)}</div><div class="muted small">${nice(x.d,{month:'long',day:'numeric'})}</div></div>`).join(''):'<div class="empty">No upcoming dates yet.</div>'}</div>
  ${habitCard()}${verseCard()}
  </div>`;
},
Today(){
  const now=today(), all=data.tasks.filter(t=>t.date===now), major=all.filter(t=>t.major), small=all.filter(t=>!t.major), ev=eventsOn(now);
  return head('Today','Up to 3 priorities')+waitingNote()+`<div class="grid"><div class="stack">
  <div class="card"><div class="row between"><h2>Today's priorities</h2><span class="pill">${major.length} of 3</span></div>${rows(major,'No priorities yet.')}
  <div class="row mt">${major.length<3?'<button class="btn" data-act="newTask" data-major="1">Add priority</button>':''}<button class="btn secondary" data-act="suggest">Suggest a plan</button></div></div>
  <div class="card"><h2>Smaller tasks <span class="muted small">optional</span></h2>${rows(small,'Nothing extra. That is fine.')}<button class="btn tiny mt" data-act="newTask" data-major="0">Add small task</button></div>
  ${ev.length?`<div class="card"><h2>On the calendar</h2>${ev.map(e=>eventRow(e,now)).join('')}</div>`:''}
  </div><div class="card"><h2>My day</h2>${data.routine.map(r=>`<div class="line"><div class="grow"><span class="tag">${esc(r.when)}</span><div>${esc(r.title)}</div><div class="muted small">${esc(r.note)}</div></div><button class="icon" data-act="editRoutine" data-id="${r.id}">Edit</button><button class="icon" data-act="delRoutine" data-id="${r.id}" aria-label="Delete">✕</button></div>`).join('')}<button class="btn tiny secondary mt" data-act="editRoutine">Add a block</button></div></div>`;
},
Planner(){
  const start=ui.week||(ui.week=monday(today())), w=data.weeks[start]||{focus:['','',''],note:''};
  const days=[...Array(7)].map((_,i)=>addDays(start,i));
  return head('Planner','Weekly · Sunday')+waitingNote()+`<div class="row between" style="margin-bottom:10px"><button class="btn tiny secondary" data-act="week" data-n="-7">‹ Earlier</button><div>Week of ${nice(start,{month:'long',day:'numeric',year:'numeric'})}</div><button class="btn tiny secondary" data-act="week" data-n="7">Later ›</button></div>
  <div class="grid"><div class="week">${days.map(d=>{const t=data.tasks.filter(x=>x.date===d).sort((a,b)=>b.major-a.major), ev=eventsOn(d);return `<div class="daycard ${d===today()?'today':''}"><div class="row between"><b style="font-weight:600">${nice(d,{weekday:'long',month:'short',day:'numeric'})}</b><button class="btn tiny secondary" data-act="newTask" data-date="${d}">+ Task</button></div>${ev.map(e=>`<div class="small" style="color:var(--gold)">◆ ${esc(e.name)}</div>`).join('')}${t.map(x=>taskRow(x)).join('')}</div>`}).join('')}</div>
  <div class="stack"><form class="card" id="weekForm"><h2>This week's focus</h2><p class="muted small">Up to three outcomes. The rest stays flexible.</p>${[0,1,2].map(i=>`<input class="field" name="f${i}" id="f_w${i}" aria-label="Outcome ${i+1}" placeholder="Outcome ${i+1}" value="${esc(w.focus[i])}">`).join('')}<label class="label" for="weekNote">Notes</label><textarea class="field" name="note" id="weekNote" rows="3">${esc(w.note)}</textarea><button class="btn">Save week</button></form>
  ${waiting().length?`<div class="card"><h2>Resting tasks</h2><p class="muted small">Keep, move, or let them go.</p>${rows(waiting(),'',true)}</div>`:''}
  <div class="card"><h2>Someday</h2>${rows(unscheduled(),'A place for ideas without a date.',true)}<button class="btn tiny mt" data-act="newTask" data-date="">Add</button></div></div></div>`;
},
Academic(){
  const tasks=data.tasks.filter(t=>t.cat==='Academic'&&!t.done);
  return head('Academic',"Master's thesis")+`<div class="grid"><div class="card"><h2>Anteproyecto · Bioethics Committee</h2><div class="row between"><span class="muted small">${data.thesisTarget?'Target: '+nice(data.thesisTarget,{month:'long',day:'numeric',year:'numeric'}):'Goal: submit in January 2027'}</span><button class="btn tiny secondary" data-act="thesisDate">Set target date</button></div>${stepList('thesis','Academic','No steps yet.',true)}<p class="muted small">“Plan” puts a step on a day. One focused session a week is enough when possible.</p></div>
  <div class="stack"><div class="card"><span class="tag">Separate project</span><h2>Scientific magazine</h2>${stepList('magazine','Academic','Add your first milestone.',true)}</div>
  <div class="card"><h2>Planned academic tasks</h2>${rows(tasks,'None planned.',true)}</div></div></div>`;
},
Financial(){
  const list=[...data.money.entries].sort((a,b)=>b.date.localeCompare(a.date));
  return head('Financial','Small, steady deposits')+`<div class="grid even">${Object.keys(FUNDS).map(fundCard).join('')}</div>
  <div class="card mt"><h2>History</h2>${list.length?list.slice(0,ui.allMoney?list.length:10).map(e=>`<div class="line"><div class="grow"><div class="row between"><span>${FUNDS[e.fund]} · ${kindLabel(e.fund,e.kind)}</span><b>${dollars(e.cents)}</b></div><div class="muted small">${nice(e.date,{month:'short',day:'numeric',year:'numeric'})}${e.note?' · '+esc(e.note):''}</div></div><button class="icon" data-act="editMoney" data-id="${e.id}">Edit</button><button class="icon" data-act="delMoney" data-id="${e.id}" aria-label="Delete">✕</button></div>`).join(''):'<div class="empty">What you record will appear here.</div>'}${list.length>10?`<button class="btn tiny secondary mt" data-act="allMoney">${ui.allMoney?'Show fewer':'Show all '+list.length}</button>`:''}</div>`;
},
Wellness(){
  const now=today(), w=data.wellbeing[now]||{}, m=now.slice(0,7);
  const sats=[];for(let i=1;i<=31;i++){const d=iso(new Date(+m.slice(0,4),+m.slice(5)-1,i));if(d.startsWith(m)&&parse(d).getDay()===6)sats.push(d)}
  const chip=(k,l,on,val='')=>`<button class="chip" data-act="well" data-k="${k}" data-v="${val}" aria-pressed="${!!on}">${l}</button>`;
  return head('Wellness','Stronger · healthier · energized')+`<div class="grid"><div class="stack"><div class="card"><h2>Today, only if you like</h2><h3>Last night's sleep</h3><div class="chips">${['Rested','Okay','Tired'].map(s=>chip('sleep',s,w.sleep===s,s)).join('')}</div><h3>Nutrition</h3><div class="chips">${chip('meal','Had a nourishing meal',w.meal)}</div><h3>Skincare</h3><div class="chips">${chip('am','Morning',w.am)}${chip('pm','Evening',w.pm)}</div></div>
  <div class="card"><h2>Saturday Pilates</h2><p class="muted small">Your one structured exercise goal. Tap the Saturdays you went.</p><div class="chips">${sats.map(d=>`<button class="chip" data-act="pilates" data-date="${d}" aria-pressed="${!!(data.wellbeing[d]||{}).pilates}">${nice(d,{month:'short',day:'numeric'})}</button>`).join('')}</div></div></div>
  <div class="card"><h2>My wellness anchors</h2>${data.anchors.map(a=>`<div class="line"><div class="grow">${esc(a.title)}</div><button class="icon" data-act="editAnchor" data-id="${a.id}">Edit</button><button class="icon" data-act="delAnchor" data-id="${a.id}" aria-label="Delete">✕</button></div>`).join('')}<button class="btn tiny secondary mt" data-act="editAnchor">Add an anchor</button></div></div>`;
},
Personal(){
  const dates=upcoming(100).filter(x=>x.e.type!=='Holiday').slice(0,6);
  return head('Personal','Faith · Motherhood · Enjoyment')+`<div class="grid"><div class="stack">
  <div class="card"><h2>Faith</h2><p class="muted small">Prayer, devotion, fasting, spiritual growth.</p>${stepList('faith','Personal','Add an intention when you wish.',true)}</div>
  <div class="card"><h2>Motherhood</h2><p class="muted small">Appointments, milestones, preparations and time together.</p>${stepList('motherhood','Personal','Add anything you want to remember.',true)}</div>
  <div class="card"><h2>Personal enjoyment</h2><p class="muted small">Friendships, reading, outings, beauty, time that feels like yours.</p>${stepList('enjoyment','Personal','What would you enjoy?',true)}</div></div>
  <div class="stack">${verseCard()}<div class="card"><h2>Dates, birthdays &amp; appointments</h2>${dates.length?dates.map(x=>eventRow(x.e,x.d)).join(''):'<div class="empty">None yet.</div>'}<button class="btn tiny mt" data-act="newEvent">Add</button></div></div></div>`;
},
Calendar(){
  const m=ui.calMonth||(ui.calMonth=today()<'2027-01-01'?'2027-01':today().slice(0,7));
  if(!ui.calDay||!ui.calDay.startsWith(m)) ui.calDay=today().startsWith(m)?today():m+'-01';
  const first=parse(m+'-01'), offset=(first.getDay()+6)%7, count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(), sel=ui.calDay;
  let cells=['M','T','W','T','F','S','S'].map(x=>`<b>${x}</b>`).join('')+'<span></span>'.repeat(offset);
  for(let i=1;i<=count;i++){const d=m+'-'+pad(i), has=eventsOn(d).length||data.tasks.some(t=>t.date===d&&!t.done);cells+=`<button class="cell ${has?'has':''} ${d===today()?'today':''} ${d===sel?'sel':''}" data-act="day" data-date="${d}" aria-label="${nice(d,{month:'long',day:'numeric'})}${has?', has items':''}">${i}<i></i></button>`}
  const ev=eventsOn(sel), month=[]; for(let i=1;i<=count;i++){const d=m+'-'+pad(i);eventsOn(d).forEach(e=>month.push(eventRow(e,d)))}
  return head('Calendar',monthName(m))+`<div class="grid"><div class="stack"><div class="card"><div class="row between" style="margin-bottom:10px"><button class="btn tiny secondary" data-act="month" data-n="-1">‹</button><h2 style="margin:0">${monthName(m)}</h2><button class="btn tiny secondary" data-act="month" data-n="1">›</button></div><div class="month">${cells}</div></div>
  <div class="card"><h2>${nice(sel,{weekday:'long',month:'long',day:'numeric'})}</h2>${ev.map(e=>eventRow(e,sel)).join('')}${data.tasks.filter(t=>t.date===sel).map(t=>taskRow(t)).join('')||(ev.length?'':'<div class="empty">Nothing on this day.</div>')}<div class="row mt"><button class="btn tiny" data-act="newEvent" data-date="${sel}">Add event</button><button class="btn tiny secondary" data-act="newTask" data-date="${sel}">Add task</button></div></div></div>
  <div class="card"><h2>This month</h2>${month.join('')||'<div class="empty">No dates entered.</div>'}<p class="muted small">U.S. and Panama observances are listed separately. Check official calendars for work holidays.</p></div></div>`;
},
Progress(){
  const m=ui.month||(ui.month=today().slice(0,7)), s=monthStats(m), n=data.months[m]||{improved:'',didnt:'',adjust:''};
  const sum=(f)=>s.money.filter(f).reduce((a,e)=>a+e.cents,0);
  const item=(a,b)=>`<div class="item row between"><span>${a}</span><b>${b}</b></div>`;
  const area=(k,l)=>`<label class="label" for="m_${k}">${l}</label><textarea class="field" name="${k}" id="m_${k}" rows="3">${esc(n[k])}</textarea>`;
  return head('Progress','Progress, not perfection')+`<div class="grid"><div class="stack">${wheel()}${tokenCard()}<div class="card"><h2>Your life at a glance</h2>${overview()}</div>
  <div class="card"><h2>Wins in ${monthName(m)}</h2>${CATS.map(c=>item(c+' tasks completed',s.by[c])).join('')}${item('Saved',dollars(sum(e=>e.kind==='in'&&SAVINGS.includes(e.fund))))}${item('Paid toward debt',dollars(sum(e=>e.kind==='in'&&e.fund==='debt')))}${item('Pilates sessions',s.pilates)}${item('Rested mornings noted',s.sleep)}${item('Days with a nourishing meal noted',s.meal)}${item('Skincare days noted',s.skin)}${s.tasks.length?`<h3>Completed</h3>${s.tasks.map(t=>`<div class="small item">✓ ${esc(t.title)}</div>`).join('')}`:''}</div></div>
  <form class="card" id="monthForm"><div class="row between"><button type="button" class="btn tiny secondary" data-act="editMonth" data-n="-1">‹</button><h2 style="margin:0">The Monthly Edit</h2><button type="button" class="btn tiny secondary" data-act="editMonth" data-n="1">›</button></div><p class="muted small" style="text-align:center">${monthName(m)} · optional, any day</p>${area('improved','What improved?')}${area('didnt','What didn’t work?')}${area('adjust','What do I want to adjust?')}<button class="btn">Save Monthly Edit</button></form></div>`;
}};

function footer(){
  return `<div class="row" style="justify-content:center"><button class="btn secondary tiny" data-act="export">Export backup</button><button class="btn secondary tiny" data-act="import">Import file</button><button class="btn secondary tiny" data-act="initials">My initials</button><button class="btn secondary tiny" data-act="reset">Reset data</button></div><p>Saved only on this device. It does not sync with other devices.<br>${data.lastBackup?'Last backup made '+nice(data.lastBackup,{month:'long',day:'numeric',year:'numeric'}):'No backup made yet.'}</p>`;
}
function render(){
  /* keep anything typed but not yet saved on this screen */
  const view=$('view'), keep={};
  if(view.dataset.tab===ui.tab+ui.week+ui.month) view.querySelectorAll('input[id]:not([type=checkbox]),textarea[id]').forEach(el=>{if(el.value!==el.defaultValue) keep[el.id]=el.value});
  $('todayDate').textContent=nice(today(),{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  $('avatar').textContent=data.initials||'✦';
  $('nav').innerHTML=TABS.map(t=>`<button data-act="tab" data-tab="${t}" class="${t===ui.tab?'active':''}" ${t===ui.tab?'aria-current="page"':''}>${t}</button>`).join('');
  view.innerHTML=screens[ui.tab]();
  view.dataset.tab=ui.tab+ui.week+ui.month;
  for(const [id,v] of Object.entries(keep)) if($(id)) $(id).value=v;
  $('footer').innerHTML=footer();
}

/* ---------- backup ---------- */
async function exportData(){
  const previous=data.lastBackup; data.lastBackup=today();
  const name=`dashboard-backup-${today()}.json`, text=JSON.stringify({app:'pd2027',kind:'backup',data},null,2);
  const file=new File([text],name,{type:'application/json'});
  /* On iPad the share sheet offers "Save to Files". Elsewhere, download. */
  if(navigator.maxTouchPoints>0&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file]});save('Backup shared. Check it is in Files.');return}
    catch(e){if(e.name==='AbortError'){data.lastBackup=previous;return}}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000); save('Backup downloaded.');
}
/* Adds personal starting details without removing anything already entered. */
function mergeStarting(extra){
  const has=k=>extra&&extra[k]!==undefined, inc=clean({version:2,...extra});
  const upsert=(into,list)=>list.forEach(x=>{const i=into.findIndex(y=>y.id===x.id);if(i<0)into.push(x)});
  if(has('events')) inc.events.forEach(e=>{const i=data.events.findIndex(y=>y.id===e.id);if(i<0)data.events.push(e);else if(!data.events[i].details)data.events[i]=e});
  if(has('routine')) data.routine=inc.routine;
  if(has('lists')) for(const k in data.lists) upsert(data.lists[k],inc.lists[k]);
  for(const k in inc.money.plans) if(!data.money.plans[k]) data.money.plans[k]=inc.money.plans[k];
  if(data.money.debtBase===null&&inc.money.debtHint!==null) data.money.debtHint=inc.money.debtHint;
  if(!data.initials) data.initials=inc.initials;
}
function importFile(file){
  const r=new FileReader();
  r.onload=()=>{
    let j; try{j=JSON.parse(r.result)}catch(e){toast('That file could not be read.');return}
    const body=j&&j.app==='pd2027'?j.data:j;
    if(!body||typeof body!=='object'||!(body.tasks||body.events||j.kind==='starting')){toast('That is not a dashboard file.');return}
    if(j.kind==='starting'){withUndo('Your starting details were added.',()=>mergeStarting(body));return}
    if(!confirm('Restore this backup? It replaces what is in the dashboard now.')) return;
    withUndo('Backup restored.',()=>{data=clean(body)});
  };
  r.onerror=()=>toast('That file could not be read.');
  r.readAsText(file);
}

/* ---------- actions ---------- */
const remove=(list,id,msg)=>withUndo(msg,()=>{const i=list.findIndex(x=>x.id===id);if(i>=0)list.splice(i,1)});
function simpleForm(list,id,title,fields,blank){
  const x=id?list.find(y=>y.id===id):blank;
  openForm(title,fields.map(([name,label])=>({name,label,value:x[name]})),v=>{
    if(!v.title) return 'Please type a name.';
    if(id) Object.assign(x,v); else list.push({id:uid(),...v}); save('Saved.');
  });
}
const actions={
  tab:b=>{ui.tab=b.dataset.tab;render();window.scrollTo(0,0);const on=document.querySelector('.nav .active');if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.offsetLeft-40},
  closeDlg:()=>$('dlg').close(),
  undo:()=>{if(!undoState)return;data=clean(JSON.parse(undoState));undoState=null;save('Undone.')},
  suggest:suggestToday, suggestMoves,
  newTask:b=>{const date=b.dataset.date??today();const major=b.dataset.major!=='0'&&canBeMajor(date)&&(b.dataset.major==='1');taskForm(null,{date,major})},
  editTask:b=>taskForm(b.dataset.id), moveTask:b=>moveForm(b.dataset.id),
  delTask:b=>remove(data.tasks,b.dataset.id,'Task deleted.'),
  toggleTask:b=>{const t=findTask(b.dataset.id);t.done=b.checked;t.doneOn=b.checked?today():'';linkedDone(t);save()},
  toggleStep:b=>{const s=listOf(b.dataset.list).find(x=>x.id===b.dataset.id);s.done=b.checked;s.doneOn=b.checked?today():'';data.tasks.filter(t=>t.link===s.id&&t.done!==s.done).forEach(t=>{t.done=s.done;t.doneOn=s.doneOn});save()},
  editStep:b=>stepForm(b.dataset.list,b.dataset.id),
  delStep:b=>remove(listOf(b.dataset.list),b.dataset.id,'Item deleted.'),
  planStep:b=>{const s=listOf(b.dataset.list).find(x=>x.id===b.dataset.id);taskForm(null,{title:s.title,cat:b.dataset.cat,major:canBeMajor(today()),link:s.id,due:s.due})},
  thesisDate:()=>openForm('Submission target',[{name:'d',label:'Date',type:'date',value:data.thesisTarget}],v=>{data.thesisTarget=v.d;save('Saved.')}),
  editRoutine:b=>simpleForm(data.routine,b.dataset.id,'Part of my day',[['when','When'],['title','What'],['note','Note (optional)']],{when:'',title:'',note:''}),
  delRoutine:b=>remove(data.routine,b.dataset.id,'Removed.'),
  editAnchor:b=>simpleForm(data.anchors,b.dataset.id,'Wellness anchor',[['title','Name']],{title:''}),
  delAnchor:b=>remove(data.anchors,b.dataset.id,'Removed.'),
  newEvent:b=>eventForm(null,b.dataset.date), editEvent:b=>eventForm(b.dataset.id),
  delEvent:b=>remove(data.events,b.dataset.id,'Event deleted.'),
  addMoney:b=>moneyForm(b.dataset.fund), editMoney:b=>moneyForm(null,b.dataset.id),
  delMoney:b=>remove(data.money.entries,b.dataset.id,'Entry deleted.'),
  fundSetup:b=>fundSetup(b.dataset.fund),
  allMoney:()=>{ui.allMoney=!ui.allMoney;render()},
  well:b=>{const d=today(),w=data.wellbeing[d]||(data.wellbeing[d]={}),k=b.dataset.k;w[k]=k==='sleep'?(w[k]===b.dataset.v?'':b.dataset.v):!w[k];save()},
  pilates:b=>{const d=b.dataset.date;if(d>today()){toast('That Saturday has not arrived yet.');return}const w=data.wellbeing[d]||(data.wellbeing[d]={});w.pilates=!w.pilates;save()},
  verse:verseForm,
  openDay:b=>{ui.calDay=b.dataset.date;ui.calMonth=b.dataset.date.slice(0,7);actions.tab({dataset:{tab:'Calendar'}})},
  habit:b=>{const d=b.dataset.date,id=b.dataset.id;if(d>today())return;const w=data.wellbeing[d]||(data.wellbeing[d]={});if(BUILT_IN.includes(id))w[id]=!w[id];else{w.habits=w.habits||{};if(w.habits[id])delete w.habits[id];else w.habits[id]=true}save()},
  editHabit:b=>simpleForm(data.habits,b.dataset.id,'Habit',[['title','Name']],{title:''}),
  delHabit:b=>remove(data.habits,b.dataset.id,'Habit removed.'),
  sleep:b=>{const w=data.wellbeing[today()]||(data.wellbeing[today()]={});w.hours=Math.max(0,Math.min(14,(w.hours||(+b.dataset.n>0?6.5:0))+ +b.dataset.n));save()},
  editReward:b=>{const r=data.rewards.find(x=>x.id===b.dataset.id);openForm(r?'Edit reward':'New reward',[{name:'title',label:'Your treat',value:r?r.title:''},{name:'cost',label:'Price in fichas',type:'number',value:r?r.cost:''}],v=>{const cost=Math.round(Number(v.cost));if(!v.title)return 'Please name your reward.';if(!(cost>0))return 'Choose a price, like 20.';if(r)Object.assign(r,{title:v.title,cost});else data.rewards.push({id:uid(),title:v.title,cost});save('Saved.')})},
  delReward:b=>remove(data.rewards,b.dataset.id,'Reward removed.'),
  redeem:b=>{const r=data.rewards.find(x=>x.id===b.dataset.id);if(!r||tokenBalance()<r.cost)return;withUndo('Enjoy it, you earned it ♡',()=>data.redeemed.push({id:uid(),title:r.title,cost:r.cost,date:today()}))},
  week:b=>{ui.week=addDays(ui.week,+b.dataset.n);render()},
  month:b=>{ui.calMonth=shiftMonth(ui.calMonth,+b.dataset.n);ui.calDay=null;render()},
  day:b=>{ui.calDay=b.dataset.date;render()},
  editMonth:b=>{ui.month=shiftMonth(ui.month,+b.dataset.n);render()},
  export:exportData,
  import:()=>$('importFile').click(),
  initials:()=>openForm('My initials',[{name:'i',label:'Shown in the top corner',value:data.initials}],v=>{data.initials=v.i.slice(0,3).toUpperCase();save('Saved.')}),
  reset:()=>{if(confirm('This erases everything saved in the dashboard on this device. Export a backup first. Continue?'))withUndo('Dashboard reset.',()=>{data=defaults()})}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&actions[b.dataset.act])actions[b.dataset.act](b)});
document.addEventListener('submit',e=>{
  const f=e.target;
  if(f.dataset.add){e.preventDefault();const v=f.elements.v.value.trim();if(!v)return;f.elements.v.value='';listOf(f.dataset.add).push({id:uid(),title:v,done:false,doneOn:'',due:''});save('Added.')}
  else if(f.id==='weekForm'){e.preventDefault();data.weeks[ui.week]={focus:[0,1,2].map(i=>f.elements['f'+i].value.trim()),note:f.elements.note.value};f.querySelectorAll('input,textarea').forEach(x=>x.defaultValue=x.value);save('Week saved.')}
  else if(f.id==='monthForm'){e.preventDefault();data.months[ui.month]={improved:f.elements.improved.value,didnt:f.elements.didnt.value,adjust:f.elements.adjust.value};f.querySelectorAll('textarea').forEach(x=>x.defaultValue=x.value);save('Monthly Edit saved.')}
});
$('importFile').addEventListener('change',e=>{const f=e.target.files[0];if(f)importFile(f);e.target.value=''});
/* Refresh when you come back to the app, so "today" is always today. */
let shownDay=today();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==shownDay){shownDay=today();ui.week=null;ui.month=null;if($('dlg').open)$('dlg').close();render()}});

data=load(); render();
if(loadProblem) toast('Saved data looked damaged. A copy was set aside; restore your latest backup.');
if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{});
if('serviceWorker' in navigator&&location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});
