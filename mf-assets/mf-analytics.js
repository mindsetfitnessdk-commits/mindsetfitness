/* Mindset Fitness: basic consent mode (no analytics request before opt-in). */
(() => {
  'use strict';
  const ID = 'G-PLGHEYPB2S';
  const host = location.hostname;
  if (!['mindsetfitness.dk', 'www.mindsetfitness.dk'].includes(host)) return;
  const KEY = 'mf_statistics_consent_v1';
  const EXPIRES = 180 * 24 * 60 * 60 * 1000;
  const cleanPath = p => p.replace(/index\.html$/i, '').replace(/\/+$/, '') + '/';
  const path = cleanPath(location.pathname);
  const eligible = new Set([
    '/', '/om-marco/', '/ydelser/', '/coaching/', '/coaching/forloeb/',
    '/foredrag/', '/foredrag/forloeb/', '/virksomheder/', '/virksomheder/coaching/',
    '/virksomheder/workshops/', '/vidensunivers/', '/vidensunivers/hvad-er-mindset/',
    '/vidensunivers/growth-mindset-og-fixed-mindset/', '/vidensunivers/saadan-aendrer-du-vaner/',
    '/vidensunivers/find-motivationen-igen/', '/vidensunivers/motivation-paa-arbejdspladsen/',
    '/vidensunivers/hvad-er-livsstilscoaching/', '/vidensunivers/livsstilscoach-eller-personlig-traener/'
  ]);
  let started = false, panel, preferences;
  function read() {
    try {
      const c = JSON.parse(localStorage.getItem(KEY) || 'null');
      return c && typeof c.timestamp === 'number' && Date.now() - c.timestamp < EXPIRES && ['yes','no'].includes(c.choice) ? c.choice : null;
    } catch { return null; }
  }
  function save(choice) {
    try { localStorage.setItem(KEY, JSON.stringify({choice, timestamp: Date.now()})); } catch {}
  }
  function deleteCookies() {
    for (const raw of document.cookie.split(';')) {
      const name = raw.split('=')[0].trim();
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ['', ';domain=' + host, ';domain=.mindsetfitness.dk']) {
        document.cookie = name + '=; Max-Age=0; path=/' + domain + '; SameSite=Lax; Secure';
      }
    }
  }
  function sanitizedLocation() {
    const url = new URL(location.origin + path);
    const incoming = new URLSearchParams(location.search);
    const sources = ['facebook','instagram','linkedin','tiktok','google'];
    const source = (incoming.get('utm_source') || '').toLowerCase();
    const medium = (incoming.get('utm_medium') || '').toLowerCase();
    if (sources.includes(source)) url.searchParams.set('utm_source', source);
    if (['social','organic','referral','email','cpc','paid_social'].includes(medium))
      url.searchParams.set('utm_medium', medium);
    return url.href;
  }
  function sanitizedReferrer() {
    try {
      const ref = new URL(document.referrer);
      if (!['http:','https:'].includes(ref.protocol)) return '';
      return ref.origin + '/';
    } catch { return ''; }
  }
  function init() {
    if (started || !eligible.has(path) || read() !== 'yes' || !/^G-[A-Z0-9]{6,}$/.test(ID)) return;
    started = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
    const gtag = window.gtag;
    gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js', new Date());
    gtag('config', ID, {allow_google_signals:false,allow_ad_personalization_signals:false,
      page_location:sanitizedLocation(),page_referrer:sanitizedReferrer(),cookie_expires:15552000,
      cookie_update:false,send_page_view:true});
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(script);
    const tracked = new Set();
    function scroll() {
      if (!started || read() !== 'yes') return;
      const available = document.documentElement.scrollHeight - window.innerHeight;
      if (available < 100) return;
      const percentage = Math.floor(window.scrollY / available * 100);
      for (const threshold of [25,50,75,90]) {
        if (percentage >= threshold && !tracked.has(threshold)) {
          tracked.add(threshold);
          gtag('event','scroll_depth',{percent_scrolled:threshold});
        }
      }
    }
    window.addEventListener('scroll',scroll,{passive:true});
    document.addEventListener('click', e => {
      if (!started || read() !== 'yes') return;
      const link = e.target.closest && e.target.closest('a[href]');
      if (!link) return;
      try {
        const url = new URL(link.href,location.href);
        if (url.origin === location.origin && cleanPath(url.pathname) === '/book/') {
          gtag('event','booking_click');
        }
      } catch {}
    });
  }
  function choose(choice) {
    save(choice);
    panel.hidden = true;
    preferences.focus();
    if (choice === 'yes') init();
    else {
      window['ga-disable-' + ID] = true;
      deleteCookies();
      if (started) location.reload();
    }
  }
  function el(tag, attrs, value) {
    const node = document.createElement(tag);
    Object.entries(attrs||{}).forEach(([k,v])=>node.setAttribute(k,v));
    if (value) node.textContent=value;
    return node;
  }
  function render() {
    preferences = el('button',{type:'button',class:'mf-cookie-settings'},'Cookieindstillinger');
    preferences.addEventListener('click',()=> {panel.hidden=false; panel.querySelector('button').focus();});
    panel = el('section',{class:'mf-cookie-panel','aria-labelledby':'mf-cookie-title',role:'region'});
    const title = el('h2',{id:'mf-cookie-title'},'Dine cookievalg');
    const info = el('p',{},'Vi bruger valgfrie statistikcookies fra Google Analytics til at forstå besøg, læsetid og klik på vores almindelige informationssider. Der bruges ikke annoncecookies. Du kan vælge nej og ændre dit valg når som helst.');
    const privacy = el('a',{href:'/privatliv/'},'Læs om cookies og privatliv');
    const actions = el('div',{class:'mf-cookie-actions'});
    const refuse = el('button',{type:'button'},'Afvis statistik');
    const allow = el('button',{type:'button'},'Acceptér statistik');
    refuse.addEventListener('click',()=>choose('no'));
    allow.addEventListener('click',()=>choose('yes'));
    actions.append(refuse,allow);
    panel.append(title,info,privacy,actions);
    const footer = document.querySelector('footer');
    if (footer) footer.appendChild(preferences); else document.body.appendChild(preferences);
    document.body.appendChild(panel);
    panel.hidden = !eligible.has(path) || read() !== null;
    if (read() === 'yes') init();
    else { window['ga-disable-' + ID] = true; deleteCookies(); }
    window.addEventListener('storage', e => {
      if (e.key !== KEY) return;
      if (read() === 'yes') { panel.hidden = true; init(); }
      else { window['ga-disable-' + ID] = true; deleteCookies(); if (started) location.reload(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',render,{once:true});
  else render();
})();
