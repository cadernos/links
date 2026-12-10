const i18n = {
  pt: {
    submit: 'SUBMETA ↗',
    featured: 'DESTAQUE', readMore: 'LEIA MAIS ↗',
    recentArticles: 'ARTIGOS RECENTES', showMore: 'MOSTRAR MAIS ARTIGOS', showLess: 'MOSTRAR MENOS ARTIGOS', allArticles: 'VER TODOS OS ARTIGOS ↗',
    newsCalls: 'NOTÍCIAS & CHAMADAS', allNews: 'VER TODAS AS NOTÍCIAS ↗',
    journalSite: 'SITE DA REVISTA', newsletter: 'ASSINE A NEWSLETTER',
    footer: 'Um periódico da Associação Brasileira de Linguística · Abralin',
    loading: 'Carregando…', articlesError: 'Não foi possível carregar os artigos recentes.',
    newsError: 'Não foi possível carregar as notícias recentes.'
  },
  en: {
    submit: 'SUBMIT ↗',
    featured: 'FEATURED', readMore: 'READ MORE ↗',
    recentArticles: 'RECENT ARTICLES', showMore: 'SHOW MORE ARTICLES', showLess: 'SHOW FEWER ARTICLES', allArticles: 'VIEW ALL ARTICLES ↗',
    newsCalls: 'NEWS & CALLS', allNews: 'VIEW ALL NEWS ↗',
    journalSite: 'JOURNAL WEBSITE', newsletter: 'SUBSCRIBE TO NEWSLETTER',
    footer: 'A journal of the Brazilian Linguistics Association · Abralin',
    loading: 'Loading…', articlesError: 'Recent articles could not be loaded.',
    newsError: 'Recent news could not be loaded.'
  }
};
const social = [
  ['Bluesky', 'https://bsky.app/profile/cadlin.bsky.social'],
  ['WhatsApp', 'https://chat.whatsapp.com/I0ZhvMMyEjREqw4eGweBar'],
  ['Instagram', 'https://www.instagram.com/cadernosl/'],
  ['Mastodon', 'https://c.im/@cadlin'],
  ['Facebook', 'https://www.facebook.com/@CadernosL'],
  ['X', 'https://x.com/CadernosL'],
  ['LinkedIn', 'https://www.linkedin.com/company/105709503/'],
  ['Threads', 'https://www.threads.net/@cadernosl'],
  ['Substack', 'https://substack.com/@cadlin']
];
let lang = localStorage.getItem('cadlin-lang') || (navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en');
let articles = [], news = [], featured = null, articlesExpanded = false;
const $ = (sel) => document.querySelector(sel);
const escapeHtml = (s = '') => String(s).replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
function safeHttpsUrl(value) { try { const u = new URL(String(value || '')); return u.protocol === 'https:' ? u.toString() : null; } catch { return null; } }
function localizedTitle(item) { const v=item?.titles||{}; return v[lang] || (lang==='pt'?v.pt:v.en) || v.pt || v.en || item?.title || Object.values(v)[0] || ''; }
function applyTranslations() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el => { const key=el.dataset.i18n; if (i18n[lang][key]) el.textContent=i18n[lang][key]; });
  $('#langToggle').textContent = lang === 'pt' ? 'EN' : 'PT';
}
function renderSocial() { $('#socialLinks').innerHTML = social.map(([label,url]) => `<a class="social-link" href="${url}" target="_blank" rel="noopener"><span>${escapeHtml(label)}</span><span class="social-arrow" aria-hidden="true">↗︎</span></a>`).join(''); }
function formatDate(dateValue) {
  if (!dateValue) return '';
  const d = new Date(dateValue+'T12:00:00');
  if (Number.isNaN(d.getTime())) return dateValue;
  const month = new Intl.DateTimeFormat(lang==='pt'?'pt-BR':'en',{month:'short'}).format(d).replace('.', '').toUpperCase();
  return String(d.getDate()).padStart(2,'0')+' '+month+' '+d.getFullYear();
}
function featuredText(item) {
  if (!item) return '';
  if (lang === 'en') return item.textEn || item.text || item.textPt || '';
  return item.textPt || item.text || item.textEn || '';
}
function validFeatured(item) { if (!item || !featuredText(item) || !safeHttpsUrl(item.url)) return false; if (!item.expiresAt) return true; const end=new Date(`${item.expiresAt}T23:59:59`); return Number.isNaN(end.getTime()) || new Date()<=end; }
function renderFeatured() {
  const section=$('#featuredSection'); if (!validFeatured(featured)) { section.hidden=true; return; }
  section.hidden=false; $('#featuredCard').href=safeHttpsUrl(featured.url); $('#featured-heading').textContent=featuredText(featured);
}
// Editorial translations of current English-only OJS titles; prefer localized source data.
const newsTranslationsPt = {
  'CadLin awarded Utrecht University funding': 'CadLin recebe financiamento da Universidade de Utrecht',
  'Open Science: What Sets CadLin Apart': 'Ciência aberta: o que distingue a CadLin',
  'Call: Polysynthesis in South America': 'Chamada: polissíntese na América do Sul',
  'Cadernos de Linguística joins the Open Journals Collective': 'Cadernos de Linguística integra o Open Journals Collective',
  'Cadernos de Linguística approved to join the SciELO Brazil Collection': 'Cadernos de Linguística aprovada para integrar a Coleção SciELO Brasil',
  'CadLin signs the Stockholm Declaration': 'CadLin assina a Declaração de Estocolmo'
};
function localizedNewsTitle(item) {
  const titles = item.titles || {};
  return titles[lang] || (lang==='pt' ? newsTranslationsPt[titles.en || item.title] : null) || localizedTitle(item);
}
function newsUrlKey(value) {
  const safe = safeHttpsUrl(value); if (!safe) return '';
  const u = new URL(safe);
  return u.hostname.toLowerCase().replace(/^www\./,'')+u.pathname.replace(/\/$/,'').replace(/\/index\.php(?=\/)/,'');
}
function renderArticles() {
  const root=$('#articlesList'), toggle=$('#articlesToggle'), valid=articles.filter(a=>safeHttpsUrl(a.url)).slice(0,10);
  toggle.hidden=valid.length<=5; toggle.setAttribute('aria-expanded',String(articlesExpanded));
  toggle.querySelector('[data-i18n]').textContent=i18n[lang][articlesExpanded?'showLess':'showMore'];
  toggle.querySelector('.toggle-arrow').textContent=articlesExpanded?'⌃':'⌄';
  if (!valid.length) { root.innerHTML=`<div class="error-row">${escapeHtml(i18n[lang].articlesError)}</div>`; return; }
  root.innerHTML=valid.map((a,i)=>`<a class="article-card" href="${escapeHtml(safeHttpsUrl(a.url))}" target="_blank" rel="noopener"${!articlesExpanded&&i>=5?' hidden':''}><time class="article-date" datetime="${escapeHtml(a.date||'')}">${escapeHtml(formatDate(a.date))}</time><span class="article-details"><span class="article-title">${escapeHtml(localizedTitle(a))}</span><span class="article-author">${escapeHtml((a.authors||[]).join(' · '))}</span></span><span class="article-arrow" aria-hidden="true">↗︎</span></a>`).join('');
}
function renderNews() {
  const root=$('#newsList'), featuredKey=validFeatured(featured)?newsUrlKey(featured.url):'';
  const available=news.filter(n=>safeHttpsUrl(n.url)), valid=available.filter(n=>!featuredKey||newsUrlKey(n.url)!==featuredKey);
  if (!available.length) { root.innerHTML=`<div class="error-row">${escapeHtml(i18n[lang].newsError)}</div>`; return; }
  root.innerHTML=valid.slice(0,3).map(n=>`<a class="news-card" href="${escapeHtml(safeHttpsUrl(n.url))}" target="_blank" rel="noopener"><time class="news-date" datetime="${escapeHtml(n.date||'')}">${escapeHtml(formatDate(n.date))}</time><span class="news-title">${escapeHtml(localizedNewsTitle(n))}</span><span class="news-arrow" aria-hidden="true">↗︎</span></a>`).join('');
}
async function loadFeatured() {
  try { const r=await fetch('./api/featured',{cache:'no-store'}); if (!r.ok) throw new Error(`API ${r.status}`); const json=await r.json(); featured=json.featured||null; }
  catch (err) { console.warn('API de destaque indisponível; nenhum destaque será exibido.',err); featured=null; }
}
async function loadContent() {
  $('#articlesList').innerHTML=`<div class="loading-row">${escapeHtml(i18n[lang].loading)}</div>`;
  $('#newsList').innerHTML=`<div class="loading-row">${escapeHtml(i18n[lang].loading)}</div>`;
  const [a,n]=await Promise.allSettled([
    fetch('./data/articles.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(new Error(r.status))),
    fetch('./data/news.json',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(new Error(r.status)))
  ]);
  articles=a.status==='fulfilled'?a.value.articles||[]:[]; news=n.status==='fulfilled'?n.value.news||[]:[];
}
async function init(){ applyTranslations(); renderSocial(); await Promise.all([loadFeatured(),loadContent()]); renderFeatured(); renderArticles(); renderNews(); }
$('#langToggle').addEventListener('click',()=>{ lang=lang==='pt'?'en':'pt'; localStorage.setItem('cadlin-lang',lang); applyTranslations(); renderFeatured(); renderArticles(); renderNews(); });
$('#articlesToggle').addEventListener('click',()=>{ articlesExpanded=!articlesExpanded; renderArticles(); });
init();
