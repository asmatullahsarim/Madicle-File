/* Life Care offline-first prototype. Sensitive records stay in one AES-GCM encrypted local vault. */
const DB_KEY = 'sehatguard.encrypted.v1';
const DB_NAME = 'sehatguard.encrypted.store';
const app = document.querySelector('#app');
const toastNode = document.querySelector('#toast');
let vaultKey = null;
let vaultSalt = null;
let passphrase = '';
let state = null;
let currentTab = 'today';
let familySection = '';
let recordsSection = 'vitals';
let recordsMode = 'month';
let recordsMonth = '';
let recordsDay = '';
let recordsYear = 0;
const navigationHistory=[];
let selectedMedicineId = '';
let searchQuery = '';
let medicineFilter = 'active';
let modal = null;
let toastTimer;
let cachedEnvelope = null;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const copy = {
  en: {
    today: 'Today', medicines: 'Medicines', records: 'Records', family: 'Family',
    greeting: 'Your family care, together', profile: 'Active profile', next: 'Next medicines',
    quick: 'Quick actions', quickSub: 'Keep today’s care up to date', reading: 'Add a reading',
    medicine: 'Add medicine', appointment: 'Add appointment', record: 'Save a record',
    recent: 'Recent readings', noDose: 'No medicines due yet', noReading: 'No readings yet',
    noMed: 'No medicines added', addFirst: 'Add your first item to get started.',
    privacy: 'Private by design', privacyText: 'Your health records are encrypted on this device. No account or server is used.',
    secure: 'Encrypted local vault', language: 'Language', export: 'Encrypted backup', import: 'Restore backup',
    newMember: 'Add family member', change: 'Switch profile', settings: 'Family settings',
    save: 'Save', cancel: 'Cancel', markTaken: 'Taken', taken: 'Taken', snooze: 'Later',
    print: 'Doctor summary', appName: 'Life Care', all: 'All records',
  },
  ur: {
    today: 'Aaj', medicines: 'Dawaiyan', records: 'Records', family: 'Family',
    greeting: 'Ghar ki sehat, ek jagah', profile: 'Maujooda profile', next: 'Agli dawaiyan',
    quick: 'Jaldi kaam', quickSub: 'Aaj ki dekh bhaal update karein', reading: 'Reading likhein',
    medicine: 'Dawai add karein', appointment: 'Appointment add karein', record: 'Record sambhalein',
    recent: 'Haal ki readings', noDose: 'Abhi koi dawai due nahi', noReading: 'Abhi readings nahi',
    noMed: 'Abhi dawaiyan add nahi ki', addFirst: 'Shuru karne ke liye pehli cheez add karein.',
    privacy: 'Privacy pehle', privacyText: 'Health records is device par encrypted hain. Account ya server nahi chahiye.',
    secure: 'Encrypted local vault', language: 'Zuban', export: 'Encrypted backup', import: 'Backup restore',
    newMember: 'Family member add karein', change: 'Profile badlein', settings: 'Family settings',
    save: 'Save karein', cancel: 'Wapas', markTaken: 'Le li', taken: 'Le li', snooze: 'Baad mein',
    print: 'Doctor summary', appName: 'Life Care', all: 'Tamam records',
  },
};
const languageChoices = [['auto','Device language (automatic)'],['en','English'],['ur','Roman Urdu'],['es','Español'],['fr','Français'],['ar','العربية'],['hi','हिन्दी'],['bn','বাংলা'],['zh','中文'],['pt','Português'],['ru','Русский'],['id','Bahasa Indonesia'],['de','Deutsch'],['tr','Türkçe'],['ja','日本語']];
const UI_TRANSLATIONS={
  es:{Today:'Hoy',Medicines:'Medicinas',Records:'Registros',Family:'Familia','Add a reading':'Añadir lectura','Add medicine':'Añadir medicamento','Add appointment':'Añadir cita','Save a record':'Guardar registro','Recent readings':'Lecturas recientes',Vitals:'Signos vitales',Reports:'Informes',Visits:'Visitas',Labs:'Análisis',Save:'Guardar',Cancel:'Cancelar',Back:'Volver',Open:'Abrir','View all':'Ver todo',Search:'Buscar',Type:'Tipo',Value:'Valor',Date:'Fecha','Date and time':'Fecha y hora',Month:'Mes',Year:'Año',Daily:'Diario','Doctor summary':'Resumen médico','Health performance':'Seguimiento de salud',Settings:'Ajustes',Language:'Idioma','App theme':'Tema de la aplicación','Lock vault':'Bloquear bóveda','Add report':'Añadir informe','Doctor’s description':'Descripción del médico','Doctor’s instructions':'Instrucciones del médico','Missed medicine record':'Dosis de medicamento omitida',Reading:'Lectura',Report:'Informe',Visit:'Visita',Medicine:'Medicamento',Weight:'Peso',Height:'Altura',Temperature:'Temperatura','Heart rate':'Frecuencia cardíaca','Blood pressure':'Presión arterial','Blood sugar':'Glucosa','Emergency contacts':'Contactos de emergencia','Profile type':'Tipo de perfil'},
  fr:{Today:'Aujourd’hui',Medicines:'Médicaments',Records:'Dossiers',Family:'Famille','Add a reading':'Ajouter une mesure','Add medicine':'Ajouter un médicament','Add appointment':'Ajouter un rendez-vous','Save a record':'Enregistrer un dossier','Recent readings':'Mesures récentes',Vitals:'Constantes',Reports:'Rapports',Visits:'Visites',Labs:'Analyses',Save:'Enregistrer',Cancel:'Annuler',Back:'Retour',Open:'Ouvrir','View all':'Tout voir',Search:'Rechercher',Type:'Type',Value:'Valeur',Date:'Date','Date and time':'Date et heure',Month:'Mois',Year:'Année',Daily:'Quotidien','Doctor summary':'Résumé médical','Health performance':'Suivi de santé',Settings:'Paramètres',Language:'Langue','App theme':'Thème de l’application','Lock vault':'Verrouiller le coffre','Add report':'Ajouter un rapport','Doctor’s description':'Description du médecin','Doctor’s instructions':'Instructions du médecin','Missed medicine record':'Dose de médicament manquée',Reading:'Mesure',Report:'Rapport',Visit:'Visite',Medicine:'Médicament',Weight:'Poids',Height:'Taille',Temperature:'Température','Heart rate':'Fréquence cardiaque','Blood pressure':'Tension artérielle','Blood sugar':'Glycémie','Emergency contacts':'Contacts d’urgence','Profile type':'Type de profil'},
  ar:{Today:'اليوم',Medicines:'الأدوية',Records:'السجلات',Family:'العائلة','Add a reading':'إضافة قراءة','Add medicine':'إضافة دواء','Add appointment':'إضافة موعد','Save a record':'حفظ سجل','Recent readings':'القراءات الأخيرة',Vitals:'القياسات الحيوية',Reports:'التقارير',Visits:'الزيارات',Labs:'التحاليل',Save:'حفظ',Cancel:'إلغاء',Back:'رجوع',Open:'فتح','View all':'عرض الكل',Search:'بحث',Type:'النوع',Value:'القيمة',Date:'التاريخ','Date and time':'التاريخ والوقت',Month:'الشهر',Year:'السنة',Daily:'يومي','Doctor summary':'ملخص الطبيب','Health performance':'متابعة الصحة',Settings:'الإعدادات',Language:'اللغة','App theme':'مظهر التطبيق','Lock vault':'قفل الخزنة','Add report':'إضافة تقرير','Doctor’s description':'وصف الطبيب','Doctor’s instructions':'تعليمات الطبيب','Missed medicine record':'جرعة دواء فائتة',Reading:'قراءة',Report:'تقرير',Visit:'زيارة',Medicine:'دواء',Weight:'الوزن',Height:'الطول',Temperature:'الحرارة','Heart rate':'معدل ضربات القلب','Blood pressure':'ضغط الدم','Blood sugar':'سكر الدم','Emergency contacts':'جهات اتصال الطوارئ','Profile type':'نوع الملف'},
  hi:{Today:'आज',Medicines:'दवाइयाँ',Records:'रिकॉर्ड',Family:'परिवार','Add a reading':'रीडिंग जोड़ें','Add medicine':'दवा जोड़ें','Add appointment':'अपॉइंटमेंट जोड़ें','Save a record':'रिकॉर्ड सहेजें','Recent readings':'हाल की रीडिंग',Vitals:'स्वास्थ्य माप',Reports:'रिपोर्ट',Visits:'मुलाक़ातें',Labs:'लैब',Save:'सहेजें',Cancel:'रद्द करें',Back:'वापस',Open:'खोलें','View all':'सभी देखें',Search:'खोजें',Type:'प्रकार',Value:'मान',Date:'तारीख','Date and time':'तारीख और समय',Month:'महीना',Year:'वर्ष',Daily:'रोज़ाना','Doctor summary':'डॉक्टर सारांश','Health performance':'स्वास्थ्य ट्रैकिंग',Settings:'सेटिंग्स',Language:'भाषा','App theme':'ऐप थीम','Lock vault':'वॉल्ट लॉक करें','Add report':'रिपोर्ट जोड़ें','Doctor’s description':'डॉक्टर का विवरण','Doctor’s instructions':'डॉक्टर के निर्देश','Missed medicine record':'दवा की खुराक छूटी',Reading:'रीडिंग',Report:'रिपोर्ट',Visit:'मुलाक़ात',Medicine:'दवा',Weight:'वज़न',Height:'लंबाई',Temperature:'तापमान','Heart rate':'हृदय गति','Blood pressure':'रक्तचाप','Blood sugar':'रक्त शर्करा','Emergency contacts':'आपातकालीन संपर्क','Profile type':'प्रोफ़ाइल प्रकार'},
  bn:{Today:'আজ',Medicines:'ওষুধ',Records:'রেকর্ড',Family:'পরিবার','Add a reading':'রিডিং যোগ করুন','Add medicine':'ওষুধ যোগ করুন','Add appointment':'অ্যাপয়েন্টমেন্ট যোগ করুন','Save a record':'রেকর্ড সংরক্ষণ করুন','Recent readings':'সাম্প্রতিক রিডিং',Vitals:'স্বাস্থ্য পরিমাপ',Reports:'রিপোর্ট',Visits:'সাক্ষাৎ',Labs:'ল্যাব',Save:'সংরক্ষণ',Cancel:'বাতিল',Back:'ফিরে যান',Open:'খুলুন','View all':'সব দেখুন',Search:'খুঁজুন',Type:'ধরন',Value:'মান',Date:'তারিখ','Date and time':'তারিখ ও সময়',Month:'মাস',Year:'বছর',Daily:'দৈনিক','Doctor summary':'ডাক্তারের সারাংশ','Health performance':'স্বাস্থ্য ট্র্যাকিং',Settings:'সেটিংস',Language:'ভাষা','App theme':'অ্যাপের থিম','Lock vault':'ভল্ট লক করুন','Add report':'রিপোর্ট যোগ করুন','Doctor’s description':'ডাক্তারের বিবরণ','Doctor’s instructions':'ডাক্তারের নির্দেশনা','Missed medicine record':'ওষুধের ডোজ বাদ গেছে',Reading:'রিডিং',Report:'রিপোর্ট',Visit:'সাক্ষাৎ',Medicine:'ওষুধ',Weight:'ওজন',Height:'উচ্চতা',Temperature:'তাপমাত্রা','Heart rate':'হৃদস্পন্দন','Blood pressure':'রক্তচাপ','Blood sugar':'রক্তে শর্করা','Emergency contacts':'জরুরি যোগাযোগ','Profile type':'প্রোফাইলের ধরন'},
  zh:{Today:'今天',Medicines:'药物',Records:'记录',Family:'家庭','Add a reading':'添加读数','Add medicine':'添加药物','Add appointment':'添加预约','Save a record':'保存记录','Recent readings':'最近读数',Vitals:'生命体征',Reports:'报告',Visits:'就诊',Labs:'化验',Save:'保存',Cancel:'取消',Back:'返回',Open:'打开','View all':'查看全部',Search:'搜索',Type:'类型',Value:'数值',Date:'日期','Date and time':'日期和时间',Month:'月份',Year:'年份',Daily:'每日','Doctor summary':'医生摘要','Health performance':'健康记录趋势',Settings:'设置',Language:'语言','App theme':'应用主题','Lock vault':'锁定保险库','Add report':'添加报告','Doctor’s description':'医生描述','Doctor’s instructions':'医生说明','Missed medicine record':'漏服药物记录',Reading:'读数',Report:'报告',Visit:'就诊',Medicine:'药物',Weight:'体重',Height:'身高',Temperature:'体温','Heart rate':'心率','Blood pressure':'血压','Blood sugar':'血糖','Emergency contacts':'紧急联系人','Profile type':'档案类型'},
  pt:{Today:'Hoje',Medicines:'Medicamentos',Records:'Registros',Family:'Família','Add a reading':'Adicionar medição','Add medicine':'Adicionar medicamento','Add appointment':'Adicionar consulta','Save a record':'Salvar registro','Recent readings':'Medições recentes',Vitals:'Sinais vitais',Reports:'Relatórios',Visits:'Consultas',Labs:'Exames',Save:'Salvar',Cancel:'Cancelar',Back:'Voltar',Open:'Abrir','View all':'Ver tudo',Search:'Pesquisar',Type:'Tipo',Value:'Valor',Date:'Data','Date and time':'Data e hora',Month:'Mês',Year:'Ano',Daily:'Diário','Doctor summary':'Resumo médico','Health performance':'Acompanhamento de saúde',Settings:'Configurações',Language:'Idioma','App theme':'Tema do aplicativo','Lock vault':'Bloquear cofre','Add report':'Adicionar relatório','Doctor’s description':'Descrição do médico','Doctor’s instructions':'Orientações médicas','Missed medicine record':'Dose de medicamento perdida',Reading:'Medição',Report:'Relatório',Visit:'Consulta',Medicine:'Medicamento',Weight:'Peso',Height:'Altura',Temperature:'Temperatura','Heart rate':'Frequência cardíaca','Blood pressure':'Pressão arterial','Blood sugar':'Glicemia','Emergency contacts':'Contatos de emergência','Profile type':'Tipo de perfil'},
  ru:{Today:'Сегодня',Medicines:'Лекарства',Records:'Записи',Family:'Семья','Add a reading':'Добавить измерение','Add medicine':'Добавить лекарство','Add appointment':'Добавить приём','Save a record':'Сохранить запись','Recent readings':'Последние измерения',Vitals:'Показатели',Reports:'Отчёты',Visits:'Посещения',Labs:'Анализы',Save:'Сохранить',Cancel:'Отмена',Back:'Назад',Open:'Открыть','View all':'Показать все',Search:'Поиск',Type:'Тип',Value:'Значение',Date:'Дата','Date and time':'Дата и время',Month:'Месяц',Year:'Год',Daily:'Ежедневно','Doctor summary':'Сводка для врача','Health performance':'Контроль здоровья',Settings:'Настройки',Language:'Язык','App theme':'Тема приложения','Lock vault':'Заблокировать хранилище','Add report':'Добавить отчёт','Doctor’s description':'Описание врача','Doctor’s instructions':'Рекомендации врача','Missed medicine record':'Пропущен приём лекарства',Reading:'Измерение',Report:'Отчёт',Visit:'Посещение',Medicine:'Лекарство',Weight:'Вес',Height:'Рост',Temperature:'Температура','Heart rate':'Пульс','Blood pressure':'Давление','Blood sugar':'Сахар в крови','Emergency contacts':'Экстренные контакты','Profile type':'Тип профиля'},
  id:{Today:'Hari ini',Medicines:'Obat',Records:'Catatan',Family:'Keluarga','Add a reading':'Tambah hasil ukur','Add medicine':'Tambah obat','Add appointment':'Tambah janji temu','Save a record':'Simpan catatan','Recent readings':'Hasil ukur terbaru',Vitals:'Tanda vital',Reports:'Laporan',Visits:'Kunjungan',Labs:'Laboratorium',Save:'Simpan',Cancel:'Batal',Back:'Kembali',Open:'Buka','View all':'Lihat semua',Search:'Cari',Type:'Jenis',Value:'Nilai',Date:'Tanggal','Date and time':'Tanggal dan waktu',Month:'Bulan',Year:'Tahun',Daily:'Harian','Doctor summary':'Ringkasan dokter','Health performance':'Pelacakan kesehatan',Settings:'Pengaturan',Language:'Bahasa','App theme':'Tema aplikasi','Lock vault':'Kunci brankas','Add report':'Tambah laporan','Doctor’s description':'Deskripsi dokter','Doctor’s instructions':'Instruksi dokter','Missed medicine record':'Dosis obat terlewat',Reading:'Hasil ukur',Report:'Laporan',Visit:'Kunjungan',Medicine:'Obat',Weight:'Berat badan',Height:'Tinggi badan',Temperature:'Suhu','Heart rate':'Denyut jantung','Blood pressure':'Tekanan darah','Blood sugar':'Gula darah','Emergency contacts':'Kontak darurat','Profile type':'Jenis profil'},
  de:{Today:'Heute',Medicines:'Medikamente',Records:'Einträge',Family:'Familie','Add a reading':'Messwert hinzufügen','Add medicine':'Medikament hinzufügen','Add appointment':'Termin hinzufügen','Save a record':'Eintrag speichern','Recent readings':'Letzte Messwerte',Vitals:'Vitalwerte',Reports:'Berichte',Visits:'Besuche',Labs:'Labor',Save:'Speichern',Cancel:'Abbrechen',Back:'Zurück',Open:'Öffnen','View all':'Alle anzeigen',Search:'Suchen',Type:'Typ',Value:'Wert',Date:'Datum','Date and time':'Datum und Uhrzeit',Month:'Monat',Year:'Jahr',Daily:'Täglich','Doctor summary':'Arztübersicht','Health performance':'Gesundheitsverlauf',Settings:'Einstellungen',Language:'Sprache','App theme':'App-Design','Lock vault':'Tresor sperren','Add report':'Bericht hinzufügen','Doctor’s description':'Ärztliche Beschreibung','Doctor’s instructions':'Ärztliche Hinweise','Missed medicine record':'Medikamenteneinnahme verpasst',Reading:'Messwert',Report:'Bericht',Visit:'Besuch',Medicine:'Medikament',Weight:'Gewicht',Height:'Größe',Temperature:'Temperatur','Heart rate':'Herzfrequenz','Blood pressure':'Blutdruck','Blood sugar':'Blutzucker','Emergency contacts':'Notfallkontakte','Profile type':'Profiltyp'},
  tr:{Today:'Bugün',Medicines:'İlaçlar',Records:'Kayıtlar',Family:'Aile','Add a reading':'Ölçüm ekle','Add medicine':'İlaç ekle','Add appointment':'Randevu ekle','Save a record':'Kaydı kaydet','Recent readings':'Son ölçümler',Vitals:'Sağlık ölçümleri',Reports:'Raporlar',Visits:'Ziyaretler',Labs:'Laboratuvar',Save:'Kaydet',Cancel:'İptal',Back:'Geri',Open:'Aç','View all':'Tümünü gör',Search:'Ara',Type:'Tür',Value:'Değer',Date:'Tarih','Date and time':'Tarih ve saat',Month:'Ay',Year:'Yıl',Daily:'Günlük','Doctor summary':'Doktor özeti','Health performance':'Sağlık takibi',Settings:'Ayarlar',Language:'Dil','App theme':'Uygulama teması','Lock vault':'Kasayı kilitle','Add report':'Rapor ekle','Doctor’s description':'Doktor açıklaması','Doctor’s instructions':'Doktor talimatları','Missed medicine record':'İlaç dozu kaçırıldı',Reading:'Ölçüm',Report:'Rapor',Visit:'Ziyaret',Medicine:'İlaç',Weight:'Kilo',Height:'Boy',Temperature:'Sıcaklık','Heart rate':'Kalp atış hızı','Blood pressure':'Kan basıncı','Blood sugar':'Kan şekeri','Emergency contacts':'Acil durum kişileri','Profile type':'Profil türü'},
  ja:{Today:'今日',Medicines:'薬',Records:'記録',Family:'家族','Add a reading':'測定値を追加','Add medicine':'薬を追加','Add appointment':'予約を追加','Save a record':'記録を保存','Recent readings':'最近の測定値',Vitals:'バイタル',Reports:'レポート',Visits:'診察',Labs:'検査',Save:'保存',Cancel:'キャンセル',Back:'戻る',Open:'開く','View all':'すべて表示',Search:'検索',Type:'種類',Value:'値',Date:'日付','Date and time':'日時',Month:'月',Year:'年',Daily:'毎日','Doctor summary':'医師向け概要','Health performance':'健康記録の推移',Settings:'設定',Language:'言語','App theme':'アプリのテーマ','Lock vault':'保管庫をロック','Add report':'レポートを追加','Doctor’s description':'医師の説明','Doctor’s instructions':'医師の指示','Missed medicine record':'服薬忘れの記録',Reading:'測定値',Report:'レポート',Visit:'診察',Medicine:'薬',Weight:'体重',Height:'身長',Temperature:'体温','Heart rate':'心拍数','Blood pressure':'血圧','Blood sugar':'血糖値','Emergency contacts':'緊急連絡先','Profile type':'プロフィールの種類'}
};
const UR_TRANSLATIONS={Today:'Aaj',Medicines:'Dawaiyan',Records:'Records',Family:'Family','Add a reading':'Reading likhein','Add medicine':'Dawai add karein','Add appointment':'Appointment add karein','Save a record':'Record save karein','Recent readings':'Haal ki readings',Vitals:'Sehat readings',Reports:'Reports',Visits:'Visits',Labs:'Labs',Save:'Save karein',Cancel:'Wapas',Back:'Peechay',Open:'Kholein','View all':'Sab dekhein',Search:'Talash karein',Type:'Qisam',Value:'Value',Date:'Tareekh','Date and time':'Tareekh aur waqt',Month:'Mahina',Year:'Saal',Daily:'Rozana','Doctor summary':'Doctor ka khulasa','Health performance':'Sehat ki performance',Settings:'Settings',Language:'Zuban','App theme':'App ka theme','Lock vault':'Vault lock karein','Add report':'Report add karein','Doctor’s description':'Doctor ki tafseel','Doctor’s instructions':'Doctor ki hidayat','Missed medicine record':'Dawai ki dose miss hui',Reading:'Reading',Report:'Report',Visit:'Mulaqat',Medicine:'Dawai',Weight:'Wazan',Height:'Qad',Temperature:'Hararat','Heart rate':'Dil ki dharkan','Blood pressure':'Blood pressure','Blood sugar':'Blood sugar','Emergency contacts':'Emergency contacts','Profile type':'Profile ki qisam'};
let startupLanguage='auto';
try { startupLanguage=window.localStorage.getItem('lifecare.language')||'auto'; } catch {}
function rememberLanguage(value) {
  startupLanguage=value;
  try { window.localStorage.setItem('lifecare.language',value); } catch {}
}
function languageOptions(selected) {
  return languageChoices.map(([code,name])=>`<option value="${code}" ${selected===code?'selected':''}>${name}</option>`).join('');
}
function resolvedLanguage() {
  const selected=state?.settings?.lang||startupLanguage;
  if(selected!=='auto') return selected;
  const devices=[...(navigator.languages||[]),navigator.language||'en'].map(x=>x.toLowerCase().split('-')[0]);
  return devices.find(code=>code==='ur'||code==='en'||UI_TRANSLATIONS[code])||'en';
}
function intlLocale() {
  const lang=resolvedLanguage();
  return ({ur:'ur-PK',zh:'zh-CN',en:'en-US',pt:'pt-BR'})[lang]||lang;
}
const t = key => ((copy[resolvedLanguage()]||copy.en)[key] || copy.en[key] || key);
function localizeAppMarkup() {
  const lang=resolvedLanguage(),dictionary=UI_TRANSLATIONS[lang]||(lang==='ur'?UR_TRANSLATIONS:null);
  if(app?.setAttribute){app.setAttribute('lang',lang);app.setAttribute('dir',lang==='ar'?'rtl':'ltr');}
  if(!dictionary||!document.createTreeWalker||typeof NodeFilter==='undefined'||!app.querySelectorAll)return;
  const walker=document.createTreeWalker(app,NodeFilter.SHOW_TEXT);let node;
  while((node=walker.nextNode())) {const raw=node.nodeValue,trimmed=raw.trim();if(dictionary[trimmed])node.nodeValue=raw.replace(trimmed,dictionary[trimmed]);}
  for(const el of app.querySelectorAll('input,textarea,button,a,label,option,[title],[aria-label]')) {
    if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.textContent.trim();
    for(const attr of ['placeholder','title','aria-label']){const value=el.getAttribute(attr);if(value&&dictionary[value])el.setAttribute(attr,dictionary[value]);}
  }
}
function storedEnvelope() { if(cachedEnvelope)return cachedEnvelope;try { return JSON.parse(localStorage.getItem(DB_KEY)||'null'); } catch { return null; } }
function openVaultDatabase() {
  if(typeof indexedDB==='undefined') return Promise.reject(new Error('IndexedDB unavailable'));
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(DB_NAME,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('vault');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('IndexedDB open failed'));
  });
}
async function persistEnvelope(envelope) {
  try {
    const db=await openVaultDatabase();
    await new Promise((resolve,reject)=>{const tx=db.transaction('vault','readwrite');tx.objectStore('vault').put(envelope,DB_KEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('IndexedDB write aborted'));});
    db.close();cachedEnvelope=envelope;
    try{localStorage.removeItem(DB_KEY);}catch{}
    return true;
  } catch(error) {
    if(envelope.guestKey) throw error;
    try{localStorage.setItem(DB_KEY,JSON.stringify(envelope));cachedEnvelope=envelope;return true;}catch(storageError){throw storageError||error;}
  }
}
async function loadEnvelope() {
  try {
    const db=await openVaultDatabase();
    const saved=await new Promise((resolve,reject)=>{const tx=db.transaction('vault','readonly'),request=tx.objectStore('vault').get(DB_KEY);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
    db.close();
    if(saved){cachedEnvelope=saved;return saved;}
  } catch{}
  const legacy=storedEnvelope();
  if(legacy) { try { await persistEnvelope(legacy); } catch {} }
  return legacy;
}
const uid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
const active = () => state?.profiles?.find(p => p.id === state.activeProfileId) || state?.profiles?.[0];
function religionOptions(selected='') {
  const choices=['Islam','Christianity','Hinduism','Sikhism','Buddhism','Judaism','Other'];
  return `<option value="">Prefer not to say / not selected</option>${choices.map(x=>`<option value="${x}" ${selected===x?'selected':''}>${x}</option>`).join('')}`;
}
const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const localDateTimeValue = (date = new Date()) => `${localDate(date)}T${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtTime = value => {
  if (!value) return '';
  const [h,m] = value.split(':').map(Number);
  return new Intl.DateTimeFormat(intlLocale(),{hour:'numeric',minute:'2-digit'}).format(new Date(2000,0,1,h,m));
};
const todayDoses = () => (state?.medicines || []).filter(m => m.profileId === active()?.id && !m.archived && (!m.startDate||m.startDate<=localDate()) && (!m.endDate||m.endDate>=localDate()))
  .flatMap(m => (m.times || []).map(time => ({medicine:m,time,doseDate:localDate(),action:findDose(m.id,time)})))
  .sort((a,b)=>a.time.localeCompare(b.time));
const findDose = (medId,time) => state.doses.find(d => d.profileId === active()?.id && d.medId === medId && d.date === localDate() && d.time === time);
function reconcileMissedDoses() {
  if(!state||!active()) return 0;
  const now=new Date(),today=localDate(now),start=new Date(now);start.setDate(start.getDate()-6);
  let added=0;
  for(const med of state.medicines.filter(x=>x.profileId===active().id&&!x.archived)) {
    const first=med.startDate?(med.startDate>localDate(start)?med.startDate:localDate(start)):today;
    const last=med.endDate&&med.endDate<today?med.endDate:today;
    for(let cursor=new Date(`${first}T12:00:00`);localDate(cursor)<=last;cursor.setDate(cursor.getDate()+1)) {
      const date=localDate(cursor);
      for(const time of med.times||[]) {
        if(date===today&&time>`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`) continue;
        if(state.doses.some(d=>d.profileId===active().id&&d.medId===med.id&&d.date===date&&d.time===time)) continue;
        state.doses.push({id:uid(),profileId:active().id,medId:med.id,date,time,status:'missed',recordedAt:now.toISOString(),recordedBy:active().name});added++;
      }
    }
  }
  if(added) saveState();
  return added;
}
function performanceSummary() {
  const now=new Date(),today=localDate(now),weekStart=new Date(now);weekStart.setDate(weekStart.getDate()-6);
  const meds=state.medicines.filter(m=>m.profileId===active().id&&!m.archived);
  const days=[];let scheduled=0,taken=0;
  for(let i=0;i<7;i++) {
    const day=new Date(weekStart);day.setDate(weekStart.getDate()+i);const date=localDate(day);let due=0,done=0;
    if(date<=today) for(const med of meds) {
      if((med.startDate&&date<med.startDate)||(med.endDate&&date>med.endDate))continue;
      for(const time of med.times||[]) {
        if(date===today&&time>`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`)continue;
        due++;const record=state.doses.find(d=>d.profileId===active().id&&d.medId===med.id&&d.date===date&&d.time===time);
        if(record?.status==='taken')done++;
      }
    }
    scheduled+=due;taken+=done;days.push({date,due,done,pct:due?Math.round(done/due*100):null});
  }
  return {days,scheduled,taken,pct:scheduled?Math.round(taken/scheduled*100):null};
}
function toast(message) {
  toastNode.textContent = message;
  toastNode.className = 'toast show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toastNode.className='toast',2800);
}
function toBase64(bytes) {
  let binary=''; for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}
function fromBase64(value) {
  const binary=atob(value); const bytes=new Uint8Array(binary.length);
  for (let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i);
  return bytes;
}
async function deriveKey(secret,salt) {
  const material = await crypto.subtle.importKey('raw',encoder.encode(secret),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:210000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function encryptState() {
  if (!state || !vaultKey || !vaultSalt) return;
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},vaultKey,encoder.encode(JSON.stringify(state)));
  await persistEnvelope({version:1,...(state.settings.guest?{guestKey:vaultKey}:{}),salt:toBase64(vaultSalt),iv:toBase64(iv),ciphertext:toBase64(new Uint8Array(ciphertext))});
}
const drivePlugin=()=>window.Capacitor?.Plugins?.DriveSync;
let driveAuthorized=false;
let driveQueue=Promise.resolve();
let driveTimer;
function drivePortable(envelope) {
  return JSON.stringify({app:'SehatGuard',version:1,createdAt:new Date().toISOString(),encryptedVault:envelope});
}
function queueDriveSync(immediate=false) {
  if(!state?.settings?.driveSync) return;
  clearTimeout(driveTimer);
  const sync=()=>{
    driveQueue=driveQueue.then(async()=>{
      const envelope=storedEnvelope();
      const plugin=drivePlugin();
      if(!plugin||!state?.settings?.driveSync||!envelope||envelope.guestKey) return;
      await plugin.connect({silent:true});
      await plugin.upload({backup:drivePortable(envelope)});
      driveAuthorized=true;
      toast('Encrypted backup saved to Google Drive.');
    }).catch(()=>{
      driveAuthorized=false;
      toast('Saved on this device. Open Settings and reconnect Drive to sync.');
    });
  };
  if(immediate) sync();
  else driveTimer=setTimeout(sync,1200);
}
async function connectDrive({restoreOnly=false}={}) {
  const plugin=drivePlugin();
  if(!plugin) return toast('Google Drive sync is available in the Android app.');
  try {
    await plugin.connect();
    driveAuthorized=true;
    if(restoreOnly||!state) {
      const {backup}=await plugin.latest();
      if(!backup) return toast('No Life Care backup was found in this Google account.');
      await restore(new Blob([backup]));
      return;
    }
    if(state.settings.guest) {
      const secret=window.prompt('Create a passphrase to encrypt your Google Drive backups. Keep it for restoring on another phone.');
      if(!secret||secret.length<8) return toast('Use at least 8 characters for Drive backup.');
      if(window.prompt('Confirm the backup passphrase')!==secret) return toast('The passphrases did not match.');
      const salt=crypto.getRandomValues(new Uint8Array(16));
      const key=await deriveKey(secret,salt);
      const before={key:vaultKey,salt:vaultSalt,secret:passphrase};
      vaultKey=key;vaultSalt=salt;passphrase=secret;
      delete state.settings.guest;
      state.settings.driveSync=true;
      if(!await saveState()) {
        vaultKey=before.key;vaultSalt=before.salt;passphrase=before.secret;
        state.settings.guest=true;delete state.settings.driveSync;
        return;
      }
    } else {
      state.settings.driveSync=true;
      if(!await saveState()) return;
    }
    modal=null;
    render();
    queueDriveSync(true);
  } catch {
    toast('Google Drive could not connect. Check the account and app authorization.');
  }
}
let saveQueue=Promise.resolve();
function saveState() {
  saveQueue=saveQueue.then(encryptState).then(()=>{queueDriveSync();return true;}).catch(error=>{ console.error(error); toast('Save nahi ho saka. Attachment chhoti karein ya device storage check karein.'); return false; });
  return saveQueue;
}
async function decryptEnvelope(envelope,secret) {
  const salt=fromBase64(envelope.salt);
  const key=await deriveKey(secret,salt);
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromBase64(envelope.iv)},key,fromBase64(envelope.ciphertext));
  return {state:JSON.parse(decoder.decode(clear)),key,salt};
}
function defaultState(profileName,relation,religion='') {
  const id=uid();
  return {
    profiles:[{id,name:profileName,relation:relation||'Self',religion:religion||'',createdAt:new Date().toISOString(),bloodGroup:'',allergies:'',conditions:'',emergencyContacts:[]}],
    activeProfileId:id, medicines:[], doses:[], readings:[], appointments:[], documents:[], vaccines:[],growth:[],expenses:[],privateItems:[],careNotes:[],symptoms:[],water:[],
    settings:{lang:'auto',simpleMode:false,quietHours:false},
  };
}
const deviceUnlockPlugin=()=>window.Capacitor?.Plugins?.DeviceUnlock;
let deviceAuthBusy=false;
function syncDeviceUnlockButtons() {
  const plugin=deviceUnlockPlugin();
  if(!plugin) return;
  const buttons=[...document.querySelectorAll('[data-device-unlock]')];
  if(!buttons.length) return;
  void plugin.status().then(status=>{
    for(const button of buttons) {
      const setup=button.dataset.deviceUnlock==='settings';
      button.hidden=setup&&state?.settings.guest?true:setup?!status.available&&!status.enabled:!status.enabled;
      if(setup) {
        button.dataset.enabled=String(status.enabled);
        button.textContent=status.enabled?'Disable device unlock':'Enable fingerprint or screen lock';
      }
    }
  }).catch(()=>{});
}
async function handleDeviceUnlock(button) {
  const plugin=deviceUnlockPlugin();
  if(!plugin || deviceAuthBusy) return;
  deviceAuthBusy=true;
  button.disabled=true;
  try {
    if(button.dataset.deviceUnlock==='settings') {
      if(!state || !passphrase) return;
      if(button.dataset.enabled==='true') await plugin.disable();
      else await plugin.enable({secret:passphrase});
      syncDeviceUnlockButtons();
      return;
    }
    const envelope=storedEnvelope();
    if(!envelope || state) return;
    const {secret}=await plugin.unlock();
    const unlocked=await decryptEnvelope(envelope,secret);
    if(state || storedEnvelope()?.ciphertext!==envelope.ciphertext) return;
    state=unlocked.state;
    vaultKey=unlocked.key;
    vaultSalt=unlocked.salt;
    passphrase=secret;
    render();
  } catch {
    toast('Device unlock did not complete. You can use your vault passphrase.');
  } finally {
    deviceAuthBusy=false;
    button.disabled=false;
  }
}
const deviceUnlockButton='<button type="button" class="primary-button" data-device-unlock="unlock" hidden>Unlock with fingerprint or screen lock</button>';
function welcomeView(existing) {
  app.innerHTML=`<section class="welcome-screen"><div class="welcome-card">
    <div class="welcome-brand"><div class="brand-mark">+</div><div><h1>Life Care</h1><p>Family health, kept private</p></div></div>
    <div class="welcome-copy"><p class="eyebrow">Your family’s health, in one place</p><h2>Care starts with a simple record.</h2><p>Keep medicines, readings and important files together on this device.</p></div>
    <label class="field"><span>Language</span><select id="startup-language">${languageOptions(startupLanguage)}</select></label><div class="auth-options">${existing?deviceUnlockButton:''}
      <button class="primary-button auth-button" data-auth="email">Continue with email</button>
      <button class="google-button auth-button" data-auth="google"><span class="google-mark" aria-hidden="true">G</span>Continue with Google</button>
      <div class="auth-divider"><span>or</span></div>
      <button class="guest-button auth-button" data-auth="guest">Continue as guest</button>
    </div>
    <p class="privacy-hint"><span aria-hidden="true">🔒</span> Your health data stays encrypted on this device in this preview.</p>
    ${existing?'<p class="existing-vault-note">This device already has a vault. Choose guest or email to unlock it.</p>':''}
  </div></section>`;
  localizeAppMarkup();
  syncDeviceUnlockButtons();
}
async function openGuest(envelope) {
  const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromBase64(envelope.iv)},envelope.guestKey,fromBase64(envelope.ciphertext));
  state=JSON.parse(decoder.decode(clear));
  vaultKey=envelope.guestKey;
  vaultSalt=fromBase64(envelope.salt);
  render();
}
function guestNameView() {
  app.innerHTML=`<section class="lock-screen"><div class="lock-card"><button class="back-link" data-auth="back">← Back</button><h2>Welcome to Life Care</h2><form id="guest-name-form" class="form"><label class="field full">Your name<input name="name" required maxlength="50" autocomplete="name"></label><label class="field full">Religion (optional)<select name="religion">${religionOptions()}</select></label><div class="form-actions"><button class="primary-button">Continue</button></div></form></div></section>`;
  document.querySelector('#guest-name-form').addEventListener('submit',async e=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    const name=String(data.get('name')||'').trim();
    if(!name||storedEnvelope()||deviceAuthBusy) return;
    deviceAuthBusy=true;
    try {
      vaultKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
      vaultSalt=crypto.getRandomValues(new Uint8Array(16));
      state=defaultState(name,'Self',String(data.get('religion')||''));
      state.settings.lang=startupLanguage;
      state.settings.guest=true;
      await encryptState();
      render();
    } catch {
      state=null; vaultKey=null; vaultSalt=null;
      toast('Guest storage is unavailable on this device.');
    } finally { deviceAuthBusy=false; }
  });
}
function onboardingView(existing, mode='guest') {
  const emailMode=mode==='email';
  app.innerHTML=`<section class="lock-screen"><div class="lock-card">
    <div class="brand"><div class="brand-mark">+</div><div><h1>Life Care</h1><p>Family health, kept private</p></div></div>
    <button class="back-link" type="button" data-auth="back">← Back to sign-in options</button>
    ${existing?deviceUnlockButton:''}<h2 style="margin:18px 0 6px">${existing?'Unlock your health vault':emailMode?'Create your email profile':'Create your guest profile'}</h2>
    <p>${existing?(emailMode?'Enter the email and vault password saved on this device.':'Enter the passphrase you chose on this device.'):emailMode?'Your email is saved only inside this device’s encrypted vault. This preview does not use a remote account server.':'Continue without an account. Your private vault will stay on this device.'}</p>
    <form id="vault-form" class="form">
      ${emailMode?`<div class="field full"><label for="email">Email address</label><input id="email" name="email" type="email" required autocomplete="email" maxlength="120" placeholder="you@example.com" /></div>`:''}
      ${existing?'':`<div class="field full"><label for="owner">Your name</label><input id="owner" name="owner" required autocomplete="name" maxlength="50" placeholder="For example, Ammi" /></div>
      <div class="field"><label for="religion">Religion (optional)</label><select name="religion" id="religion"><option value="">Prefer not to say / not selected</option><option>Islam</option><option>Christianity</option><option>Hinduism</option><option>Sikhism</option><option>Buddhism</option><option>Judaism</option><option>Other</option></select></div>
      <div class="field"><label for="relation">Profile type</label><select name="relation" id="relation"><option>Self</option><option>Parent</option><option>Child</option><option>Caregiver</option><option>Other</option></select></div>`}
      <div class="field ${existing||emailMode?'full':''}"><label for="secret">${emailMode?'Password / vault passphrase':'Vault passphrase'}</label><input id="secret" name="secret" type="password" minlength="8" required autocomplete="${existing?'current-password':'new-password'}" placeholder="At least 8 characters" /></div>
      ${existing?'':`<div class="field"><label for="confirm">Confirm passphrase</label><input id="confirm" name="confirm" type="password" minlength="8" required autocomplete="new-password" /></div>`}
      <div class="field full"><p class="modal-note">${emailMode?'Email sign-in here is local to this device; Google sign-in and remote account sync are not connected yet. ':'This app stores and organizes records. '}It does not diagnose illness or recommend medicines or doses. If you forget the passphrase, this vault cannot be recovered.</p></div>
      <div class="form-actions"><button class="primary-button" type="submit">${existing?'Unlock vault':emailMode?'Create email profile':'Create guest vault'}</button></div>
    </form>
  </div></section>`;
  localizeAppMarkup();
  syncDeviceUnlockButtons();
  document.querySelector('#vault-form').addEventListener('submit',async e=>{
    e.preventDefault(); const data=new FormData(e.currentTarget); const secret=String(data.get('secret')||'');
    try {
      if (existing) {
        const unlocked=await decryptEnvelope(existing,secret);
        const email=String(data.get('email')||'').trim().toLowerCase();
        if (emailMode && unlocked.state.settings?.email && unlocked.state.settings.email!==email) return toast('This email does not match the vault on this device.');
        state=unlocked.state; vaultKey=unlocked.key; vaultSalt=unlocked.salt; passphrase=secret; normalizeState();
        if(emailMode&&!state.settings.email){state.settings.email=email;await saveState();}
        render(); toast('Vault unlocked on this device.');
      } else {
        if (secret!==String(data.get('confirm')||'')) return toast('Passphrases match nahi karte.');
        if (secret.length<8) return toast('Passphrase kam az kam 8 characters ka rakhein.');
        vaultSalt=crypto.getRandomValues(new Uint8Array(16)); vaultKey=await deriveKey(secret,vaultSalt); passphrase=secret;
        state=defaultState(String(data.get('owner')||'Family'),String(data.get('relation')||'Self'),String(data.get('religion')||''));
        state.settings.theme='mint';state.settings.lang=startupLanguage;
        if(emailMode) state.settings.email=String(data.get('email')||'').trim().toLowerCase();
        await encryptState(); render(); toast('Private vault ban gaya.');
      }
    } catch (err) { console.error(err); toast(existing?'Passphrase ghalat hai ya vault damaged hai.':'Vault tayyar nahi ho saka.'); }
  });
}
function lockVault() {
  state=null; vaultKey=null; vaultSalt=null; passphrase=''; modal=null;
  onboardingView(storedEnvelope());
}
window.addEventListener?.('sehatguard-screen-off',()=>{
  if(state && !state.settings.guest && state.settings.screenLock!==false) lockVault();
});
window.addEventListener?.('sehatguard-device-unlocked',async()=>{
  const plugin=deviceUnlockPlugin();
  const button=app.querySelector('[data-device-unlock="unlock"]');
  if(!state && button && plugin && !deviceAuthBusy) {
    try {
      if((await plugin.status()).enabled && button.isConnected) await handleDeviceUnlock(button);
    } catch {}
  }
});
function normalizeState() {
  for(const key of ['medicines','doses','readings','appointments','documents','vaccines','growth','expenses','privateItems','careNotes','symptoms','water']) if(!Array.isArray(state[key])) state[key]=[];
  if(!state.settings) state.settings={lang:'auto',theme:'mint'};
  if(!state.settings.lang) state.settings.lang='auto';
  if(!state.settings.theme) state.settings.theme='mint';
  for(const p of state.profiles||[]) { if(!Array.isArray(p.emergencyContacts)) p.emergencyContacts=[]; if(typeof p.religion!=='string') p.religion=''; }
}
function appShell(content) {
  return `<div class="shell theme-${escapeHtml(state.settings.theme||'mint')}">
    <header class="topbar"><div class="brand"><div class="brand-mark" aria-hidden="true">${escapeHtml(active().name.slice(0,1).toUpperCase())}</div><div><h1>Life Care</h1><label class="sr-only" for="profile-switch">${t('profile')}</label><select id="profile-switch" class="profile-select" aria-label="${t('profile')}">${state.profiles.map(p=>`<option value="${escapeHtml(p.id)}" ${p.id===active().id?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}</select></div></div>    <button class="icon-button" type="button" data-family-view="settings" aria-label="Settings" title="Settings">⚙</button>
    </header>
    ${(currentTab==='today'||currentTab==='records'||currentTab==='overview')?'<form class="search-form app-search" id="search-form"><input name="query" type="search" aria-label="Search records" placeholder="Search health records"><button type="submit" class="secondary-button">Search</button></form>':''}
    ${content}
    <nav class="tabs" aria-label="Main navigation">
      ${[['today','⌂'],['overview','▥'],['records','▤'],['family','♧']].map(([tab,icon])=>`<button class="tab ${currentTab===tab?'active':''}" data-tab="${tab}" aria-current="${currentTab===tab?'page':'false'}"><span class="tab-icon" aria-hidden="true">${icon}</span><span>${tab==='overview'?'Overview':tab==='today'?'Home':t(tab)}</span></button>`).join('')}
    </nav>
  ${modal||''}</div>`;
}
function dueRow(item) {
  const status=item.action?.status;
  const actionLabel=status==='taken'?'Taken':status==='missed'?'Missed':status==='skipped'?'Skipped':status==='later'?'Marked for later':t('markTaken');
  return `<div class="dose-row"><div class="dose-time">${fmtTime(item.time)}</div><div class="dose-body"><strong>${escapeHtml(item.medicine.name)}</strong><span>${escapeHtml(item.medicine.dose)} · ${escapeHtml(item.medicine.note||'As prescribed')}</span></div><div class="dose-actions"><button class="dose-action ${status==='taken'?'done':''}" data-action="dose-status" data-status="taken" data-med="${escapeHtml(item.medicine.id)}" data-time="${escapeHtml(item.time)}" ${status==='taken'?'disabled':''}>${status?escapeHtml(actionLabel):t('markTaken')}</button>${status?`<button class="text-action" data-action="undo-dose" data-med="${escapeHtml(item.medicine.id)}" data-time="${escapeHtml(item.time)}">Undo</button>`:`<select class="dose-more" aria-label="Other action for ${escapeHtml(item.medicine.name)}" data-action="dose-choice" data-med="${escapeHtml(item.medicine.id)}" data-time="${escapeHtml(item.time)}"><option value="">More</option><option value="later">Later</option><option value="skipped">Skip</option></select>`}</div></div>`;
}
function profileReadings() {
  return state.readings.filter(r=>r.profileId===active().id)
    .sort((a,b)=>b.time.localeCompare(a.time));
}
function latestByType(readings) {
  return readings.filter((r,index)=>readings.findIndex(other=>other.type===r.type)===index);
}
function renderToday() {
  reconcileMissedDoses();
  const doses=todayDoses();
  const taken=doses.filter(d=>d.action?.status==='taken').length;
  const missed=doses.filter(d=>d.action?.status==='missed').length;
  const now=new Date();
  const clock=localDateTimeValue(now).slice(11,16);
  const next=doses.find(d=>d.time>=clock&&!['taken','skipped','missed'].includes(d.action?.status));
  const latest=latestByType(profileReadings()).slice(0,3);
  const progress=doses.length?Math.round(taken/doses.length*100):0;
  return `<section class="home-flow">
    <h2>Today's health</h2>
    <article class="care-tile"><div><h3>Today's care</h3><strong>${doses.length?`${taken} of ${doses.length} doses taken`:'No doses scheduled'}</strong>${missed?`<p class="muted">Missed medicine record: ${missed}</p>`:''}</div><div class="care-ring" style="--progress:${progress}%" aria-label="${progress}% of doses taken"><span>${doses.length?progress+'%':'—'}</span></div></article>
    <button class="care-tile next-tile" data-tab="medicines"><span class="care-icon" aria-hidden="true">✚</span><span><small>Next medicine</small><strong>${next?fmtTime(next.time):'No upcoming dose today'}</strong>${next?`<small>${escapeHtml(next.medicine.name)}</small>`:''}</span><span aria-hidden="true">›</span></button>
    <div class="card-head"><h3>Latest readings</h3><button class="link-button" data-tab="overview">View all</button></div>
    ${latest.length?`<div class="latest-grid">${latest.map(r=>`<div class="latest-tile"><small>${escapeHtml(r.type)}</small><strong>${escapeHtml(r.value)}</strong><small>${escapeHtml(r.unit)}</small></div>`).join('')}</div>`:'<p class="muted">No readings for this profile yet.</p>'}
    <button class="primary-button" data-modal="reading">＋ Add reading</button>
    <div class="tool-row"><button class="secondary-button" data-modal="document">Upload report</button><button class="secondary-button" data-modal="appointment">Add visit</button></div>
  </section>`;
}
let overviewDate='';
function renderOverview() {
  const day=overviewDate||localDate();
  const selected=new Date(day+'T12:00:00');
  const days=Array.from({length:7},(_,index)=>{
    const d=new Date(selected);
    d.setDate(d.getDate()+index-3);
    return `<button type="button" data-overview-day="${localDate(d)}" aria-pressed="${localDate(d)===day}"><small>${d.toLocaleDateString(intlLocale(),{weekday:'short'})}</small><strong>${d.getDate()}</strong></button>`;
  }).join('');
  const readings=profileReadings();
  const daily=latestByType(readings.filter(r=>localDate(new Date(r.time))===day));
  return `<section class="home-flow"><h2>Health Overview</h2>
    <label class="field"><span>Choose date</span><input type="date" id="overview-date" value="${escapeHtml(day)}"></label>
    <div class="overview-days">${days}</div>
    <button class="primary-button" data-modal="reading">＋ Add reading</button>
    ${daily.map(r=>`<article class="latest-tile overview-reading"><h3>${escapeHtml(r.type)}</h3><strong>${escapeHtml(r.value)} <small>${escapeHtml(r.unit)}</small></strong>${chartSvg(readings.filter(p=>p.type===r.type&&p.unit===r.unit&&localDate(new Date(p.time))<=day&&/^-?\d+(?:\.\d+)?(?:\/\d+)?$/.test(p.value)))}</article>`).join('')||'<p class="muted">No readings for this date.</p>'}
    <section class="card"><h3>Weekly medicine tracking</h3>${performanceChart(performanceSummary().days)}</section>
  </section>`;
}
function renderMedicines() {
  const meds=state.medicines.filter(m=>m.profileId===active().id);
  const doses=todayDoses();
  const shownMeds=meds.filter(m=>medicineFilter==='completed'?m.archived:!m.archived);
  const selected=meds.find(m=>m.id===selectedMedicineId);
  if(selected) return renderMedicineDetail(selected);
  return `<div class="section-title"><div><p class="eyebrow">${escapeHtml(active().name)}</p><h2>${t('medicines')}</h2><p>Medicine register · doses and refill tracking</p></div><button class="primary-button" data-modal="medicine">＋ ${t('medicine')}</button></div>
    <div class="subtabs"><button class="${medicineFilter==='active'?'selected':''}" data-med-filter="active">Active (${meds.filter(m=>!m.archived).length})</button><button class="${medicineFilter==='completed'?'selected':''}" data-med-filter="completed">Completed (${meds.filter(m=>m.archived).length})</button></div>
    <section class="grid">${medicineFilter==='active'?`<article class="card span-12"><div class="card-head"><div><h3>Today’s schedule</h3><p class="card-sub">Reminders appear while this preview is open.</p></div></div>${doses.length?`<div class="dose-list">${doses.map(dueRow).join('')}</div>`:`<div class="empty"><strong>${t('noDose')}</strong>${t('addFirst')}</div>`}</article>`:''}
    <article class="card span-12"><div class="card-head"><div><h3>${medicineFilter==='active'?'Medicine diary':'Completed courses'}</h3><p class="card-sub">Use the schedule confirmed by your clinician.</p></div><span class="count">${shownMeds.length} ${medicineFilter}</span></div>${shownMeds.length?`<div class="record-list">${shownMeds.map(m=>`<div class="record-row"><div class="record-body"><button class="link-button" data-med-detail="${escapeHtml(m.id)}"><strong>${escapeHtml(m.name)}${m.strength?`, ${escapeHtml(m.strength)} ${escapeHtml(m.strengthUnit)}`:''}</strong></button><span>${escapeHtml(m.dose)} · ${(m.times||[]).map(fmtTime).join(', ')} · ${m.quantity?`${escapeHtml(m.quantity)} left`:''} · ${escapeHtml(m.meal||'')}</span></div><span class="tag">${escapeHtml(m.frequency||'Daily')}</span><button class="secondary-button" data-action="archive-med" data-id="${escapeHtml(m.id)}">${m.archived?'Restore to active':'Complete'}</button></div>`).join('')}</div>`:`<div class="empty">${medicineFilter==='active'?t('noMed'):'No completed medicine courses.'} ${t('addFirst')}</div>`}</article></section>`;
}
function renderMedicineDetail(m) {
  const logs=state.doses.filter(d=>d.medId===m.id&&d.profileId===active().id).slice().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,12);
  return `<div class="section-title"><div><button class="back-link" data-action="medicine-back">← Medicines</button><h2>${escapeHtml(m.name)}</h2><p>${escapeHtml(m.strength||'')} ${escapeHtml(m.strengthUnit||'')} · ${escapeHtml(m.dose)}</p></div><button class="primary-button" data-action="archive-med" data-id="${escapeHtml(m.id)}">${m.archived?'Restore to active':'Complete course'}</button></div>
    <section class="grid"><article class="card span-6"><h3>Schedule</h3><p>${escapeHtml(m.frequency||'Daily')} · ${(m.times||[]).map(fmtTime).join(', ')||'No times set'}</p><p class="muted">${escapeHtml(m.meal||'Meal instruction not set')}</p><p>Start: ${escapeHtml(m.startDate||'Not set')} · End: ${escapeHtml(m.endDate||'Not set')}</p></article><article class="card span-6"><h3>Stock & refill</h3><p><strong>${escapeHtml(m.quantity||'Not tracked')}</strong> remaining</p><p>Next refill: ${escapeHtml(m.refillDate||'Not set')}</p><p>Expiry: ${escapeHtml(m.expiry||'Not set')}</p><div class="tool-row"><button class="secondary-button" data-action="stock" data-id="${escapeHtml(m.id)}" data-change="-1">− 1</button><button class="secondary-button" data-action="stock" data-id="${escapeHtml(m.id)}" data-change="1">＋ 1</button></div></article><article class="card span-12"><h3>Dose history</h3>${logs.length?`<div class="record-list">${logs.map(d=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(d.date)} · ${escapeHtml(d.time)}</strong><span>${escapeHtml(d.status)}${d.recordedBy?` · ${escapeHtml(d.recordedBy)}`:''}</span></div></div>`).join('')}</div>`:`<div class="empty">Dose history will appear here after a scheduled dose is recorded.</div>`}</article><article class="card span-12"><h3>Clinician’s note</h3><p>${escapeHtml(m.note||'No note saved.')}</p><p class="muted">This log does not provide dosing advice.</p></article></section>`;
}
function renderRecords() {
  recordsMonth ||= localDate().slice(0,7);recordsDay ||= localDate();recordsYear ||= Number(localDate().slice(0,4));
  const readings=state.readings.filter(r=>r.profileId===active().id).slice().sort((a,b)=>b.time.localeCompare(a.time));
  const documents=state.documents.filter(d=>d.profileId===active().id);
  const visits=state.appointments.filter(a=>a.profileId===active().id).slice().sort((a,b)=>a.date.localeCompare(b.date));
  const tabs=[['vitals','Readings'],['reports','Reports'],['labs','Lab results'],['prescriptions','Prescriptions'],['visits','Visits']];
  const tabbar=`<div class="subtabs">${tabs.map(([id,label])=>`<button class="${recordsSection===id?'selected':''}" data-record-section="${id}">${label}</button>`).join('')}</div>`;
  let body='';
  if(recordsSection==='vitals') {
    const filtered=readings.filter(r=>{const d=localDate(new Date(r.time));return recordsMode==='daily'?d===recordsDay:recordsMode==='year'?d.startsWith(String(recordsYear||new Date().getFullYear())):d.startsWith(recordsMonth);});
    const byDay=new Map();for(const r of readings){const d=localDate(new Date(r.time));if(d.startsWith(recordsMonth))byDay.set(d,(byDay.get(d)||0)+1);}
    const periodInput=recordsMode==='daily'?`<label class="field"><span>Date</span><input type="date" data-record-day value="${escapeHtml(recordsDay)}" /></label>`:recordsMode==='year'?`<label class="field"><span>Year</span><input type="number" data-record-year min="1900" max="2200" value="${escapeHtml(String(recordsYear||new Date().getFullYear()))}" /></label>`:`<label class="field"><span>Month / year</span><input type="month" data-record-month value="${escapeHtml(recordsMonth)}" /></label>`;
    const recordControls=`<div class="record-period"><label class="field"><span>View</span><select data-record-mode><option value="daily" ${recordsMode==='daily'?'selected':''}>Daily</option><option value="month" ${recordsMode==='month'?'selected':''}>Month</option><option value="year" ${recordsMode==='year'?'selected':''}>Year</option></select></label>${periodInput}</div>`;
    const dayList=recordsMode==='month'&&byDay.size?`<div class="day-picker"><strong>Dates with readings</strong><div>${[...byDay.entries()].sort((a,b)=>b[0].localeCompare(a[0])).map(([day,count])=>`<button class="day-chip ${recordsDay===day?'selected':''}" data-record-day-select="${day}">${new Intl.DateTimeFormat(intlLocale(),{day:'numeric',month:'short'}).format(new Date(`${day}T12:00:00`))}<small>${count} reading(s)</small></button>`).join('')}</div></div>`:'';
    body=`<section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Vitals</h3><p class="card-sub">Measurements are stored as entered, without interpretation.</p></div><button class="secondary-button" data-modal="reading">＋ Reading</button></div>${recordControls}${dayList}${filtered.length?`<div class="record-list">${filtered.map(r=>`<div class="record-row"><div class="record-body"><button class="link-button" data-action="view-reading" data-id="${escapeHtml(r.id)}"><strong>${escapeHtml(r.type)}: ${escapeHtml(r.value)} ${escapeHtml(r.unit)}</strong></button><span>${new Date(r.time).toLocaleString()} · ${escapeHtml(r.note||'No note')}${r.pulse?` · Pulse ${escapeHtml(r.pulse)}`:''}</span>${r.condition?`<span>Condition: ${escapeHtml(r.condition)}</span>`:''}${r.referenceRange?`<span>Reference: ${escapeHtml(r.referenceRange)}</span>`:''}</div><button class="secondary-button" data-action="edit-reading" data-id="${escapeHtml(r.id)}">Edit</button><button class="icon-button danger" data-action="delete-reading" data-id="${escapeHtml(r.id)}" aria-label="Delete reading">×</button></div>`).join('')}</div>${chartSvg(filtered)}`:`<div class="empty"><strong>No readings for this date range</strong>Add a reading, or choose another day or month.</div>`}</article></section>`;
  }
  else if(['reports','labs','prescriptions'].includes(recordsSection)) {
    const filtered=documents.filter(d=>recordsSection==='labs'?/lab|test/i.test(d.category):recordsSection==='prescriptions'?/prescription/i.test(d.category):true);
    body=`<section class="grid"><article class="card span-12"><div class="card-head"><div><h3>${recordsSection==='labs'?'Labs':'Report vault'}</h3><p class="card-sub">Private files stay in this encrypted vault.</p></div><button class="primary-button" data-modal="document">＋ Add report</button></div>
      ${filtered.length?`<div class="record-list">${filtered.map(d=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(d.title)}</strong><span>${escapeHtml(d.category)} · ${escapeHtml(d.date)}${d.doctor?` · ${escapeHtml(d.doctor)}`:''}</span>${d.description?`<span><strong>Doctor description:</strong> ${escapeHtml(d.description)}</span>`:''}${d.instructions?`<span><strong>Doctor instructions:</strong> ${escapeHtml(d.instructions)}</span>`:''}${d.fileName?`<span class="file-name">📎 ${escapeHtml(d.fileName)}</span>`:''}</div>${`<button class="secondary-button" data-action="open-doc" data-id="${escapeHtml(d.id)}">Open</button>`}<button class="secondary-button" data-action="edit-document" data-id="${escapeHtml(d.id)}">Edit</button><button class="icon-button danger" data-action="delete-doc" data-id="${escapeHtml(d.id)}" aria-label="Delete record">×</button></div>`).join('')}</div>`:`<div class="empty">${recordsSection==='labs'?'No lab reports saved yet.':'No reports saved yet.'} Add a PDF or photo for your records.</div>`}</article></section>`;
  }
  else body=`<section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Visits & appointments</h3><p class="card-sub">Doctor, clinic, date and notes.</p></div><button class="primary-button" data-modal="appointment">＋ Add visit</button></div>${visits.length?`<div class="record-list">${visits.map(a=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(a.title)}</strong><span>${escapeHtml(a.date)} ${escapeHtml(a.time||'')} · ${escapeHtml(a.place||'')}</span></div></div>`).join('')}</div>`:`<div class="empty">No visits saved. Add an appointment or follow-up.</div>`}<button class="secondary-button" style="width:100%;margin-top:14px" data-family-view="doctor-summary">Doctor summary</button></article></section>`;
  return `<div class="section-title"><div>${recordsSection!=='vitals'?'<button class="back-link" data-action="records-back">← Records overview</button>':''}<p class="eyebrow">${escapeHtml(active().name)}</p><h2>Health Records</h2></div><button class="secondary-button" data-action="quick-add">＋ Quick add</button></div>${tabbar}${body}`;
}
function renderFamily() {
  if(familySection==='settings') return familyBack('Settings',`<article class="card span-12"><h3>Privacy & backup</h3><p class="muted">Encrypted local vault · AES-GCM 256-bit. Passphrase cannot be recovered if forgotten.</p><div class="tool-row"><button class="primary-button" data-auth="google">Connect Google Drive / Sync now</button><button class="secondary-button" data-action="restore-drive">Restore from Google Drive</button><button class="secondary-button" data-action="disconnect-drive">Pause Drive sync</button><button class="secondary-button" data-action="cloud-backup">Save backup to Drive or device</button><button class="secondary-button" data-action="backup">${t('export')}</button><button class="secondary-button" type="button" data-action="choose-backup">${t('import')}</button><input type="file" id="backup-file" accept=".sgbackup,application/json" data-action="restore" hidden /></div><div class="settings-row"><div class="field"><label for="language">${t('language')}</label><select id="language">${languageChoices.map(([code,name])=>`<option value="${code}" ${state.settings.lang===code?'selected':''}>${name}</option>`).join('')}</select><small class="modal-note">Phone language: ${escapeHtml(navigator.language||'en')}. Some detailed help text may still be English.</small></div><div class="field"><label for="theme"><span aria-hidden="true">◐</span> App theme</label><select id="theme"><option value="mint" ${state.settings.theme==='mint'?'selected':''}>Mint Care</option><option value="ocean" ${state.settings.theme==='ocean'?'selected':''}>Ocean Blue</option><option value="lavender" ${state.settings.theme==='lavender'?'selected':''}>Lavender</option><option value="rose" ${state.settings.theme==='rose'?'selected':''}>Soft Rose</option><option value="dark" ${state.settings.theme==='dark'?'selected':''}>Night</option></select></div></div><div class="field"><label for="screen-lock">Device screen lock</label><select id="screen-lock" ${state.settings.guest?'disabled':''}><option value="on" ${state.settings.screenLock!==false?'selected':''}>On</option><option value="off" ${state.settings.screenLock===false?'selected':''}>Off</option></select><small class="modal-note">${state.settings.guest?'Device unlock is available for passphrase vaults.':'On Android, turning the screen off locks the vault. Use device unlock or your vault passphrase to reopen it.'}</small><button type="button" class="secondary-button" data-device-unlock="settings" hidden>Enable device unlock</button></div></article>`);
  if(familySection==='search') return renderSearch();
  if(familySection==='emergency') return renderEmergency();
  if(familySection==='vaccines') return renderVaccines();
  if(familySection==='growth') return renderGrowth();
  if(familySection==='expenses') return renderExpenses();
  if(familySection==='private') return renderPrivateHealth();
  if(familySection==='caregiver') return renderCaregiver();
  if(familySection==='doctor-summary') return renderDoctorSummary();
  return `<div class="section-title"><div><p class="eyebrow">Private on this device</p><h2>${t('family')}</h2><p>Profiles and family health tools.</p></div><button class="primary-button" data-modal="member">＋ ${t('newMember')}</button></div>
    <section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Family profiles</h3><p class="card-sub">Select a person before adding health records.</p></div><span class="count">${state.profiles.length}</span></div>${active()?.id===state.profiles[0]?.id&&state.settings.email?`<p class="muted">Signed in on this device as ${escapeHtml(state.settings.email)}</p>`:''}<div class="member-list">${state.profiles.map(p=>`<div class="member-row"><div class="avatar">${escapeHtml(p.name.slice(0,1).toUpperCase())}</div><div class="record-body"><strong>${escapeHtml(p.name)} ${p.id===active().id?'· Active':''}</strong><span>${escapeHtml(p.relation||'Family member')}${p.religion?` · ${escapeHtml(p.religion)}`:''} ${p.bloodGroup?`· ${escapeHtml(p.bloodGroup)}`:''}</span></div><button class="secondary-button" data-action="switch-profile" data-id="${escapeHtml(p.id)}">${p.id===active().id?'Selected':'Select'}</button></div>`).join('')}</div></article>
      <article class="card span-12"><div class="card-head"><div><h3>Family overview</h3><p class="card-sub">Tools linked to the selected profile.</p></div></div><div class="module-grid">${[['emergency','Emergency card aur SOS','Contacts, allergies and emergency details','☎'],['vaccines','Vaccination','Record clinic-confirmed vaccines','＋'],['growth','Growth chart','Save weight and height records','↗'],['expenses','Kharcha','Keep health expense notes','₨'],['private','Private health','Store a private note in your vault','▣'],['caregiver','Caregiver handover','Share a saved care note','⇄'],['doctor-summary','Doctor summary','Prepare selected records to share','▤'],['settings','Backup aur restore','Encrypted copy and app appearance','⚙']].map(([id,title,sub,icon])=>id==='settings'?`<button class="module-card" data-family-view="settings"><span class="module-icon">${icon}</span><strong>${title}</strong><small>${sub}</small></button>`:`<button class="module-card" data-family-view="${id}"><span class="module-icon">${icon}</span><strong>${title}</strong><small>${sub}</small></button>`).join('')}</div></article>

      <article class="card span-12"><h3>Care and safety</h3><p class="muted">The app organizes records and reminders. It does not diagnose conditions or recommend medicines or doses. Enter instructions provided by a clinician. No health data is sent to a server in this preview.</p></article></section>`;
}
function familyBack(title,content){return `<div class="section-title"><div><button class="back-link" data-action="go-back" data-fallback="family">← Back</button><h2>${title}</h2><p>${escapeHtml(active().name)} · saved in the encrypted vault</p></div></div>${content}`;}
function renderEmergency(){const p=active();return familyBack('Emergency card aur SOS',`<section class="grid"><article class="card span-12"><a class="sos-button" href="tel:${escapeHtml(p.emergencyNumber||'1122')}">☎ SOS: contact ko call karein</a><p class="muted">Call button tap karne par phone dialer khulta hai. Location ya message automatically share nahi hota.</p></article><article class="card span-12"><h3>Emergency health details</h3><div class="record-list"><div class="record-row"><strong>Name</strong><span>${escapeHtml(p.name)}</span></div><div class="record-row"><strong>Blood group</strong><span>${escapeHtml(p.bloodGroup||'Not entered')}</span></div><div class="record-row"><strong>Allergies</strong><span>${escapeHtml(p.allergies||'Not entered')}</span></div><div class="record-row"><strong>Conditions</strong><span>${escapeHtml(p.conditions||'Not entered')}</span></div></div><button class="secondary-button" data-modal="profileEdit">Update profile details</button></article><article class="card span-12"><div class="card-head"><h3>Emergency contacts</h3><button class="secondary-button" data-modal="emergencyContact">＋ Contact</button></div>${p.emergencyContacts.length?`<div class="record-list">${p.emergencyContacts.map(c=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(c.name)}</strong><span>${escapeHtml(c.relation)} · ${escapeHtml(c.phone)}</span></div><a class="secondary-button" href="tel:${escapeHtml(c.phone)}">Call</a></div>`).join('')}</div>`:'<div class="empty">Add a trusted family or caregiver contact.</div>'}</article></section>`);}
function renderVaccines(){const rows=state.vaccines.filter(v=>v.profileId===active().id).slice().sort((a,b)=>(a.dueDate||a.date).localeCompare(b.dueDate||b.date));return familyBack('Vaccination',`<div class="notice"><strong>Clinic-confirmed schedule.</strong> Add dates and vaccine details from your health worker or vaccine card.</div><section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Vaccine records</h3><p class="card-sub">Due and completed entries for this profile.</p></div><button class="primary-button" data-modal="vaccine">＋ Add record</button></div>${rows.length?`<div class="record-list">${rows.map(v=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(v.name)}${v.dose?` · ${escapeHtml(v.dose)}`:''}</strong><span>${v.status==='completed'?`Given ${escapeHtml(v.date)}`:`Due ${escapeHtml(v.dueDate||'date not set')}`} ${v.source?`· ${escapeHtml(v.source)}`:''}</span></div><span class="tag">${escapeHtml(v.status)}</span>${v.status!=='completed'?`<button class="secondary-button" data-action="vaccine-done" data-id="${escapeHtml(v.id)}">Mark given</button>`:''}</div>`).join('')}</div>`:'<div class="empty">No vaccine records yet. Add information from your clinic card.</div>'}</article></section>`);}
function renderGrowth(){const rows=state.growth.filter(x=>x.profileId===active().id).slice().sort((a,b)=>a.date.localeCompare(b.date));return familyBack('Growth chart',`<section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Growth measurements</h3><p class="card-sub">Saved values only; no percentiles or diagnosis are calculated.</p></div><button class="primary-button" data-modal="growth">＋ Measurement</button></div>${rows.length?`<div class="record-list">${rows.map(x=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(x.type)} · ${escapeHtml(x.value)} ${escapeHtml(x.unit)}</strong><span>${escapeHtml(x.date)}</span></div></div>`).join('')}</div>${chartSvg(rows.map(x=>({type:x.type,value:x.value,time:x.date})))}`:'<div class="empty">Add weight, height or head circumference measurements.</div>'}</article></section>`);}
function renderExpenses(){const rows=state.expenses.filter(x=>x.profileId===active().id).slice().sort((a,b)=>b.date.localeCompare(a.date));const total=rows.reduce((n,x)=>n+(Number(x.amount)||0),0);return familyBack('Kharcha',`<section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Health expenses</h3><p class="card-sub">Recorded total: ${escapeHtml(total.toLocaleString())}</p></div><button class="primary-button" data-modal="expense">＋ Add expense</button></div>${rows.length?`<div class="record-list">${rows.map(x=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(x.title)} · ${escapeHtml(x.amount)}</strong><span>${escapeHtml(x.category)} · ${escapeHtml(x.date)}</span></div></div>`).join('')}</div>`:'<div class="empty">No expenses saved yet.</div>'}</article></section>`);}
function renderPrivateHealth(){const rows=state.privateItems.filter(x=>x.profileId===active().id);return familyBack('Private health',`<section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Private notes</h3><p class="card-sub">Visible after unlocking this encrypted family vault.</p></div><button class="primary-button" data-modal="private">＋ Add note</button></div>${rows.length?`<div class="record-list">${rows.map(x=>`<article class="record-row"><div class="record-body"><strong>${escapeHtml(x.title)}</strong><span>${escapeHtml(x.text)}</span></div></article>`).join('')}</div>`:'<div class="empty">No private notes saved.</div>'}</article></section>`);}
function renderCaregiver(){const rows=state.careNotes.filter(x=>x.profileId===active().id).slice().sort((a,b)=>b.date.localeCompare(a.date));return familyBack('Caregiver handover',`<section class="grid"><article class="card span-12"><div class="card-head"><div><h3>Saved handover notes</h3><p class="card-sub">Use notes agreed with the family or clinician.</p></div><button class="primary-button" data-modal="caregiver">＋ Add note</button></div>${rows.length?`<div class="record-list">${rows.map(x=>`<div class="record-row"><div class="record-body"><strong>${escapeHtml(x.date)} ${x.person?`· ${escapeHtml(x.person)}`:''}</strong><span>${escapeHtml(x.text)}</span></div></div>`).join('')}</div>`:'<div class="empty">No handover notes saved.</div>'}</article></section>`);}
function renderDoctorSummary(){return familyBack('Doctor summary',`<section class="grid"><article class="card span-12"><h3>Choose what to include</h3><p class="card-sub">Review before printing or sharing.</p><div class="form summary-options"><label><input type="checkbox" checked disabled /> Allergies and conditions</label><label><input type="checkbox" checked disabled /> Current medicines</label><label><input type="checkbox" checked disabled /> Vitals and trends</label><label><input type="checkbox" checked /> Questions for doctor</label><label><input type="checkbox" /> Reports (file names only)</label></div><div class="field" style="margin-top:16px"><label for="summary-range">Date range</label><select id="summary-range"><option value="30">Last 1 month</option><option value="90" selected>Last 3 months</option><option value="180">Last 6 months</option></select></div><div class="notice">This summary contains user-entered records. It does not provide a diagnosis.</div><button class="primary-button" data-action="print">Preview / Print summary</button></article></section>`);}
function renderSearch(){const q=searchQuery.trim().toLowerCase();const matches=[...state.medicines.filter(x=>x.profileId===active().id).map(x=>({kind:'Medicine',title:x.name,sub:x.dose})),...state.readings.filter(x=>x.profileId===active().id).map(x=>({kind:'Vital',title:`${x.type}: ${x.value}`,sub:new Date(x.time).toLocaleDateString()})),...state.documents.filter(x=>x.profileId===active().id).map(x=>({kind:'Report',title:x.title,sub:[x.category,x.date,x.fileName].filter(Boolean).join(' · '),id:x.id})),...state.appointments.filter(x=>x.profileId===active().id).map(x=>({kind:'Visit',title:x.title,sub:x.date}))].filter(x=>!q||`${x.kind} ${x.title} ${x.sub}`.toLowerCase().includes(q));return familyBack('Search records',`<form class="search-form" id="search-form"><label for="record-query">Search this profile</label><input id="record-query" name="query" value="${escapeHtml(searchQuery)}" placeholder="Medicine, reading, report..."/><button class="primary-button" type="submit">Search</button></form><section class="card"><h3>Results (${matches.length})</h3>${matches.length?`<div class="record-list">${matches.map(x=>`<div class="record-row"><span class="tag">${escapeHtml(x.kind)}</span><div class="record-body"><strong>${escapeHtml(x.title)}</strong><span>${escapeHtml(x.sub)}</span></div>${x.kind==='Report'?`<button class="secondary-button" data-action="open-doc" data-id="${escapeHtml(x.id)}">Open report</button>`:''}</div>`).join('')}</div>`:'<div class="empty">No matching records.</div>'}</section>`);}
function chartSvg(rows) {
  const vals=rows.slice().sort((a,b)=>a.time.localeCompare(b.time)).slice(-7);
  if(vals.length<2) return '';
  const nums=vals.map(r=>parseFloat(String(r.value).match(/-?\d+(\.\d+)?/)?.[0]||0));
  const min=Math.min(...nums),max=Math.max(...nums),range=max-min||1;
  const points=nums.map((n,i)=>`${24+i* (252/(nums.length-1))},${96-((n-min)/range)*68}`).join(' ');
  return `<div class="chart" role="img" aria-label="Trend of recent ${escapeHtml(vals[0].type)} readings"><svg viewBox="0 0 300 120"><line x1="20" y1="98" x2="280" y2="98" stroke="#c8ded8"/><polyline points="${points}" fill="none" stroke="#087e75" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${nums.map((n,i)=>`<circle cx="${24+i*(252/(nums.length-1))}" cy="${96-((n-min)/range)*68}" r="4" fill="#087e75"/>`).join('')}</svg></div>`;
}
function performanceChart(days) {
  return `<div class="performance-chart" role="img" aria-label="Medicine tracking percentage for the last seven days">${days.map(d=>`<div class="performance-day"><div class="performance-track"><i style="height:${d.pct===null?0:d.pct}%"></i></div><strong>${d.pct===null?'—':`${d.pct}%`}</strong><small>${new Intl.DateTimeFormat(intlLocale(),{weekday:'short'}).format(new Date(`${d.date}T12:00:00`))}</small></div>`).join('')}</div>`;
}
function render() {
  if (!state) return;
  normalizeState();
  const view=currentTab==='today'?renderToday():currentTab==='overview'?renderOverview():currentTab==='medicines'?renderMedicines():currentTab==='records'?renderRecords():renderFamily();
  app.innerHTML=appShell(view);
  localizeAppMarkup();
  syncDeviceUnlockButtons();
}
function pushNavigation() {
  const next={currentTab,familySection,recordsSection,selectedMedicineId,recordsMode,recordsMonth,recordsDay,recordsYear};
  if(JSON.stringify(navigationHistory.at(-1)||{})!==JSON.stringify(next)) navigationHistory.push(next);
  if(navigationHistory.length>20) navigationHistory.shift();
}
function goBack(fallback='today') {
  const previous=navigationHistory.pop();
  if(previous) { currentTab=previous.currentTab;familySection=previous.familySection;recordsSection=previous.recordsSection;selectedMedicineId=previous.selectedMedicineId;recordsMode=previous.recordsMode;recordsMonth=previous.recordsMonth;recordsDay=previous.recordsDay;recordsYear=previous.recordsYear; }
  else { currentTab=fallback;familySection='';recordsSection='vitals';selectedMedicineId=''; }
  modal=null;render();
}
window.lifeCareBack=()=>{
  const confirmation=document.querySelector('dialog[open]');
  if(confirmation){confirmation.close();return true;}
  if(!state){
    if(document.querySelector('#guest-name-form, #vault-form')){welcomeView(storedEnvelope());return true;}
    return false;
  }
  if(modal){modal=null;render();return true;}
  if(navigationHistory.length||currentTab!=='today'){goBack();return true;}
  return false;
};
function openModal(kind, record=null) {
  const configs={
    reading:{title:t('reading'),body:`<div class="wizard-stepper"><span class="selected">1 Type</span><span class="selected">2 Values</span><span>3 Save</span></div><div class="field"><label for="type">Reading type</label><select id="type" name="type"><option>Blood pressure</option><option>Blood sugar</option><option>Temperature</option><option>Weight</option><option>Height</option><option>SpO₂</option><option>Heart rate</option><optgroup label="Lab and diagnostic tests"><option>HbA1c</option><option>CBC / Hemoglobin</option><option>White blood cells</option><option>Platelets</option><option>Lipid panel</option><option>LDL</option><option>HDL</option><option>Triglycerides</option><option>Creatinine</option><option>eGFR</option><option>ALT</option><option>AST</option><option>TSH</option><option>Free T4</option><option>Vitamin D</option><option>Ferritin</option><option>Urinalysis</option><option>ECG</option><option>Custom test</option></optgroup></select></div><div class="field" data-reading-group="result" hidden style="display:none"><label for="value">Result</label><input id="value" name="value" placeholder="Number, positive/negative, or finding" /></div><div class="field" data-reading-group="bp"><label for="systolic">Upper BP (systolic)</label><input id="systolic" name="systolic" inputmode="numeric" placeholder="128" /></div><div class="field" data-reading-group="bp"><label for="diastolic">Lower BP (diastolic)</label><input id="diastolic" name="diastolic" inputmode="numeric" placeholder="82" /></div><div class="field" data-reading-group="bp"><label for="pulse">Pulse (optional)</label><input id="pulse" name="pulse" inputmode="numeric" placeholder="74" /></div><div class="field" data-reading-group="result" hidden style="display:none"><label for="unit">Unit</label><input id="unit" name="unit" placeholder="mmHg, mg/dL, °C…" /></div><fieldset class="field full choice-group" data-reading-group="sugar" hidden disabled style="display:none"><legend>Meal timing</legend><div class="choice-grid">${['Not specified','Fasting','Before meal','After meal','Random'].map((label,index)=>`<label><input type="radio" name="context" value="${label}" ${index===0?'checked':''}><span>${label}</span></label>`).join('')}</div></fieldset><div class="field full" data-reading-group="custom" hidden style="display:none"><label for="custom-test">Custom test name (if needed)</label><input id="custom-test" name="customTest"></div><div class="field full"><label for="reading-condition">Condition or diagnosis (optional)</label><input id="reading-condition" name="condition" placeholder="Enter any condition"></div><div class="field full"><label for="lab-range">Reference range from your lab or clinician</label><input id="lab-range" name="referenceRange" placeholder="Enter low–high with units, or expected result"><small class="modal-note">Lab ranges vary by test, units and patient. Copy the range printed on your report.</small></div><details class="field full" data-reading-group="bp"><summary>Adult BP reference</summary><p>Adult BP: normal category below 120 systolic and below 80 diastolic mmHg. Below 90/60 mmHg is generally considered low.</p></details><details class="field full" data-reading-group="sugar" hidden style="display:none"><summary>Fasting glucose reference</summary><p>Fasting plasma glucose: 99 mg/dL or lower is the normal screening category. Personal targets may differ.</p></details><details class="field full" data-reading-group="a1c" hidden style="display:none"><summary>HbA1c reference</summary><p>HbA1c: below 5.7%. Personal targets may differ.</p></details><div class="field"><label for="reading-time">Date and time</label><input id="reading-time" name="readingTime" type="datetime-local" value="${localDateTimeValue()}" required /></div><div class="field full"><label for="note">Note (optional)</label><textarea id="note" name="note" placeholder="Add a short note"></textarea><small class="modal-note">Values are saved as entered. The app does not interpret them.</small></div>`},
    medicine:{title:t('medicine'),body:`<div class="wizard-stepper"><span class="selected">1 Medicine</span><span class="selected">2 Schedule</span><span class="selected">3 Preview</span><span>4 Save</span></div><p class="modal-note field full">Enter the medicine and schedule exactly as instructed by the clinician or pharmacist.</p><div class="field"><label for="med-name">Medicine name</label><input id="med-name" name="name" required maxlength="80" /></div><div class="field"><label for="med-strength">Strength</label><input id="med-strength" name="strength" placeholder="500" /></div><div class="field"><label for="med-strength-unit">Strength unit</label><input id="med-strength-unit" name="strengthUnit" placeholder="mg" /></div><div class="field"><label for="med-dose">Dose per reminder</label><input id="med-dose" name="dose" required placeholder="1 tablet" /></div><div class="field"><label for="meal">Meal instruction</label><select id="meal" name="meal"><option>Not specified</option><option>Before meal</option><option>After meal</option><option>With food</option></select></div><div class="field"><label for="med-frequency">Schedule</label><select id="med-frequency" name="frequency"><option>Daily</option><option>Selected days</option><option>As needed</option></select></div><div class="field"><label for="med-time-1">Reminder time 1</label><input id="med-time-1" name="time1" type="time" required /></div><div class="field"><label for="med-time-2">Reminder time 2 (optional)</label><input id="med-time-2" name="time2" type="time" /></div><div class="field"><label for="med-time-3">Reminder time 3 (optional)</label><input id="med-time-3" name="time3" type="time"></div><div class="field"><label for="med-start">Start date</label><input id="med-start" name="startDate" type="date" value="${localDate()}" /></div><div class="field"><label for="med-end">End date (optional)</label><input id="med-end" name="endDate" type="date" /></div><div class="field"><label for="quantity">Stock quantity (optional)</label><input id="quantity" name="quantity" type="number" min="0" /></div><div class="field"><label for="refill">Next refill (optional)</label><input id="refill" name="refillDate" type="date" /></div><div class="field"><label for="expiry">Expiry (optional)</label><input id="expiry" name="expiry" type="date" /></div><div class="field"><label for="doctor">Doctor or clinic (optional)</label><input id="doctor" name="doctor" /></div><div class="field full"><label for="med-note">Clinician’s note (optional)</label><textarea id="med-note" name="note" placeholder="Only enter instructions you already received"></textarea></div>`},
    appointment:{title:t('appointment'),body:`<div class="field"><label for="appt-title">Visit or appointment</label><input id="appt-title" name="title" required placeholder="For example, follow-up visit" /></div><div class="field"><label for="appt-date">Date</label><input id="appt-date" name="date" type="date" value="${localDate()}" required /></div><div class="field"><label for="appt-time">Time (optional)</label><input id="appt-time" name="time" type="time" /></div><div class="field"><label for="appt-place">Doctor or clinic</label><input id="appt-place" name="place" /></div><div class="field full"><label for="appt-note">Questions or notes (optional)</label><textarea id="appt-note" name="note"></textarea></div>`},
    document:{title:t('record'),body:`<div class="field"><label for="doc-title">Record title</label><input id="doc-title" name="title" required /></div><div class="field"><label for="doc-category">Type</label><select id="doc-category" name="category"><option>Lab report</option><option>Prescription</option><option>Discharge note</option><option>Vaccine card</option><option>Other</option></select></div><div class="field"><label for="doc-date">Record date</label><input id="doc-date" name="date" type="date" value="${localDate()}" required /></div><div class="field full"><label for="doc-file">Choose a PDF or image (up to 8 MB)</label><input id="doc-file" name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,image/jpeg,image/png,application/pdf" /><small id="file-selected" class="modal-note">No file selected. Choose a file in the Android system picker.</small></div><div class="field"><label for="doc-doctor">Doctor / clinic</label><input id="doc-doctor" name="doctor" placeholder="Optional" /></div><div class="field full"><label for="doc-description">Doctor’s description</label><textarea id="doc-description" name="description" placeholder="Add the doctor’s explanation of this report"></textarea></div><div class="field full"><label for="doc-instructions">Doctor’s instructions</label><textarea id="doc-instructions" name="instructions" placeholder="Add follow-up or care instructions given by the doctor"></textarea></div><div class="field full"><label for="doc-note">Your note (optional)</label><textarea id="doc-note" name="note"></textarea></div>`},
    member:{title:t('newMember'),body:`<div class="field"><label for="member-name">Name</label><input id="member-name" name="name" required maxlength="50" /></div><div class="field"><label for="member-religion">Religion (optional)</label><select id="member-religion" name="religion">${religionOptions()}</select></div><div class="field"><label for="member-relation">Relationship</label><select name="relation" id="member-relation"><option>Parent</option><option>Child</option><option>Partner</option><option>Caregiver</option><option>Other</option></select></div><div class="field"><label for="member-blood">Blood group (optional)</label><select id="member-blood" name="bloodGroup"><option value="">Unknown</option><option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>AB+</option><option>AB-</option><option>O+</option><option>O-</option></select></div><div class="field"><label for="member-dob">Date of birth (optional)</label><input id="member-dob" name="dateOfBirth" type="date" /></div><div class="field full"><label for="member-allergies">Allergies (optional)</label><textarea id="member-allergies" name="allergies"></textarea></div><div class="field full"><label for="member-conditions">Conditions or notes (optional)</label><textarea id="member-conditions" name="conditions"></textarea></div><p class="modal-note field full">Religion is optional. Profiles share this encrypted vault. Individual profile PINs are not implemented in this browser preview.</p>`},
    vaccine:{title:'Add vaccine record',body:`<div class="field"><label for="vax-name">Vaccine name</label><input id="vax-name" name="name" required placeholder="Enter the name from your clinic card" /></div><div class="field"><label for="vax-dose">Dose label (optional)</label><input id="vax-dose" name="dose" placeholder="As written on the card" /></div><div class="field"><label for="vax-due">Due date (optional)</label><input id="vax-due" name="dueDate" type="date" /></div><div class="field"><label for="vax-date">Given on (optional)</label><input id="vax-date" name="date" type="date" /></div><div class="field"><label for="vax-source">Schedule source</label><input id="vax-source" name="source" placeholder="Clinic / health worker" /></div><div class="field"><label for="vax-batch">Batch number (optional)</label><input id="vax-batch" name="batch" /></div><p class="modal-note field full">Use the schedule confirmed by your child's health worker; this app does not create a vaccine schedule.</p>`},
    growth:{title:'Add growth measurement',body:`<div class="field"><label for="growth-type">Measurement</label><select id="growth-type" name="type"><option>Weight</option><option>Height</option><option>Head circumference</option></select></div><div class="field"><label for="growth-value">Value</label><input id="growth-value" name="value" type="number" step="0.1" required /></div><div class="field"><label for="growth-unit">Unit</label><select id="growth-unit" name="unit"><option>kg</option><option>cm</option><option>g</option></select></div><div class="field"><label for="growth-date">Date</label><input id="growth-date" name="date" type="date" value="${localDate()}" /></div><p class="modal-note field full">Measurements are stored as records and are not interpreted as a diagnosis.</p>`},
    expense:{title:'Add health expense',body:`<div class="field"><label for="expense-title">Expense</label><input id="expense-title" name="title" required placeholder="Clinic visit" /></div><div class="field"><label for="expense-amount">Amount</label><input id="expense-amount" name="amount" type="number" min="0" step="0.01" required /></div><div class="field"><label for="expense-date">Date</label><input id="expense-date" name="date" type="date" value="${localDate()}" /></div><div class="field"><label for="expense-category">Category</label><select id="expense-category" name="category"><option>Medicine</option><option>Visit</option><option>Test</option><option>Other</option></select></div><div class="field full"><label for="expense-note">Note (optional)</label><textarea id="expense-note" name="note"></textarea></div>`},
    private:{title:'Private health note',body:`<div class="field full"><label for="private-title">Title</label><input id="private-title" name="title" required /></div><div class="field full"><label for="private-text">Private note</label><textarea id="private-text" name="text" required></textarea></div><p class="modal-note field full">This note is stored in the encrypted family vault.</p>`},
    emergencyContact:{title:'Emergency contact',body:`<div class="field"><label for="contact-name">Name</label><input id="contact-name" name="name" required /></div><div class="field"><label for="contact-relation">Relationship</label><input id="contact-relation" name="relation" /></div><div class="field full"><label for="contact-phone">Phone number</label><input id="contact-phone" name="phone" type="tel" required /></div>`},
    profileEdit:{title:'Profile details',body:`<div class="field"><label for="member-name">Name</label><input id="member-name" name="name" required maxlength="50" value="${escapeHtml(active().name)}" /></div><div class="field"><label for="member-religion">Religion (optional)</label><select id="member-religion" name="religion">${religionOptions(active().religion||'')}</select></div><div class="field"><label for="member-relation">Relationship</label><input id="member-relation" name="relation" value="${escapeHtml(active().relation||'')}" /></div><div class="field"><label for="member-blood">Blood group</label><select id="member-blood" name="bloodGroup"><option value="">Unknown</option>${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(x=>`<option ${active().bloodGroup===x?'selected':''}>${x}</option>`).join('')}</select></div><div class="field"><label for="member-dob">Date of birth</label><input id="member-dob" name="dateOfBirth" type="date" value="${escapeHtml(active().dateOfBirth||'')}" /></div><div class="field full"><label for="member-allergies">Allergies</label><textarea id="member-allergies" name="allergies">${escapeHtml(active().allergies||'')}</textarea></div><div class="field full"><label for="member-conditions">Conditions</label><textarea id="member-conditions" name="conditions">${escapeHtml(active().conditions||'')}</textarea></div>`},
    caregiver:{title:'Caregiver handover',body:`<div class="field full"><label for="care-note">Care note for family member</label><textarea id="care-note" name="text" required placeholder="Write the instructions agreed with the family or clinician"></textarea></div><div class="field"><label for="care-date">Date</label><input id="care-date" name="date" type="date" value="${localDate()}" /></div><div class="field"><label for="care-person">Shared with</label><input id="care-person" name="person" /></div>`},
    symptom:{title:'Add symptom note',body:`<div class="field"><label for="symptom">Symptom or observation</label><input id="symptom" name="title" required /></div><div class="field"><label for="symptom-time">Date and time</label><input id="symptom-time" name="date" type="datetime-local" value="${localDateTimeValue()}" required /></div><div class="field"><label for="symptom-severity">Self-described severity</label><select id="symptom-severity" name="severity"><option>Not rated</option><option>Mild</option><option>Moderate</option><option>Severe</option></select></div><div class="field full"><label for="symptom-note">Note</label><textarea id="symptom-note" name="note"></textarea></div><p class="modal-note field full">This is a personal note, not symptom triage or medical advice.</p>`},
    water:{title:'Log water',body:`<div class="field"><label for="water-amount">Amount</label><input id="water-amount" name="amount" type="number" min="1" required placeholder="250" /></div><div class="field"><label for="water-unit">Unit</label><select id="water-unit" name="unit"><option>ml</option><option>cup</option></select></div><div class="field"><label for="water-time">Time</label><input id="water-time" name="time" type="time" /></div><p class="modal-note field full">Water log only; the app does not set a personal fluid target.</p>`},
  };
  if(kind==='document' && !driveAuthorized) {
    configs.document.body=configs.document.body.replace(/<div class="field full"><label for="doc-file">.*?<\/small><\/div>/,
      '<div class="notice field full"><strong>Google account required for report files</strong><p>You can save the report details on this device. File upload requires a connected Google account.</p><button type="button" class="secondary-button" data-auth="google">Connect Google account</button></div>');
  }
  const config=configs[kind]; if(!config)return;
  modal=`<div class="modal-backdrop" data-close><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-head"><h2 id="modal-title">${config.title}</h2><button class="icon-button" type="button" data-close aria-label="Close dialog">×</button></header><form class="form" id="data-form" data-kind="${kind}" data-edit-id="${escapeHtml(record?.id||'')}">${config.body}<div class="form-actions"><button type="button" class="secondary-button" data-close>${t('cancel')}</button><button type="submit" class="primary-button">${t('save')}</button></div></form></section></div>`;
  render();
  const form=document.querySelector('#data-form');
  if(kind==='reading' && form?.elements?.type) {
    const elements=form.elements;
    if(record) {
      const listed=[...elements.type.options].some(option=>option.value===record.type);
      elements.type.value=listed?record.type:'Custom test';
      elements.customTest.value=listed?'':record.type;
    }
    updateReadingFields(form,elements.type.value);
    if(record) {
      if(record.type==='Blood pressure') {
        [elements.systolic.value,elements.diastolic.value]=record.value.split('/');
      } else elements.value.value=record.value;
      for(const name of ['unit','pulse','note','condition','referenceRange']) elements[name].value=record[name]||'';
      elements.context.value=record.context||'Not specified';
      elements.readingTime.value=localDateTimeValue(new Date(record.time));
    }
  }
  if(kind==='document' && record && form?.elements) {
    for(const name of ['title','category','date','doctor','description','instructions','note']) {
      form.elements[name].value=record[name]||'';
    }
  }
  // Avoid raising the Android keyboard over the newly opened sheet; keep desktop
  // keyboard navigation convenient without forcing focus on touch devices.
  if(window.matchMedia?.('(min-width: 761px) and (pointer: fine)').matches) {
    document.querySelector('#data-form input, #data-form select, #data-form textarea')?.focus({preventScroll:true});
  }
}
function openQuickSheet(){modal=`<div class="modal-backdrop quick-sheet" data-close><section class="modal" role="dialog" aria-modal="true" aria-labelledby="quick-title"><header class="modal-head"><div><h2 id="quick-title">Kya jorein?</h2><p class="card-sub">Aapki family ke liye naya record</p></div><button class="icon-button" data-close aria-label="Close">×</button></header><div class="quick-sheet-grid">${[['reading','Reading','↗'],['medicine','Dawai','＋'],['document','Report','▤'],['appointment','Visit','▦'],['symptom','Symptom','♡'],['water','Paani','◌']].map(([id,label,icon])=>`<button class="quick-sheet-item" data-quick-modal="${id}"><span>${icon}</span>${label}</button>`).join('')}</div></section></div>`;render();}
const readingUnits = new Map([
  ['Blood sugar','mg/dL'], ['Temperature','°C'], ['Weight','kg'],
  ['Height','cm'], ['SpO₂','%'], ['Heart rate','bpm'], ['HbA1c','%']
]);
function updateReadingFields(form, type) {
  const groups=new Set(type==='Blood pressure'?['bp']:['result']);
  if(type==='Blood sugar') groups.add('sugar');
  if(type==='HbA1c') groups.add('a1c');
  if(type==='Custom test') groups.add('custom');
  for(const field of form.querySelectorAll('[data-reading-group]')) {
    const visible=groups.has(field.dataset.readingGroup);
    field.hidden=!visible;
    if(field.tagName==='FIELDSET') field.disabled=!visible;
    field.style.display=visible?'':'none';
    for(const input of field.querySelectorAll('input')) input.disabled=!visible;
  }
  form.elements.unit.value=readingUnits.get(type)||'';
  form.elements.value.value='';
  form.elements.referenceRange.value='';
  form.elements.value.inputMode=readingUnits.has(type)?'decimal':'text';
}
async function submitModal(form) {
  const data=new FormData(form),kind=form.dataset.kind,profileId=active().id;
  const collection=kind==='reading'?state.readings:kind==='document'?state.documents:null;
  const editId=form.dataset.editId;
  const original=editId?collection?.find(row=>row.id===editId&&row.profileId===profileId):null;
  if(editId&&!original) return toast('This record could not be found.');
  function applyRecord(fields) {
    if(original) Object.assign(original,fields);
    else collection.push({id:uid(),profileId,...fields});
  }
  if(kind==='reading') {
    const selectedType=String(data.get('type'));
    const type=selectedType==='Custom test'?String(data.get('customTest')||'').trim():selectedType;
    if(!type) return toast('Enter the test name.');
    const sys=String(data.get('systolic')||'').trim(),dia=String(data.get('diastolic')||'').trim();
    const bp=selectedType==='Blood pressure';
    const value=bp?(sys&&dia?`${sys}/${dia}`:''):String(data.get('value')||'').trim();
    if(!value) return toast(bp?'BP ke dono numbers enter karein.':'Reading value enter karein.');
    const timeValue=String(data.get('readingTime')||localDateTimeValue()),parsedDate=new Date(timeValue);
    if(Number.isNaN(parsedDate.getTime())) return toast('Date aur time check karein.');
    applyRecord({type,value,condition:String(data.get('condition')||'').trim(),referenceRange:String(data.get('referenceRange')||'').trim(),unit:bp?'mmHg':String(data.get('unit')||'').trim(),pulse:bp?String(data.get('pulse')||''):'',context:selectedType==='Blood sugar'?String(data.get('context')||''):'',note:String(data.get('note')||''),time:parsedDate.toISOString()});
  } else if(kind==='medicine') {
    const times=['time1','time2','time3'].map(name=>String(data.get(name)||'')).filter(Boolean);
    state.medicines.push({id:uid(),profileId,name:String(data.get('name')).trim(),strength:String(data.get('strength')||''),strengthUnit:String(data.get('strengthUnit')||''),dose:String(data.get('dose')).trim(),meal:String(data.get('meal')||''),times:[...new Set(times)].sort(),quantity:String(data.get('quantity')||''),frequency:String(data.get('frequency')),startDate:String(data.get('startDate')||localDate()),endDate:String(data.get('endDate')||''),refillDate:String(data.get('refillDate')||''),expiry:String(data.get('expiry')||''),doctor:String(data.get('doctor')||''),note:String(data.get('note')||''),createdAt:new Date().toISOString(),archived:false});
  } else if(kind==='appointment') {
    state.appointments.push({id:uid(),profileId,title:String(data.get('title')).trim(),date:String(data.get('date')),time:String(data.get('time')||''),place:String(data.get('place')||''),note:String(data.get('note')||'')});
  } else if(kind==='member') {
    const person={id:uid(),name:String(data.get('name')).trim(),relation:String(data.get('relation')),religion:String(data.get('religion')||''),bloodGroup:String(data.get('bloodGroup')||''),dateOfBirth:String(data.get('dateOfBirth')||''),allergies:String(data.get('allergies')||''),conditions:String(data.get('conditions')||''),emergencyContacts:[],createdAt:new Date().toISOString()}; state.profiles.push(person); state.activeProfileId=person.id;
  } else if(kind==='profileEdit') {
    Object.assign(active(),{name:String(data.get('name')).trim(),relation:String(data.get('relation')||''),religion:String(data.get('religion')||''),bloodGroup:String(data.get('bloodGroup')||''),dateOfBirth:String(data.get('dateOfBirth')||''),allergies:String(data.get('allergies')||''),conditions:String(data.get('conditions')||'')});
  } else if(kind==='document') {
    const file=data.get('file');
    let fileData=original?.fileData||'';
    let fileName=original?.fileName||'';
    if(file?.size) {
      if(!driveAuthorized||!state.settings.driveSync) return toast('Connect Google before uploading a report file.');
      const types={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'};
      const type=types[file.name.split('.').pop().toLowerCase()];
      if(!type||file.size>8*1024*1024) return toast('Choose a PDF, JPG or PNG up to 8 MB.');
      fileData=`data:${type};base64,${toBase64(new Uint8Array(await file.arrayBuffer()))}`;
      fileName=file.name;
      if(!state||active().id!==profileId) return;
    }
    applyRecord({title:String(data.get('title')).trim(),category:String(data.get('category')),date:String(data.get('date')||localDate()),note:String(data.get('note')||''),doctor:String(data.get('doctor')||'').trim(),description:String(data.get('description')||'').trim(),instructions:String(data.get('instructions')||'').trim(),fileName,fileData});
  } else if(kind==='vaccine') {
    state.vaccines.push({id:uid(),profileId,name:String(data.get('name')).trim(),dose:String(data.get('dose')||''),dueDate:String(data.get('dueDate')||''),date:String(data.get('date')||''),source:String(data.get('source')||''),batch:String(data.get('batch')||''),status:data.get('date')?'completed':'due',createdAt:new Date().toISOString()});
  } else if(kind==='growth') {
    state.growth.push({id:uid(),profileId,type:String(data.get('type')),value:String(data.get('value')),unit:String(data.get('unit')),date:String(data.get('date')||localDate())});
  } else if(kind==='expense') {
    state.expenses.push({id:uid(),profileId,title:String(data.get('title')).trim(),amount:String(data.get('amount')),date:String(data.get('date')||localDate()),category:String(data.get('category')),note:String(data.get('note')||'')});
  } else if(kind==='private') {
    state.privateItems.push({id:uid(),profileId,title:String(data.get('title')).trim(),text:String(data.get('text')).trim(),createdAt:new Date().toISOString()});
  } else if(kind==='emergencyContact') {
    active().emergencyContacts.push({id:uid(),name:String(data.get('name')).trim(),relation:String(data.get('relation')||''),phone:String(data.get('phone')).trim()});
  } else if(kind==='caregiver') {
    state.careNotes.push({id:uid(),profileId,text:String(data.get('text')).trim(),date:String(data.get('date')||localDate()),person:String(data.get('person')||'')});
  } else if(kind==='symptom') {
    state.symptoms.push({id:uid(),profileId,title:String(data.get('title')).trim(),date:String(data.get('date')||new Date().toISOString()),severity:String(data.get('severity')),note:String(data.get('note')||'')});
  } else if(kind==='water') {
    state.water.push({id:uid(),profileId,amount:String(data.get('amount')),unit:String(data.get('unit')),date:localDate(),time:String(data.get('time')||new Intl.DateTimeFormat(intlLocale(),{hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date()))});
  }
  const saved=await saveState(); if(!saved)return;
  modal=null; render(); toast('Record is device par save ho gaya.');
}
async function markDose(medId,time) {
  const previous=findDose(medId,time);
  if(previous?.status==='taken') return;
  state.doses.push({id:uid(),profileId:active().id,medId,date:localDate(),time,status:'taken',recordedAt:new Date().toISOString(),recordedBy:active().name});
  const med=state.medicines.find(m=>m.id===medId);
  if(med?.quantity && Number(med.quantity)>0) med.quantity=String(Number(med.quantity)-1);
  await saveState(); render(); toast(`${med?.name||'Dose'} — ${t('taken')}`);
}
async function setDoseStatus(medId,time,status) {
  const prior=findDose(medId,time);
  if(prior?.status==='taken') return;
  if(prior) { prior.status=status; prior.recordedAt=new Date().toISOString(); }
  else state.doses.push({id:uid(),profileId:active().id,medId,date:localDate(),time,status,recordedAt:new Date().toISOString(),recordedBy:active().name});
  if(status==='taken') {
    const med=state.medicines.find(m=>m.id===medId);
    if(med?.quantity && Number(med.quantity)>0) med.quantity=String(Number(med.quantity)-1);
  }
  await saveState();render();toast(status==='later'?'Dose baad mein ke liye mark hui.':status==='skipped'?'Dose skipped ke taur par record hui.':'Dose update ho gayi.');
}
async function undoDose(medId,time) {
  const dose=findDose(medId,time); if(!dose)return;
  if(dose.status==='taken') {
    const med=state.medicines.find(m=>m.id===medId);
    if(med?.quantity) med.quantity=String(Number(med.quantity)+1);
  }
  state.doses=state.doses.filter(d=>d!==dose);
  await saveState();render();toast('Dose action undo ho gaya.');
}
let backupInProgress=false;
async function backup(chooseDestination=false) {
  if(backupInProgress) return;
  backupInProgress=true;
  try {
    await saveQueue;
    let envelope=storedEnvelope();
    if(!state || !envelope) return toast('No backup is available.');
    if(envelope.guestKey) {
      const secret=window.prompt('Set a backup passphrase (at least 8 characters). You will need it to restore this backup.');
      if(secret===null) return;
      if(secret.length<8) return toast('Use at least 8 characters for your backup passphrase.');
      if(window.prompt('Confirm your backup passphrase')!==secret) return toast('The passphrases did not match.');
      const salt=crypto.getRandomValues(new Uint8Array(16));
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const snapshot=encoder.encode(JSON.stringify(state));
      const key=await deriveKey(secret,salt);
      const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,snapshot);
      envelope={version:1,salt:toBase64(salt),iv:toBase64(iv),ciphertext:toBase64(new Uint8Array(encrypted))};
    }
    const portable=JSON.stringify({app:'SehatGuard',version:1,createdAt:new Date().toISOString(),encryptedVault:envelope});
    const name=`Life-Care-${localDate()}.sgbackup`;
    const picker=window.Capacitor?.Plugins?.CloudBackup;
    if(chooseDestination && picker) {
      const {saved}=await picker.save({backup:portable,name});
      if(saved) toast('Encrypted backup saved to your selected location.');
      return;
    }
    const blob=new Blob([portable],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    toast('Encrypted backup downloaded. You can upload it to Google Drive.');
  } catch {
    toast('Backup could not be saved. Please try again.');
  } finally { backupInProgress=false; }
}
function confirmRestore(message) {
  const dialog=document.createElement('dialog');
  dialog.className='restore-confirm';
  dialog.innerHTML=`<form method="dialog"><h2>Restore backup?</h2><p>${escapeHtml(message)}</p><div class="confirm-actions"><button class="secondary-button" value="no" autofocus>No, cancel</button><button class="primary-button" value="yes">Yes, restore</button></div></form>`;
  document.body.append(dialog);
  return new Promise(resolve=>{
    dialog.addEventListener('close',()=>{
      const accepted=dialog.returnValue==='yes';
      dialog.remove();
      resolve(accepted);
    },{once:true});
    dialog.showModal();
  });
}
async function restore(file) {
  try {
    const backup=JSON.parse(await file.text());
    if(backup.app!=='SehatGuard'||!backup.encryptedVault) throw new Error('Invalid backup file');
    const secret=window.prompt('Backup restore karne ke liye vault passphrase enter karein:'); if(!secret)return;
    const unlocked=await decryptEnvelope(backup.encryptedVault,secret);
    if(!await confirmRestore(`${unlocked.state.profiles.length} profile(s) and ${unlocked.state.readings.length} reading(s) will replace this device vault. Continue?`))return;
    await deviceUnlockPlugin()?.disable();
    state=unlocked.state;normalizeState();delete state.settings.guest;delete state.settings.driveSync;vaultKey=unlocked.key;vaultSalt=unlocked.salt;passphrase=secret;await encryptState();render();toast('Encrypted backup restore ho gaya.');
  } catch(error){console.error(error);toast('Backup open nahi hua. Passphrase ya file check karein.');}
}
async function openDocument(id) {
  const doc=state.documents.find(d=>d.id===id); if(!doc)return;
  
  const attachment=/^data:(application\/pdf|image\/(?:jpeg|png));base64,([a-z0-9+/=]+)$/i.exec(doc.fileData||'');
  if(doc.fileData&&!attachment) return toast('This attachment could not be read.');
  const pdf=attachment?.[1].toLowerCase()==='application/pdf';
  const content=!attachment?'<p class="modal-note">No attachment saved with this report.</p>':pdf?'<div id="pdf-pages" class="pdf-pages" role="status">Opening PDF…</div>':`<img class="document-preview-image" alt="${escapeHtml(doc.title)}" src="${escapeHtml(doc.fileData)}">`;
  modal=`<div class="modal-backdrop" data-close><section class="modal document-preview" role="dialog" aria-modal="true" aria-labelledby="preview-title"><header class="modal-head"><div><h2 id="preview-title">${escapeHtml(doc.title)}</h2><p class="card-sub">${escapeHtml(doc.fileName)}</p></div><button class="icon-button" type="button" data-close aria-label="Close preview">×</button></header>${content}<div class="doctor-note-preview"><strong>${escapeHtml(doc.doctor||'')}</strong><p>${escapeHtml(doc.description||'')}</p><p>${escapeHtml(doc.instructions||'')}</p></div></section></div>`;
  render();
  if (!pdf) return;
  const viewer=document.querySelector('#pdf-pages');
  let task;
  try {
    const pdfjs=await import('./pdfjs/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc='./pdfjs/pdf.worker.mjs';
    task=pdfjs.getDocument({data:fromBase64(attachment[2]),isEvalSupported:false});
    const file=await task.promise;
    if(!viewer.isConnected) {await task.destroy();return;}
    const cleanup=new MutationObserver(()=>{
      if(!viewer.isConnected) {cleanup.disconnect();void task.destroy().catch(()=>{});}
    });
    cleanup.observe(app,{childList:true});
    viewer.textContent='';
    let pageNumber=1;
    const draw=async()=>{
      const page=await file.getPage(pageNumber);
      const canvas=document.createElement('canvas');
      const viewport=page.getViewport({scale:Math.min(2,1000/page.getViewport({scale:1}).width)});
      canvas.width=Math.ceil(viewport.width);
      canvas.height=Math.ceil(viewport.height);
      await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
      viewer.replaceChildren(canvas);
      if(file.numPages>1) {
        const controls=document.createElement('div');
        controls.className='pdf-controls';
        for(const [label,step] of [['Previous page',-1],['Next page',1]]) {
          const button=document.createElement('button');
          button.className='secondary-button';
          button.textContent=label;
          button.disabled=pageNumber+step<1||pageNumber+step>file.numPages;
          button.onclick=async()=>{for(const item of controls.querySelectorAll('button'))item.disabled=true;pageNumber+=step;try{await draw();}catch{viewer.textContent='This PDF page could not be opened.';}};
          controls.append(button);
        }
        viewer.append(controls);
      }
    };
    await draw();
  } catch {
    viewer.textContent='This PDF could not be opened. It may be damaged or password protected.';
    await task?.destroy();
  }
}
function printSummary() {
  const readings=state.readings.filter(r=>r.profileId===active().id).sort((a,b)=>a.time.localeCompare(b.time));
  const meds=state.medicines.filter(m=>m.profileId===active().id&&!m.archived);
  const reports=state.documents.filter(d=>d.profileId===active().id);
  const notes=`<html><head><title>Life Care doctor summary</title><style>body{font:16px Arial,sans-serif;padding:30px;color:#173a38}h1{font-size:24px}h2{margin-top:28px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:9px;border-bottom:1px solid #ddd}small{color:#555}</style></head><body><h1>Life Care — Health record summary</h1><p>Profile: ${escapeHtml(active().name)} · Generated: ${new Date().toLocaleString()}</p><p><small>Records supplied by the user. This summary is not a diagnosis or medical advice.</small></p><h2>Medicines</h2><table><tr><th>Name</th><th>Dose</th><th>Times</th></tr>${meds.map(m=>`<tr><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.dose)}</td><td>${m.times.map(fmtTime).join(', ')}</td></tr>`).join('')}</table><h2>Readings</h2><table><tr><th>Date</th><th>Type</th><th>Value</th><th>Note</th></tr>${readings.map(r=>`<tr><td>${new Date(r.time).toLocaleString()}</td><td>${escapeHtml(r.type)}</td><td>${escapeHtml(r.value)} ${escapeHtml(r.unit)}</td><td>${escapeHtml([r.note,r.condition,r.referenceRange].filter(Boolean).join(' · '))}</td></tr>`).join('')}</table><h2>Reports and clinician guidance</h2>${reports.map(d=>`<article><h3>${escapeHtml(d.title)} · ${escapeHtml(d.date)}</h3><p>${escapeHtml(d.doctor||'')}</p><p><strong>Description:</strong> ${escapeHtml(d.description||'Not entered')}</p><p><strong>Instructions:</strong> ${escapeHtml(d.instructions||'Not entered')}</p></article>`).join('')}<p><small>Share this document only with someone you choose.</small></p><script>window.onload=()=>window.print()<\/script></body></html>`;
  const w=window.open(); if(!w)return toast('Browser ne print window block ki.');w.document.write(notes);w.document.close();
}
app.addEventListener('click',async e=>{
  const deviceButton=e.target.closest('[data-device-unlock]');
  if(deviceButton) return handleDeviceUnlock(deviceButton);
  const auth=e.target.closest('[data-auth]');
  if(auth){
    if(auth.dataset.auth==='back') return welcomeView(storedEnvelope());
    if(auth.dataset.auth==='guest') {const envelope=storedEnvelope();if(envelope?.guestKey)return openGuest(envelope).catch(()=>toast('Unable to open guest records.'));return envelope?onboardingView(envelope,'guest'):guestNameView();}
    if(auth.dataset.auth==='email') return onboardingView(storedEnvelope(),'email');
    if(auth.dataset.auth==='google') return connectDrive();
  }
  const day=e.target.closest('[data-overview-day]');
  if(day){overviewDate=day.dataset.overviewDay;render();return;}
  const tab=e.target.closest('[data-tab]'); if(tab){pushNavigation();currentTab=tab.dataset.tab;familySection='';selectedMedicineId='';modal=null;render();return;}
  const familyView=e.target.closest('[data-family-view]'); if(familyView){pushNavigation();currentTab='family';familySection=familyView.dataset.familyView;modal=null;render();window.scrollTo?.(0,0);return;}
  const recordSection=e.target.closest('[data-record-section]'); if(recordSection){pushNavigation();recordsSection=recordSection.dataset.recordSection;render();return;}
  const dayButton=e.target.closest('[data-record-day-select]'); if(dayButton){pushNavigation();recordsDay=dayButton.dataset.recordDaySelect;recordsMode='daily';render();return;}
  const medFilter=e.target.closest('[data-med-filter]'); if(medFilter){medicineFilter=medFilter.dataset.medFilter;selectedMedicineId='';render();return;}
  const medDetail=e.target.closest('[data-med-detail]'); if(medDetail){pushNavigation();selectedMedicineId=medDetail.dataset.medDetail;render();return;}
  const quickModal=e.target.closest('[data-quick-modal]'); if(quickModal){openModal(quickModal.dataset.quickModal);return;}
  const modalButton=e.target.closest('[data-modal]'); if(modalButton){openModal(modalButton.dataset.modal);return;}
  const close=e.target.closest('[data-close]');
  // Only the backdrop itself or an explicit close button dismisses a dialog.
  if(close && (close === e.target || !close.classList.contains('modal-backdrop'))) {
    modal=null;
    render();
    return;
  }
  const action=e.target.closest('[data-action]'); if(!action)return;
  if(action.dataset.action==='choose-backup') {const input=document.querySelector('#backup-file');input.value='';input.click();return;}
  if(action.dataset.action==='edit-reading'||action.dataset.action==='edit-document') {
    const reading=action.dataset.action==='edit-reading';
    const record=(reading?state.readings:state.documents).find(row=>row.id===action.dataset.id&&row.profileId===active().id);
    if(record) openModal(reading?'reading':'document',record);
    return;
  }
  if(action.dataset.action==='quick-add') return openQuickSheet();
  if(action.dataset.action==='search'){currentTab='family';familySection='search';searchQuery='';render();return;}
  if(['family-back','medicine-back','records-back','go-back'].includes(action.dataset.action))return goBack(action.dataset.fallback||'today');
  if(action.dataset.action==='stock'){const med=state.medicines.find(m=>m.id===action.dataset.id);if(med){const n=Math.max(0,(Number(med.quantity)||0)+Number(action.dataset.change));med.quantity=String(n);await saveState();render();}return;}
  if(action.dataset.action==='vaccine-done'){const v=state.vaccines.find(x=>x.id===action.dataset.id);if(v){v.status='completed';v.date=localDate();await saveState();render();toast('Vaccine date saved.');}return;}
  if(action.dataset.action==='view-reading'){currentTab='records';recordsSection='vitals';familySection='';render();return;}
  if(action.dataset.action==='language-settings'){pushNavigation();currentTab='family';familySection='';render();document.querySelector('#language')?.scrollIntoView({block:'center'});return;}
  if(action.dataset.action==='scroll-settings'){setTimeout(()=>document.querySelector('#language')?.scrollIntoView({behavior:'smooth',block:'center'}),0);return;}
  if(action.dataset.action==='dose') return markDose(action.dataset.med,action.dataset.time);
  if(action.dataset.action==='dose-status') return setDoseStatus(action.dataset.med,action.dataset.time,action.dataset.status);
  if(action.dataset.action==='undo-dose') return undoDose(action.dataset.med,action.dataset.time);
  if(action.dataset.action==='lock') return lockVault();
  if(action.dataset.action==='restore-drive') return connectDrive({restoreOnly:true});
  if(action.dataset.action==='disconnect-drive'){state.settings.driveSync=false;driveAuthorized=false;clearTimeout(driveTimer);await drivePlugin()?.disconnect();await saveState();render();return;}
  if(action.dataset.action==='cloud-backup') return backup(true);
  if(action.dataset.action==='backup') return backup();
  if(action.dataset.action==='print') return printSummary();
  if(action.dataset.action==='open-doc') return openDocument(action.dataset.id);
  if(action.dataset.action==='switch-profile'){state.activeProfileId=action.dataset.id;await saveState();render();return;}
  if(action.dataset.action==='archive-med'){const med=state.medicines.find(m=>m.id===action.dataset.id);if(med){med.archived=!med.archived;if(!med.archived){medicineFilter='active';if(med.endDate&&med.endDate<localDate())med.endDate='';}selectedMedicineId='';await saveState();render();toast(med.archived?'Medicine course completed.':'Medicine moved to active.');}return;}
  if(action.dataset.action==='delete-reading'){state.readings=state.readings.filter(r=>r.id!==action.dataset.id);await saveState();render();return;}
  if(action.dataset.action==='delete-doc'){state.documents=state.documents.filter(d=>d.id!==action.dataset.id);await saveState();render();return;}
});
app.addEventListener('submit',async e=>{if(e.target.id==='data-form'){e.preventDefault();try{await submitModal(e.target);}catch(error){console.error(error);toast('Record save nahi hua. Date, file aur device storage check karein.');}return;}if(e.target.id==='search-form'){e.preventDefault();searchQuery=String(new FormData(e.target).get('query')||'');if(currentTab!=='family'||familySection!=='search')pushNavigation();currentTab='family';familySection='search';render();}});
app.addEventListener('change',async e=>{
  if(e.target.id==='startup-language'){rememberLanguage(e.target.value);welcomeView(storedEnvelope());return;}
  if(e.target.id==='overview-date'&&e.target.value){overviewDate=e.target.value;render();return;}
  if(e.target.name==='type' && e.target.form?.dataset.kind==='reading') {
    updateReadingFields(e.target.form,e.target.value);
    return;
  }
  if(e.target.id==='profile-switch'){state.activeProfileId=e.target.value;familySection='';selectedMedicineId='';await saveState();render();}
  if(e.target.id==='language'){state.settings.lang=e.target.value;rememberLanguage(e.target.value);await saveState();render();}
  if(e.target.id==='screen-lock'){state.settings.screenLock=e.target.value==='on';await saveState();return;}
  if(e.target.id==='theme'){state.settings.theme=e.target.value;await saveState();render();}
  if(e.target.matches('[data-record-mode]')){recordsMode=e.target.value;render();}
  if(e.target.matches('[data-record-day]')&&e.target.value){recordsDay=e.target.value;render();}
  if(e.target.matches('[data-record-month]')&&e.target.value){recordsMonth=e.target.value;recordsDay=`${recordsMonth}-01`;render();}
  if(e.target.matches('[data-record-year]')&&e.target.value){recordsYear=Number(e.target.value)||new Date().getFullYear();render();}
  if(e.target.id==='doc-file') {const file=e.target.files?.[0],label=document.querySelector('#file-selected');if(label)label.textContent=file?`${file.name} · ${Math.ceil(file.size/1024)} KB${file.size>8*1024*1024?' — file is too large':''}`:(UI_TRANSLATIONS[resolvedLanguage()]?.['No file selected. Choose a file in the Android system picker.']||'No file selected. Choose a file in the Android system picker.');}
  if(e.target.dataset.action==='restore'&&e.target.files?.[0]) await restore(e.target.files[0]);
  if(e.target.dataset.action==='dose-choice'&&e.target.value){await setDoseStatus(e.target.dataset.med,e.target.dataset.time,e.target.value);}
});
async function boot() {
  if('serviceWorker' in navigator && location.protocol!=='file:') navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
  const envelope=await loadEnvelope();
  app.innerHTML=`<section class="splash-screen"><div class="splash-mark">+</div><h1>Life Care</h1><p>Your family’s health, in one place.</p><span class="loading-track"><i></i></span></section>`;
  localizeAppMarkup();
  setTimeout(()=>{if(envelope?.guestKey)void openGuest(envelope).catch(()=>toast('Unable to open guest records.'));else welcomeView(envelope);},650);
  setInterval(()=>{
    if(state && !modal && currentTab==='today' && !document.hidden && !['INPUT','SELECT','TEXTAREA','BUTTON'].includes(document.activeElement?.tagName)) render();
    if(!state||!('Notification' in window)||Notification.permission!=='granted')return;
    const now=new Date(),minute=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    for(const item of todayDoses()) if(item.time===minute&&!item.action) new Notification('Life Care',{body:'Aaj ke kaam check karein.',tag:`${item.medicine.id}-${localDate()}-${minute}`});
  },30000);
}
boot();
