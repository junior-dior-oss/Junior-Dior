(() => {
const app = document.getElementById('app');
const accountActions = document.getElementById('account-actions');
const toastBox = document.getElementById('toast');
document.getElementById('year').textContent = new Date().getFullYear();
const config = window.JXD_CONFIG || {};
const configured = config.SUPABASE_URL?.startsWith('https://') && !config.SUPABASE_URL.includes('TON-PROJET') && config.SUPABASE_ANON_KEY && !config.SUPABASE_ANON_KEY.includes('TA_CLE');
const supabase = configured && window.supabase ? window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY) : null;
let session = null, profile = null, page = 'home', projectsCache = [];
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(msg){toastBox.textContent=msg;toastBox.classList.add('show');setTimeout(()=>toastBox.classList.remove('show'),2600)}
function setupNotice(){return `<div class="notice">Le site est prêt côté interface. Pour activer les comptes et les projets partagés, configure Supabase avec les étapes du fichier README.</div>`}
function headerAccount(){
 if(session){accountActions.innerHTML=`<button class="btn ghost" data-page="dashboard">Mon espace</button><button class="btn" id="logout">Déconnexion</button>`}
 else accountActions.innerHTML=`<button class="btn ghost" data-page="auth">Connexion</button><button class="btn primary" data-page="auth">Créer un compte</button>`;
}
function navigate(next){page=next;history.pushState({page},'',next==='home'?'/':'/'+next);render()}
window.addEventListener('popstate',()=>{page=location.pathname.split('/')[1]||'home';render()});
document.addEventListener('click', async e=>{
 const nav=e.target.closest('[data-page]'); if(nav){e.preventDefault();navigate(nav.dataset.page);document.querySelector('nav').classList.remove('open');return}
 if(e.target.id==='logout'){if(supabase) await supabase.auth.signOut();session=null;profile=null;headerAccount();navigate('home')}
 const del=e.target.closest('[data-delete]'); if(del) await deleteProject(del.dataset.delete);
 const approve=e.target.closest('[data-approve]'); if(approve) await moderate(approve.dataset.approve,'approved');
 const reject=e.target.closest('[data-reject]'); if(reject) await moderate(reject.dataset.reject,'rejected');
});
document.getElementById('menu-toggle').addEventListener('click',()=>document.querySelector('nav').classList.toggle('open'));
async function loadSession(){
 if(!supabase)return;
 const {data}=await supabase.auth.getSession();session=data.session;
 supabase.auth.onAuthStateChange((_event,s)=>{session=s;headerAccount();if(page==='dashboard'||page==='admin')render()});
 if(session){const {data:p}=await supabase.from('profiles').select('display_name,role').eq('id',session.user.id).maybeSingle();profile=p}
 headerAccount();
}
function home(){return `<section class="hero"><div class="eyebrow">WELCOME TO THE NEXT GENERATION</div><h1>Build. Share.<br><span class="gradient">Create without limits.</span></h1><p class="lead">JUNIOR X DEV rassemble les bots, scripts, API et ressources des développeurs dans une seule plateforme.</p><div class="actions"><button class="btn primary" data-page="market">Explorer la marketplace ↗</button><button class="btn" data-page="developers">Espace développeur</button></div></section><div class="section-head"><div><div class="eyebrow">THE ECOSYSTEM</div><h2>Un espace. Plusieurs possibilités.</h2></div></div><div class="grid"><article class="card"><div class="symbol">⌘</div><h3>Marketplace</h3><p>Découvre des projets partagés par la communauté.</p></article><article class="card"><div class="symbol">＋</div><h3>Developer space</h3><p>Soumets tes créations et suis leur validation.</p></article><article class="card"><div class="symbol">◈</div><h3>Secure by design</h3><p>Des règles de publication et une modération des projets.</p></article></div>${!supabase?`<div style="margin-top:24px">${setupNotice()}</div>`:''}`}
async function getProjects(mode='public'){
 if(!supabase)return [];
 let q=supabase.from('projects').select('id,name,category,description,project_url,status,created_at,owner_id').order('created_at',{ascending:false});
 if(mode==='public')q=q.eq('status','approved');
 if(mode==='mine')q=q.eq('owner_id',session.user.id);
 if(mode==='pending')q=q.eq('status','pending');
 const {data,error}=await q.limit(100);if(error){toast(error.message);return []}return data||[];
}
function projectCards(items, admin=false){
 if(!items.length)return `<div class="empty">Aucun projet à afficher pour le moment.</div>`;
 return `<div class="grid">${items.map(p=>`<article class="card project"><span class="tag">${esc(p.category)} · ${esc(p.status||'approved')}</span><h3>${esc(p.name)}</h3><div class="desc">${esc(p.description)}</div>${p.project_url?`<a class="btn" href="${esc(p.project_url)}" target="_blank" rel="noopener noreferrer">Voir le projet ↗</a>`:''}<div class="meta">Ajouté le ${new Date(p.created_at).toLocaleDateString('fr-FR')}</div>${admin?`<div class="actions"><button class="btn primary" data-approve="${esc(p.id)}">Valider</button><button class="btn danger" data-reject="${esc(p.id)}">Refuser</button></div>`:(!admin&&session&&p.owner_id===session.user.id&&p.status==='pending'?`<button class="btn danger" data-delete="${esc(p.id)}">Retirer ma demande</button>`:'')}</article>`).join('')}</div>`;
}
async function market(){const items=await getProjects('public');return `<div class="eyebrow">DISCOVER PROJECTS</div><h1 class="page-title">Marketplace.</h1><p class="lead">Des projets partagés et validés par la communauté.</p><div class="toolbar"><input id="market-search" placeholder="Rechercher un bot, script, API…" aria-label="Rechercher"><select id="market-category"><option value="">Toutes les catégories</option><option>WhatsApp Bots</option><option>Scripts & Code</option><option>API & Developer Tools</option><option>Autre</option></select></div><div id="market-results">${projectCards(items)}</div>`}
function auth(){return `<div class="eyebrow">YOUR ACCOUNT</div><h1 class="page-title">Accède à ton espace.</h1>${!supabase?setupNotice():''}<div class="panel form"><div class="field"><label>Adresse e-mail</label><input id="email" type="email" autocomplete="email" required placeholder="nom@exemple.com"></div><div class="field"><label>Mot de passe</label><input id="password" type="password" autocomplete="current-password" minlength="8" required placeholder="8 caractères minimum"></div><div class="field"><label>Nom affiché (inscription uniquement)</label><input id="display-name" maxlength="40" placeholder="Ton pseudo"></div><div class="actions"><button class="btn primary" id="signup" ${!supabase?'disabled':''}>Créer un compte</button><button class="btn" id="signin" ${!supabase?'disabled':''}>Connexion</button></div><p class="muted" id="auth-message" aria-live="polite"></p></div>`}
async function developers(){return `<div class="eyebrow">DEVELOPER PORTAL</div><h1 class="page-title">Espace développeur.</h1><p class="lead">Présente ton projet. Après validation, il pourra apparaître dans la marketplace.</p>${!session?`<div class="panel"><p>Connecte-toi pour soumettre et suivre tes projets.</p><button class="btn primary" data-page="auth">Connexion / inscription</button></div>`:`<div class="two-col"><form class="panel" id="project-form"><h2>Nouvelle soumission</h2><div class="field"><label>Nom du projet *</label><input name="name" maxlength="60" required></div><div class="field"><label>Catégorie *</label><select name="category" required><option value="">Choisir</option><option>WhatsApp Bots</option><option>Scripts & Code</option><option>API & Developer Tools</option><option>Autre</option></select></div><div class="field"><label>Description *</label><textarea name="description" maxlength="800" required></textarea></div><div class="field"><label>Lien public (facultatif)</label><input name="project_url" type="url" placeholder="https://…"></div><button class="btn primary" type="submit">Envoyer pour validation</button><p id="submit-message" class="muted"></p></form><section><h2>Mes projets</h2><div id="my-projects"><div class="empty">Chargement…</div></div></section></div>`}`}
async function dashboard(){if(!session)return `<h1 class="page-title">Connexion requise.</h1><button class="btn primary" data-page="auth">Se connecter</button>`;const mine=await getProjects('mine');return `<div class="eyebrow">ACCOUNT OVERVIEW</div><h1 class="page-title">Mon tableau de bord.</h1><div class="grid"><article class="card"><div class="muted">Compte</div><h3>${esc(session.user.email)}</h3></article><article class="card"><div class="muted">Projets soumis</div><h3>${mine.length}</h3></article><article class="card"><div class="muted">Rôle</div><h3>${esc(profile?.role||'user')}</h3></article></div><div class="actions"><button class="btn primary" data-page="developers">Soumettre un projet</button>${profile?.role==='admin'?`<button class="btn" data-page="admin">Administration</button>`:''}</div><div class="section-head"><h2>Mes publications</h2></div>${projectCards(mine)}`}
async function admin(){if(!session||profile?.role!=='admin')return `<h1 class="page-title">Accès réservé.</h1><p class="muted">Cette section est réservée aux administrateurs autorisés.</p>`;const pending=await getProjects('pending');return `<div class="eyebrow">CONTROL ROOM</div><h1 class="page-title">Administration.</h1><p class="lead">Examine les soumissions avant publication.</p>${projectCards(pending,true)}`}
function docs(){return `<div class="eyebrow">DOCUMENTATION</div><h1 class="page-title">Règles & documentation.</h1><div class="grid"><article class="card"><h3>Projets acceptés</h3><p>Outils légitimes, scripts pédagogiques, bots transparents, API documentées et projets open source.</p></article><article class="card"><h3>Projets refusés</h3><p>Vol d'identifiants, espionnage, accès sans autorisation, logiciels malveillants, spam et contournement de protections.</p></article><article class="card"><h3>Protection des données</h3><p>Ne publie jamais de mot de passe, clé privée, token, numéro personnel ou donnée confidentielle.</p></article></div>`}
async function render(){
 headerAccount();
 const views={home,market,auth,developers,dashboard,admin,docs};
 app.innerHTML=await (views[page]||home)();
 if(page==='auth')wireAuth();
 if(page==='developers'&&session)wireSubmit();
 if(page==='market')wireMarket();
 if(page==='developers'&&session){const mine=await getProjects('mine');document.getElementById('my-projects').innerHTML=projectCards(mine)}
}
function wireAuth(){
 const msg=document.getElementById('auth-message');
 async function values(){return {email:document.getElementById('email').value.trim(),password:document.getElementById('password').value,display_name:document.getElementById('display-name').value.trim()}}
 document.getElementById('signup')?.addEventListener('click',async()=>{const v=await values();if(!v.email||v.password.length<8){msg.textContent='Entre un e-mail valide et un mot de passe de 8 caractères minimum.';return}const {data,error}=await supabase.auth.signUp({email:v.email,password:v.password,options:{data:{display_name:v.display_name}}});msg.textContent=error?error.message:(data.session?'Compte créé.':'Vérifie ton e-mail pour confirmer ton compte.')});
 document.getElementById('signin')?.addEventListener('click',async()=>{const v=await values();const {error}=await supabase.auth.signInWithPassword({email:v.email,password:v.password});msg.textContent=error?error.message:'Connexion réussie.';if(!error){await loadSession();navigate('dashboard')}});
}
function wireSubmit(){
 document.getElementById('project-form')?.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const payload={name:String(f.get('name')).trim(),category:f.get('category'),description:String(f.get('description')).trim(),project_url:String(f.get('project_url')).trim()||null,owner_id:session.user.id,status:'pending'};const msg=document.getElementById('submit-message');const {error}=await supabase.from('projects').insert(payload);msg.textContent=error?error.message:'Projet envoyé. Il attend la validation d’un administrateur.';if(!error){e.currentTarget.reset();const mine=await getProjects('mine');document.getElementById('my-projects').innerHTML=projectCards(mine)}});
}
function wireMarket(){
 const input=document.getElementById('market-search'),cat=document.getElementById('market-category'),results=document.getElementById('market-results');
 function filter(){const q=input.value.toLowerCase(),c=cat.value;const filtered=projectsCache.filter(p=>(!c||p.category===c)&&(`${p.name} ${p.description} ${p.category}`).toLowerCase().includes(q));results.innerHTML=projectCards(filtered)}
 getProjects('public').then(items=>{projectsCache=items;filter()});input.addEventListener('input',filter);cat.addEventListener('change',filter);
}
async function deleteProject(id){if(!supabase)return;const {error}=await supabase.from('projects').delete().eq('id',id);toast(error?error.message:'Soumission retirée.');render()}
async function moderate(id,status){if(!supabase)return;const {error}=await supabase.from('projects').update({status}).eq('id',id);toast(error?error.message:'Statut mis à jour.');render()}
(async()=>{await loadSession();const path=location.pathname.split('/')[1]||'home';page=['market','auth','developers','dashboard','admin','docs'].includes(path)?path:'home';render()})();
})();