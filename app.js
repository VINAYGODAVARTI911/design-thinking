const main = document.querySelector('#main');
const nav = document.querySelector('#navigation');
const dialog = document.querySelector('#dialog');
const status = document.querySelector('#status');
const memory = {};
function get(key, fallback) {
  if (key in memory) return memory[key];
  try { return JSON.parse(localStorage.getItem('ffh-' + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  memory[key] = value;
  try { localStorage.setItem('ffh-' + key, JSON.stringify(value)); } catch {}
}
const hosted = Boolean(document.querySelector('meta[name="ffh-backend"]'));
const hostedUrl = 'https://far-from-home-campus-guide.bloomyflounder64.chatgpt.site';
let remoteState = null;
let activityError = false;
let pending = false;
let lang = get('language','en');
let category = 0;
let query = '';
let editing = false;
const t = (en, fr) => lang === 'fr' ? fr : en;
const pages = [
  ['phrases','Phrases','Phrases','Find everyday phrases in Hindi and Punjabi.','Trouvez des phrases utiles en hindi et en pendjabi.'],
  ['buddy','My Buddy','Mon binôme','Meet a student who can help you settle in.','Rencontrez un étudiant qui vous aidera à vous installer.'],
  ['help','Who to Ask','À qui demander','Find campus support by problem.','Trouvez de l’aide sur le campus selon votre problème.'],
  ['week','This Week','Cette semaine','Share a meal and meet other students.','Partagez un repas et rencontrez d’autres étudiants.']
];
const categories = [
  ['Mess / food','Repas'], ['Shop','Achats'], ['Auto / transport','Transport'], ['Hostel office','Résidence'], ['Health','Santé']
];
const phrases = [
  [0,'Is this vegetarian?','Est-ce végétarien ?','क्या यह शाकाहारी है?','Kya yeh shaakaahaari hai?','ਕੀ ਇਹ ਸ਼ਾਕਾਹਾਰੀ ਹੈ?','Ki eh shaakaahaari hai?'],
  [0,'Less spicy, please.','Moins épicé, s’il vous plaît.','कम मिर्च, कृपया।','Kam mirch, kripya.','ਘੱਟ ਮਿਰਚ ਪਾਓ ਜੀ।','Ghatt mirch paao ji.'],
  [1,'How much does this cost?','Combien ça coûte ?','यह कितने का है?','Yeh kitne ka hai?','ਇਹ ਕਿੰਨੇ ਦਾ ਹੈ?','Eh kinne da hai?'],
  [2,'Please stop here.','Arrêtez-vous ici, s’il vous plaît.','कृपया यहाँ रोकिए।','Kripya yahaan rokiye.','ਇੱਥੇ ਰੋਕੋ ਜੀ।','Itthe roko ji.'],
  [3,'Where is the hostel office?','Où est le bureau de la résidence ?','हॉस्टल का दफ़्तर कहाँ है?','Hostel ka daftar kahaan hai?','ਹੋਸਟਲ ਦਾ ਦਫ਼ਤਰ ਕਿੱਥੇ ਹੈ?','Hostel da daftar kitthe hai?'],
  [4,'I feel unwell.','Je ne me sens pas bien.','मेरी तबीयत ठीक नहीं है।','Meri tabiyat theek nahin hai.','ਮੇਰੀ ਤਬੀਅਤ ਠੀਕ ਨਹੀਂ ਹੈ।','Meri tabiyat theek nahin hai.']
];
const support = [
  ['I feel unwell','Je ne me sens pas bien','Ask the campus Health Centre. At night, your hostel warden can help you reach campus support.','Adressez-vous au centre de santé. La nuit, le responsable de la résidence peut vous orienter.'],
  ['I lost my ID card','J’ai perdu ma carte étudiante','Ask student services how to report a missing ID and request a replacement.','Demandez aux services étudiants comment signaler la perte et obtenir une nouvelle carte.'],
  ['I need a SIM card','J’ai besoin d’une carte SIM','Ask International Affairs about local providers and which documents you may need.','Demandez au bureau des relations internationales quels fournisseurs et documents utiliser.'],
  ['I have a hostel room problem','J’ai un problème dans ma chambre','Tell your hostel office or warden what happened and give your room number.','Expliquez le problème au responsable de votre résidence et indiquez votre numéro de chambre.']
];
const interests = [['football','Football','Football'],['music','Music','Musique'],['food','Food','Cuisine'],['games','Games','Jeux']];
const languages = [['en','English','Anglais'],['fr','French','Français'],['hi','Hindi','Hindi'],['pa','Punjabi','Pendjabi']];
const label = page => t(page[1],page[2]);
const button = (text, action, style = '') => `<button type="button" class="btn ${style}" data-action="${action}">${text}</button>`;
const title = (heading, description) => `<header class="page-title"><a class="back" href="#home">${t('Back to home','Retour à l’accueil')}</a><h1>${heading}</h1><p>${description}</p></header>`;
function home() {
  return `<section class="hero"><div class="hero-copy">
    <p class="eyebrow">${t('Welcome to LPU','Bienvenue à LPU')}</p>
    <h1>${t('Find your feet<br><em>far from home.</em>','Trouvez vos repères<br><em>loin de chez vous.</em>')}</h1>
    <p>${t('A practical guide for your first weeks on campus. Find the words, people, and places you need to get settled.','Un guide pratique pour vos premières semaines sur le campus. Trouvez les mots, les personnes et les lieux qui vous aideront à vous installer.')}</p>
  </div></section>
  <section aria-labelledby="start"><div class="section-title"><h2 id="start">${t('What do you need today?','De quoi avez-vous besoin ?')}</h2></div>
  <div class="tiles">${pages.map(page => `<a class="tile" href="#${page[0]}"><h3>${label(page)}</h3><p>${t(page[3],page[4])}</p></a>`).join('')}</div></section>
  <section class="feature"><div><h2>Home Table</h2><p>${t('Friday, 7 pm · Hostel common room · Sample event','Vendredi, 19 h · Salle commune de la résidence · Événement fictif')}</p></div><a class="btn ghost" href="#week">${t('See the event','Voir l’événement')}</a></section>`;
}
function phraseResults() {
  const q = query.trim().toLocaleLowerCase();
  return phrases.map((phrase, index) => ({phrase,index})).filter(({phrase}) =>
    q ? phrase.slice(1).some(text => text.toLocaleLowerCase().includes(q)) : phrase[0] === category)
    .map(({phrase:[,en,fr,hi,hiRoman,pa,paRoman],index}) => `<article class="panel">
      <h3>${t(en,fr)}</h3><div class="phrase-script"><p lang="hi">${hi}</p><p lang="pa">${pa}</p></div>
      <p class="micro">${hiRoman}<br>${paRoman}</p><div class="actions">
      ${button(t('Show this in Hindi','Afficher en hindi'),'phrase-hi-'+index)}
      ${button(t('Show in Punjabi','Afficher en pendjabi'),'phrase-pa-'+index,'ghost')}</div></article>`).join('')
    || `<p>${t('No phrases found. Try a different word.','Aucune phrase trouvée. Essayez un autre mot.')}</p>`;
}
function phrasePage() {
  return title(label(pages[0]),t('Pick a situation or search for a phrase. Open a large version to show someone.','Choisissez une situation ou cherchez une phrase. Agrandissez-la pour la montrer.')) + `
    <label class="field" for="phrase-search">${t('Search all phrases','Chercher dans toutes les phrases')}<input type="search" id="phrase-search"></label>
    <div class="filters">${categories.map(([en,fr],i) => `<button type="button" class="filter" aria-pressed="${!query && i===category}" data-action="category-${i}">${t(en,fr)}</button>`).join('')}</div>
    <div id="phrase-results" class="list" aria-live="polite">${phraseResults()}</div>`;
}
function storageInfo(page) {
  if (!hosted) return '<p class="micro"><a href="'+hostedUrl+'#'+page+'">'+t('Open the database-backed version','Ouvrir la version avec base de données')+'</a></p>';
  if (remoteState) return '';
  return activityError ? '<p>'+t('Saved activity could not load.','Les données enregistrées sont indisponibles.')+'</p>'+button(t('Try again','Réessayer'),'retry','ghost') : '<p role="status">'+t('Loading saved activity…','Chargement des données…')+'</p>';
}
const activity = (key, fallback) => hosted ? remoteState?.[key] ?? fallback : get(key,fallback);
async function requestActivity(path, data) {
  const options = data === undefined ? {} : {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)};
  const response = await fetch('/api/'+path, {...options, cache:'no-store', redirect:'error'});
  if (!response.ok) throw Error('Activity request failed');
  return response.json();
}
async function loadActivity() {
  if (!hosted || pending) return;
  pending = true;
  activityError = false;
  try { remoteState = await requestActivity('state'); }
  catch { activityError = true; }
  finally { pending = false; }
  if (['#buddy','#week'].includes(location.hash)) render();
}
async function changeActivity(path, data, applyLocal, onSuccess, control) {
  if (pending) return;
  pending = true;
  if (control) control.disabled = true;
  const error = document.querySelector('#activity-error');
  if (error) error.textContent = '';
  try {
    if (hosted) remoteState = await requestActivity(path, data);
    else applyLocal();
    onSuccess();
  } catch {
    const error = document.querySelector('#activity-error');
    if (error) error.textContent = t('Could not save. Please try again.','Enregistrement impossible. Réessayez.');
  } finally {
    pending = false;
    if (control) control.disabled = false;
  }
}
function buddyPage() {
  const buddy = activity('buddy',null);
  const stages = [t('Requested','Demande reçue'),t('Matched','Binôme trouvé'),t('Meet-up 1 of 3','Rencontre 1 sur 3')];
  const form = `<form id="buddy-form" class="panel">
    <h2>${buddy ? t('Edit preferences','Modifier vos préférences') : t('Request a buddy','Demander un binôme')}</h2>
    <label class="field">${t('Preferred language','Langue préférée')}<select name="language">${languages.map(([id,en,fr])=>`<option value="${id}" ${buddy?.language===id?'selected':''}>${t(en,fr)}</option>`).join('')}</select></label>
    <fieldset><legend>${t('Interests (optional)','Centres d’intérêt (facultatif)')}</legend><div class="checks">${interests.map(([id,en,fr])=>`<label><input type="checkbox" name="interest" value="${id}" ${buddy?.interests.includes(id)?'checked':''}> ${t(en,fr)}</label>`).join('')}</div></fieldset>
    <div class="actions"><button class="btn">${buddy?t('Save changes','Enregistrer'):t('Request a buddy','Demander un binôme')}</button>${buddy ? button(t('Cancel edits','Annuler'),'cancel-edit','ghost') : ''}</div></form>`;
  const progress = buddy && `<section class="panel"><h2>${t('Your buddy status','État de votre demande')}</h2>
    <ol class="progress">${stages.map((stage,i)=>`<li ${buddy.stage===i?'aria-current="step"':''}>${stage}</li>`).join('')}</ol>
    ${buddy.stage===2?`<div class="confirm"><strong>${t('Sample meet-up','Exemple de rencontre')}</strong><p>${t('Saturday, 4 pm · Hostel common room','Samedi, 16 h · Salle commune de la résidence')}</p><p>${t('Meet your buddy at the entrance.','Retrouvez votre binôme à l’entrée.')}</p></div>`:''}
    <div class="actions">${buddy.stage<2?button(buddy.stage===0?t('Simulate a match','Simuler un binôme'):t('Preview first meet-up','Voir la première rencontre'),'advance'):''}
    ${button(t('Change preferences','Modifier les préférences'),'edit','ghost')}${button(t('Stop buddy','Arrêter'),'stop','ghost')}</div></section>`;
  return title(label(pages[1]),t('Get to know a student through up to three informal meet-ups. You can change or stop at any time.','Faites connaissance lors de trois rencontres informelles au maximum. Vous pouvez modifier ou arrêter à tout moment.'))
    + `<div class="columns">${hosted&&!remoteState?storageInfo('buddy'):!buddy||editing?form:progress}<aside class="panel"><h2>${t('How it works','Comment ça marche')}</h2><p>${t('Choose a language and any shared interests. A buddy can help you get oriented and meet other students.','Choisissez une langue et des intérêts communs. Votre binôme peut vous aider à vous orienter et à rencontrer d’autres étudiants.')}</p><p class="micro">${hosted?t('Requests are saved to your account. Matching and meet-ups are previews.','Les demandes sont enregistrées dans votre compte. Les rencontres sont simulées.'):t('Demo only. No student is contacted.','Démonstration. Aucun étudiant n’est contacté.')}</p>${hosted?'':storageInfo('buddy')}</aside></div>`;
}
function helpPage() {
  return title(label(pages[2]),t('Start with what happened to find where to ask for help.','Partez de votre problème pour trouver à qui demander de l’aide.')) + `
    <section class="panel emergency"><div><h2>${t('Emergency','Urgence')}</h2><p>${t('For an emergency in India, call 112. On campus, alert your hostel warden when safe.','En cas d’urgence en Inde, composez le 112. Sur le campus, prévenez le responsable de la résidence dès que possible.')}</p></div><a class="btn danger" href="tel:112">${t('Call 112','Appeler le 112')}</a></section>
    <div class="list">${support.map(([en,fr,answerEn,answerFr])=>`<details class="panel"><summary>${t(en,fr)}</summary><p>${t(answerEn,answerFr)}</p></details>`).join('')}</div>
    <p class="micro"><a href="https://www.mha.gov.in/emergency-response-support-system-erss" target="_blank" rel="noopener">${t('Official information about 112','Informations officielles sur le 112')}</a></p>`;
}
function weekPage() {
  const joined = activity('joined',false);
  return title(label(pages[3]),t('Meet other students over a meal. Come on your own or bring a friend.','Rencontrez d’autres étudiants autour d’un repas. Venez seul ou avec un ami.')) + `
    <section class="panel event"><p class="micro">${t('Sample event','Événement fictif')}</p><h2>Home Table</h2>
    <p><strong>${t('Friday, 7 pm · Hostel common room','Vendredi, 19 h · Salle commune de la résidence')}</strong></p>
    <p>${t('On the menu: Sri Lankan kottu. Indian and international students are welcome.','Au menu : kottu sri-lankais. Les étudiants indiens et internationaux sont les bienvenus.')}</p>
    <div class="tags"><span class="tag">${t('Free','Gratuit')}</span><span class="tag">${t('Vegetarian option','Option végétarienne')}</span></div>
    ${hosted&&!remoteState?storageInfo('week'):joined?`<div class="confirm"><strong>${t('Demo RSVP saved','Inscription fictive enregistrée')}</strong><p>${t('Friday, 7 pm · Hostel common room. Look for the Home Table when you arrive.','Vendredi, 19 h · Salle commune de la résidence. Cherchez la Home Table en arrivant.')}</p></div>${button(t('Cancel RSVP','Annuler ma réponse'),'leave','ghost')}`:button(t('I’ll come','Je viendrai'),'join')}${hosted?'':storageInfo('week')}</section>`;
}
function about() {
  return title(t('About this prototype','À propos du prototype'),t('An INT335 Design Thinking project by Team 12 for international students at Lovely Professional University.','Un projet INT335 de l’équipe 12 destiné aux étudiants internationaux de Lovely Professional University.'))+`
    <div class="columns"><section class="panel"><h2>${t('What the team heard','Ce que l’équipe a entendu')}</h2><ul>
    <li>${t('4 of 4 interviewees mentioned the language barrier.','4 personnes sur 4 ont évoqué la barrière de la langue.')}</li>
    <li>${t('3 of 4 found it hard to make friends at first.','3 sur 4 ont eu du mal à se faire des amis au début.')}</li>
    <li>${t('3 of 4 missed family, friends, or food from home.','3 sur 4 regrettaient leur famille, leurs amis ou les plats de chez eux.')}</li></ul>
    <p>${t('The simulated usability retest reported 9 of 10 successes, up from 6 of 10 in the first round.','Le test simulé a compté 9 réussites sur 10, contre 6 sur 10 au premier essai.')}</p></section>
    <section class="panel"><h2>${t('Using this demo','Utiliser cette démo')}</h2><p>${hosted?t('Buddy requests and sample RSVPs are saved to your account.','Les demandes et inscriptions fictives sont enregistrées dans votre compte.'):t('Buddy and event activity stays in this browser. The example phrases still need native-speaker review.','Les demandes et les inscriptions restent dans ce navigateur. Les phrases doivent encore être relues par des locuteurs natifs.')}</p></section></div>`;
}
const views = {home,phrases:phrasePage,buddy:buddyPage,help:helpPage,week:weekPage,about};
function render(focus = false) {
  const hash = location.hash.slice(1);
  const page = Object.hasOwn(views,hash) ? hash : 'home';
  document.documentElement.lang = lang;
  document.querySelector('.skip').textContent = t('Skip to content','Aller au contenu');
  document.querySelector('#about-link').textContent = t('About this prototype','À propos du prototype');
  nav.setAttribute('aria-label', t('Main navigation','Navigation principale'));
  for (const id of ['en','fr']) document.getElementById(id).setAttribute('aria-pressed',String(lang===id));
  nav.innerHTML = [['home','Home','Accueil'],...pages].map(item=>`<a href="#${item[0]}" ${page===item[0]?'aria-current="page"':''}>${label(item)}</a>`).join('');
  main.innerHTML = views[page]() + (['buddy','week'].includes(page)?'<p id="activity-error" role="alert" class="micro"></p>':'');
  const search = main.querySelector('#phrase-search');
  if (search) search.value = query;
  if (focus) {
    main.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
function update(action, message = '') {
  render();
  const control = action && main.querySelector('[data-action="'+action+'"]');
  (control || main.querySelector('button') || main).focus({preventScroll:true});
  status.textContent = message;
}
function showModal(title, content, large = false) {
  dialog.classList.toggle('show-phrase',large);
  dialog.innerHTML = `<div class="modal-card"><div class="modal-top">${button(t('Close','Fermer'),'close','ghost')}</div><h2 id="dialog-title">${title}</h2>${content}</div>`;
  dialog.showModal();
}
document.querySelector('.skip').addEventListener('click',event=>{ event.preventDefault(); main.focus(); });
window.addEventListener('hashchange',() => {
  if (location.hash === '#main') return;
  editing = false;
  if (dialog.open) dialog.close();
  render(true);
  if (!remoteState && ['#buddy','#week'].includes(location.hash)) void loadActivity();
});
document.querySelectorAll('.languages button').forEach(control=>control.addEventListener('click',()=>{
  lang = control.id;
  save('language',lang);
  render();
}));
main.addEventListener('input',event=>{
  if(event.target.id !== 'phrase-search') return;
  query = event.target.value;
  main.querySelector('#phrase-results').innerHTML = phraseResults();
  main.querySelectorAll('.filter').forEach((item,i)=>item.setAttribute('aria-pressed',String(!query && category===i)));
});
main.addEventListener('submit',event=>{
  if(event.target.id !== 'buddy-form') return;
  event.preventDefault();
  const data = new FormData(event.target);
  const old = activity('buddy',null);
  const preferences = {language:data.get('language'),interests:data.getAll('interest')};
  void changeActivity('buddy',preferences,()=>save('buddy',{...preferences,stage:old?.stage??0}),()=>{
    editing = false;
    update('edit',old?t('Preferences saved.','Préférences enregistrées.'):t('Buddy request saved.','Demande enregistrée.'));
  },event.submitter);
});
document.addEventListener('click',event=>{
  const control = event.target.closest('[data-action]');
  if (!control) return;
  const action = control.dataset.action;
  if (action.startsWith('category-')) {
    category = Number(action.slice(9));
    query = '';
    update(action);
    return;
  }
  if (action.startsWith('phrase-')) {
    const [,code,id] = action.split('-');
    const [,en,fr,hi,hiRoman,pa,paRoman] = phrases[Number(id)];
    const hindi = code === 'hi';
    showModal(t(en,fr),`<div class="projected"><strong lang="${code}">${hindi?hi:pa}</strong><p>${hindi?hiRoman:paRoman}</p></div><a class="back" href="#help">${t('Still need help?','Besoin d’aide ?')}</a>`,true);
    return;
  }
  switch(action) {
    case 'close': dialog.close(); break;
    case 'edit': editing = true; update('cancel-edit'); break;
    case 'cancel-edit': editing = false; update('edit'); break;
    case 'stop':
      showModal(t('Stop your buddy request?','Arrêter votre demande ?'),`<p>${t('You can start again whenever you like.','Vous pourrez recommencer quand vous le souhaitez.')}</p>${button(t('Stop buddy','Arrêter'),'confirm-stop','danger')}`);
      break;
    case 'retry': void loadActivity(); break;
    case 'confirm-stop':
      dialog.close();
      void changeActivity('buddy/cancel',{},()=>save('buddy',null),()=>update('',t('Buddy request stopped.','Demande arrêtée.')),control);
      break;
    case 'advance': {
      const buddy = activity('buddy',null);
      if (!buddy) break;
      void changeActivity('buddy/preview',{stage:buddy.stage},()=>save('buddy',{...buddy,stage:Math.min(2,buddy.stage+1)}),()=>update('advance',t('Preview status updated.','État de la simulation mis à jour.')),control);
      break;
    }
    case 'join':
    case 'leave': {
      const joined = action === 'join';
      void changeActivity('rsvp',{joined},()=>save('joined',joined),()=>update(joined?'leave':'join',joined?t('Demo RSVP saved.','Inscription fictive enregistrée.'):t('Demo RSVP cancelled.','Inscription fictive annulée.')),control);
      break;
    }
  }
});
render();
if (['#buddy','#week'].includes(location.hash)) void loadActivity();