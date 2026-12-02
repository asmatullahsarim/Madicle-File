const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');

const memory = new Map();
const localStorage = {getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value)),removeItem:key=>memory.delete(key)};
const app={innerHTML:'',addEventListener(){}};
const toast={textContent:'',className:''};
const form={addEventListener(){},focus(){}};
const document={querySelector:selector=>selector==='#app'?app:selector==='#toast'?toast:form,createElement:()=>({click(){},set href(v){},set download(v){}})};
const context={
  console,crypto:webcrypto,document,localStorage,window:{localStorage,crypto:webcrypto},navigator:{},location:{protocol:'http:'},
  setInterval(){return 1},clearInterval(){},setTimeout(){return 1},clearTimeout(){},
  btoa:value=>Buffer.from(value,'binary').toString('base64'),atob:value=>Buffer.from(value,'base64').toString('binary'),
  Notification:undefined,Intl,Date,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Blob,FileReader:undefined,
  FormData:class {constructor(form){this.values=form.values;}get(name){return this.values[name]??'';}},
};
vm.createContext(context);
const source=fs.readFileSync('app.js','utf8')+`\n;globalThis.__test={set:(s,k,salt)=>{state=s;vaultKey=k;vaultSalt=salt;},defaultState,deriveKey,encryptState,decryptEnvelope,render,setDoseStatus,undoDose,getState:()=>state,getHTML:()=>app.innerHTML};`;
const indexSource=fs.readFileSync('index.html','utf8');
const styleSource=fs.readFileSync('styles.css','utf8');
const workerSource=fs.readFileSync('service-worker.js','utf8');
assert.match(indexSource,/name="viewport" content="[^"]*width=device-width[^"]*interactive-widget=resizes-content/,'mobile viewport tracks device width and keyboard resizing');
assert.match(styleSource,/min-height:100dvh/,'app uses the current device viewport height');
assert.match(styleSource,/max-height:calc\(100dvh - env\(safe-area-inset-top\)\)/,'mobile modal fits the keyboard-adjusted screen height');
assert.match(workerSource,/sehatguard-shell-v3/,'new APK forces an updated offline app shell into cache');
assert.match(source,/window\.matchMedia\?\.\('\(min-width: 761px\) and \(pointer: fine\)'\)/,'mobile forms do not auto-open the keyboard on modal launch');
vm.runInContext(source+`\n;globalThis.__test.welcome=welcomeView;globalThis.__test.onboarding=onboardingView;globalThis.__test.setTab=(v)=>currentTab=v;globalThis.__test.setFamilySection=(v)=>familySection=v;globalThis.__test.setMedicineFilter=(v)=>medicineFilter=v;globalThis.__test.quickAdd=openQuickSheet;globalThis.__test.openModal=openModal;globalThis.__test.submitModal=submitModal;globalThis.__test.setRecordsSection=(v)=>recordsSection=v;globalThis.__test.setRecordsMode=(v)=>recordsMode=v;globalThis.__test.reconcileMissedDoses=reconcileMissedDoses;globalThis.__test.performanceSummary=performanceSummary;`,context);

(async()=>{
  const secret='qa-only-passphrase';
  const salt=webcrypto.getRandomValues(new Uint8Array(16));
  const key=await context.__test.deriveKey(secret,salt);
  const state=context.__test.defaultState('QA profile','Self');
  const profileId=state.activeProfileId;
  const medicine={id:'med-1',profileId,name:'QA medicine',dose:'1 tablet',times:['08:00'],quantity:'5',frequency:'Daily',archived:false};
  state.medicines.push(medicine);
  context.__test.set(state,key,salt);

  await context.__test.encryptState();
  const envelope=JSON.parse(localStorage.getItem('sehatguard.encrypted.v1'));
  assert.equal(envelope.version,1);
  assert.equal(JSON.stringify(envelope).includes('QA profile'),false,'vault ciphertext must not expose profile names');
  const opened=await context.__test.decryptEnvelope(envelope,secret);
  assert.equal(opened.state.profiles[0].name,'QA profile');
  await assert.rejects(()=>context.__test.decryptEnvelope(envelope,'wrong-passphrase'));

  await context.__test.setDoseStatus('med-1','08:00','taken');
  assert.equal(context.__test.getState().medicines[0].quantity,'4','taken dose decrements stock once');
  await context.__test.undoDose('med-1','08:00');
  assert.equal(context.__test.getState().medicines[0].quantity,'5','undo restores stock');
  await context.__test.setDoseStatus('med-1','08:00','later');
  assert.equal(context.__test.getState().doses.at(-1).status,'later');
  await context.__test.setDoseStatus('med-1','08:00','skipped');
  assert.equal(context.__test.getState().doses.at(-1).status,'skipped');

  context.__test.getState().readings.push({id:'read-1',profileId,type:'Blood sugar',value:'103',unit:'mg/dL',time:new Date().toISOString()});
  context.__test.render();
  assert.match(app.innerHTML,/theme-mint/,'default theme is applied');
  assert.match(app.innerHTML,/Next medicines/);
  assert.match(app.innerHTML,/Add a reading/);
  assert.match(app.innerHTML,/QA profile/);
  assert.equal(context.__test.getHTML().includes('undefined'),false);
  const religiousProfile=context.__test.defaultState('QA Muslim profile','Self','Islam');
  assert.equal(religiousProfile.profiles[0].religion,'Islam');
  context.__test.welcome(null);
  assert.match(app.innerHTML,/Continue with email/);
  assert.match(app.innerHTML,/Continue with Google/);
  assert.match(app.innerHTML,/Continue as guest/);
  context.__test.onboarding(null,'email');
  assert.match(app.innerHTML,/type="email"/);
  assert.match(app.innerHTML,/Password \/ vault passphrase/);
  assert.match(app.innerHTML,/Religion \(optional\)/);
  assert.match(app.innerHTML,/Prefer not to say \/ not selected/);
  context.__test.getState().settings.theme='lavender';
  context.__test.setTab('family');
  context.__test.set(context.__test.getState(),key,salt);
  context.__test.render();
  assert.match(app.innerHTML,/id="theme"/);
  assert.match(app.innerHTML,/option value="lavender" selected/);
  assert.match(app.innerHTML,/Family overview/);
  assert.match(app.innerHTML,/Emergency card aur SOS/);
  assert.match(app.innerHTML,/Caregiver handover/);
  context.__test.setFamilySection('vaccines');
  context.__test.render();
  assert.match(app.innerHTML,/Clinic-confirmed schedule/);
  context.__test.setFamilySection('growth');
  context.__test.render();
  assert.match(app.innerHTML,/Growth measurements/);
  context.__test.setFamilySection('doctor-summary');
  context.__test.render();
  assert.match(app.innerHTML,/Choose what to include/);
  context.__test.setFamilySection('');
  context.__test.setTab('medicines');
  context.__test.render();
  assert.match(app.innerHTML,/Today’s schedule/);
  context.__test.quickAdd();
  assert.match(app.innerHTML,/quick-sheet-grid/);
  context.__test.setTab('records');context.__test.setRecordsSection('vitals');context.__test.setRecordsMode('month');context.__test.render();
  assert.match(app.innerHTML,/data-record-mode/,'records expose daily, monthly and yearly filters');
  assert.match(app.innerHTML,/type="month" data-record-month/,'monthly records can be selected by month and year');
  context.__test.openModal('reading');
  assert.match(app.innerHTML,/datetime-local" value="\d{4}-\d\d-\d\dT\d\d:\d\d" required/,'reading form defaults date/time and requires a valid timestamp');
  const readingTime=new Date().toISOString().slice(0,16);
  await context.__test.submitModal({dataset:{kind:'reading'},values:{type:'Blood sugar',value:'120',unit:'mg/dL',readingTime}});
  assert.equal(context.__test.getState().readings.at(-1).value,'120','reading submit persists a typed value');
  assert.equal(new Date(context.__test.getState().readings.at(-1).time).getTime(),new Date(readingTime).getTime(),'reading submit persists the selected date/time');
  context.__test.openModal('document');
  assert.match(app.innerHTML,/accept="\.pdf,\.jpg,\.jpeg,\.png/,'report picker accepts files rather than directories');
  assert.match(app.innerHTML,/Doctor’s instructions/,'report form captures clinician guidance');
  await context.__test.submitModal({dataset:{kind:'document'},values:{title:'QA report',category:'Other',date:'2026-12-02',doctor:'Clinic',description:'Review result',instructions:'Follow up in one month',note:'',file:''}});
  assert.equal(context.__test.getState().documents.at(-1).description,'Review result','report description is persisted');
  context.__test.setRecordsSection('reports');context.__test.render();
  assert.match(app.innerHTML,/Review result/,'report list displays clinician description');
  assert.match(app.innerHTML,/Follow up in one month/,'report list displays clinician instructions');
  const missedMedicine={id:'med-missed',profileId,name:'Missed QA medicine',dose:'1 tablet',times:['00:00'],quantity:'2',frequency:'Daily',startDate:new Date().toISOString().slice(0,10),archived:false};
  context.__test.getState().medicines.push(missedMedicine);
  context.__test.reconcileMissedDoses();
  assert.ok(context.__test.getState().doses.some(d=>d.medId==='med-missed'&&d.status==='missed'),'overdue scheduled doses are recorded as missed');
  assert.equal(typeof context.__test.performanceSummary().pct,'number','dashboard performance summary calculates a percentage');
  console.log('PASS: AES-GCM vault round-trip and wrong-passphrase rejection');
  console.log('PASS: dose taken/skip/later actions, stock decrement, and undo');
  console.log('PASS: welcome, email entry, theme settings, and dashboard render smoke checks');
  console.log('PASS: family overview, vaccination, growth, doctor summary, medicine list, and quick-add render checks');
  console.log('PASS: record period selectors, dated readings, report file choices, clinician notes, missed-dose tracking, and adherence percentage');
  console.log('PASS: optional religion selection is available during profile setup and saved on the profile');
  console.log('PASS: device-width viewport, keyboard-aware forms, and offline shell cache refresh');
})().catch(error=>{console.error(error);process.exitCode=1;});
