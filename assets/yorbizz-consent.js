/* Yorbizz — consentimento e eventos de marketing */
(function () {
  'use strict';
  var key = 'yorbizz_consent_v1', attrKey = 'yorbizz_attribution';
  // Google Consent Mode avançado: tags Google respeitam os estados de consentimento.
  var ADVANCED_GOOGLE = true;
  var choice = null, loaded = false, ready = false, originals = new Map();
  try {
    var p = JSON.parse(localStorage.getItem(key) || 'null');
    if (p && typeof p.analytics === 'boolean' && typeof p.ads === 'boolean') choice = p;
  } catch(e) {}
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
  function state(c) {
    return {analytics_storage:c && c.analytics?'granted':'denied',
      ad_storage:c && c.ads?'granted':'denied',
      ad_user_data:c && c.ads?'granted':'denied',
      ad_personalization:c && c.ads?'granted':'denied'};
  }
  window.gtag('consent','default',state(null));
  window.gtag('set','ads_data_redaction',true);
  function clearAttribution(){try{localStorage.removeItem(attrKey);}catch(e){}}
  // YB_META_PIXEL_V1 — somente eventos explícitos; sem dados de formulário.
  var YB_META_ID = '1504459387815320';
  var ybMetaOwned = false, ybMetaGranted = false, ybMetaPageSeen = false;
  function ybMetaSync(allowed) {
    try {
      if (!allowed) {
        if (ybMetaOwned && ybMetaGranted) {
          ybMetaGranted = false;
          window.fbq('consent', 'revoke');
        }
        return false;
      }
      if (!ybMetaOwned) {
        // Evita instalar um segundo pixel se houver outra integração na página.
        if (window.fbq || window._fbq || document.querySelector('script[src*="connect.facebook.net/"]')) return false;
        var q = function(){q.callMethod ? q.callMethod.apply(q,arguments) : q.queue.push(arguments);};
        q.push=q;q.loaded=true;q.version='2.0';q.queue=[];q.disablePushState=true;
        window.fbq=q;window._fbq=q;
        q('consent','grant');
        q('set','autoConfig',false,YB_META_ID);
        q('init',YB_META_ID);
        var s=document.createElement('script');s.async=true;s.referrerPolicy='origin';
        s.src='https://connect.facebook.net/en_US/fbevents.js';
        document.head.appendChild(s);
        ybMetaOwned=true;ybMetaGranted=true;
      } else if (!ybMetaGranted) {
        window.fbq('consent','grant');ybMetaGranted=true;
      }
      return true;
    } catch(e) { return false; }
  }
  function ybMetaPage(allowed) {
    if (!ybMetaSync(allowed)) return false;
    if (!ybMetaPageSeen) {
      window.fbq('trackSingle',YB_META_ID,'PageView');ybMetaPageSeen=true;
    }
    return true;
  }
  function apply(c) {
    window.gtag('consent','update',state(c));
    try { if(location.origin==='https://yorbizz.com.br') ybMetaPage(!!(c && c.ads)); } catch(e) {}
    if (!c || !c.ads) clearAttribution();
    if ((ADVANCED_GOOGLE || (c && (c.analytics || c.ads))) && !loaded) {
      loaded = true;
      window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
      var s = document.createElement('script'); s.async = true;
      s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-TJGDCF9Z';
      document.head.appendChild(s);
    }
  }
  /* YB_SHARED_ADS_CONSENT_V1 */
  function shareAdsConsent(c) {
    if (location.origin !== 'https://yorbizz.com.br') return;
    try {
      var allowed = c && c.ads === true;
      document.cookie = 'yb_ads_consent_v1=' + (allowed ? 'granted' : '') +
        '; Max-Age=' + (allowed ? 15552000 : 0) +
        '; Domain=yorbizz.com.br; Path=/; Secure; SameSite=Lax';
    } catch(e) {}
  }
  shareAdsConsent(choice);
  if(choice || ADVANCED_GOOGLE) apply(choice); else clearAttribution();
  function emit(name, extra) {
    if(!ADVANCED_GOOGLE && (!choice || (!choice.analytics && !choice.ads))) return;
    window.dataLayer.push(Object.assign({event:'yorbizz_event',yorbizz_event:name,page:location.pathname},extra||{}));
  }
  function attribution(){
    originals.forEach(function(h,a){a.setAttribute('href',h);});
    if(!choice || !choice.ads){clearAttribution();return;}
    var allowed=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','fbclid'];
    var params=new URLSearchParams(location.search), stored={};
    try{var previous=JSON.parse(localStorage.getItem(attrKey)||'{}');allowed.forEach(function(k){if(typeof previous[k]==='string')stored[k]=previous[k];});}catch(e){}
    allowed.forEach(function(k){if(params.get(k))stored[k]=params.get(k);});
    try{localStorage.setItem(attrKey,JSON.stringify(stored));}catch(e){}
    originals.forEach(function(h,a){try{var u=new URL(h,location.href);if(u.origin!=='https://painel.yorbizz.com.br')return;allowed.forEach(function(k){if(stored[k]&&!u.searchParams.has(k))u.searchParams.set(k,stored[k]);});a.href=u.toString();}catch(e){}});
  }
  function initialize(){
    if(ready)return;ready=true;
    document.querySelectorAll('a[data-append-attribution="true"],a[href^="https://painel.yorbizz.com.br/"]').forEach(function(a){originals.set(a,a.getAttribute('href'));});
    attribution();
    if(loaded)emit('landing_view',{section:location.pathname==='/'?'landing':'seo'});
    document.addEventListener('click',function(e){
      var a=e.target.closest && e.target.closest('[data-track],a[href]');if(!a)return;
      var name=a.getAttribute('data-track'), dest='';
      try{var u=new URL(a.getAttribute('href')||'',location.href);dest=u.origin+u.pathname;if(!name&&u.hostname==='painel.yorbizz.com.br')name='seo_start';if(!name&&u.hostname==='wa.me')name='seo_whatsapp';}catch(e){}
      if(name)emit(name,{destination:dest});
    });
    var style=document.createElement('style');
    style.textContent=`
#yb-cookie-panel{position:fixed;inset:auto 0 0;z-index:2147483646;background:#0b0e0f;color:#f5f3ed;border-top:1px solid #353d38;padding:10px max(18px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));font:13px/1.45 system-ui,sans-serif;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:16px;text-align:left}
#yb-cookie-panel[hidden],#yb-cookie-details[hidden]{display:none!important}
#yb-cookie-panel p{font:inherit;color:#e1e5e1;margin:0;flex:1;max-width:900px}
#yb-cookie-panel .yb-actions{display:flex;align-items:center;justify-content:flex-end;gap:14px;flex-shrink:0}
#yb-cookie-panel button,#yb-cookie-details button,#yb-cookie-settings{font:600 13px/1.4 system-ui,sans-serif;cursor:pointer;border:0;border-radius:0;padding:10px 15px;min-height:44px;background:#b9ff66;color:#0b0e0f;box-sizing:border-box}
#yb-cookie-panel .yb-text,#yb-cookie-details .yb-text{background:transparent;color:#fff;text-decoration:underline;text-underline-offset:3px;padding:10px 5px}
#yb-cookie-panel .yb-privacy{background:transparent;color:#b9ff66;text-decoration:underline;text-underline-offset:3px;padding:0;min-height:0;display:inline;font:inherit;cursor:pointer}
#yb-cookie-panel button:focus-visible,#yb-cookie-details button:focus-visible,#yb-cookie-settings:focus-visible{outline:2px solid #83ba42;outline-offset:3px}
#yb-cookie-settings{background:transparent;color:inherit;text-decoration:underline;padding:8px 0;margin:0 12px;font-size:12px}
#yb-cookie-details{position:fixed;inset:auto 0 0;z-index:2147483647;background:#0b0e0f;color:#f5f3ed;padding:18px max(18px,env(safe-area-inset-right)) max(18px,env(safe-area-inset-bottom)) max(18px,env(safe-area-inset-left));font:13px/1.5 system-ui,sans-serif;border-top:1px solid #353d38;max-height:80vh;overflow:auto;text-align:left}
#yb-cookie-details h2{font:700 16px/1.3 system-ui,sans-serif;letter-spacing:normal;color:#fff;margin:0 0 8px}#yb-cookie-details p{font:inherit;color:#e1e5e1;margin:0 0 8px}#yb-cookie-details label{display:block;margin:12px 0}#yb-cookie-details .yb-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
@media(max-width:600px){#yb-cookie-panel{flex-wrap:wrap;gap:4px;padding-top:9px}#yb-cookie-panel p{flex-basis:100%;font-size:12px}#yb-cookie-panel .yb-actions{width:100%;gap:16px}}
`;
    document.head.appendChild(style);
    var panel=document.createElement('section');panel.id='yb-cookie-panel';panel.setAttribute('aria-label','Aviso de cookies');
    panel.innerHTML='<p>Utilizamos cookies opcionais para análise e publicidade. <button type="button" class="yb-privacy" data-choice="privacy">Privacidade</button></p><div class="yb-actions"><button type="button" class="yb-text" data-choice="none">Recusar</button><button type="button" data-choice="all">Aceitar</button></div>';
    document.body.appendChild(panel);panel.hidden=!!choice;
    var details=document.createElement('section');details.id='yb-cookie-details';details.setAttribute('aria-labelledby','yb-cookie-title');details.hidden=true;
    details.innerHTML='<h2 id="yb-cookie-title">Privacidade e cookies</h2><p>A Yorbizz usa armazenamento local para lembrar sua escolha. Com autorização, Google e Pixel da Meta podem medir acessos e campanhas; a Meta também permite criar públicos de publicidade. Consulte nossa <a style="color:#b9ff66;text-decoration:underline" href="https://painel.yorbizz.com.br/privacidade/">política de privacidade</a>. Você pode navegar sem aceitar cookies opcionais.</p><p>'+ (ADVANCED_GOOGLE?'O Google pode receber sinais limitados sem cookies quando o consentimento é negado. ':'') +'Você pode alterar sua decisão a qualquer momento. Contato: <a style="color:#b9ff66;text-decoration:underline" href="https://wa.me/5532991552414">Falar com a Yorbizz</a>.</p><label><input type="checkbox" id="yb-analytics"> Análise de acessos</label><label><input type="checkbox" id="yb-ads"> Publicidade e medição de campanhas</label><div class="yb-actions"><button type="button" class="yb-text" data-choice="none">Recusar opcionais</button><button type="button" data-choice="save">Salvar escolhas</button><button type="button" class="yb-text" data-choice="close">Fechar</button></div>';
    document.body.appendChild(details);
    var an=details.querySelector('#yb-analytics'), ad=details.querySelector('#yb-ads'), opener=null;
    function openDetails(source){opener=source;an.checked=!!(choice&&choice.analytics);ad.checked=!!(choice&&choice.ads);details.hidden=false;an.focus();}
    function clearOptionalCookies(c){
      document.cookie.split(';').forEach(function(item){var n=item.split('=')[0].trim();if((!c.analytics && /^(_ga(?:_|$)|_gid$|_gat)/.test(n))||(!c.ads && /^(_gcl|_gac|_fbp$|_fbc$)/.test(n))){['','; domain=yorbizz.com.br','; domain=.yorbizz.com.br'].forEach(function(d){document.cookie=n+'=; Max-Age=0; path=/'+d+'; SameSite=Lax';});}});
    }
    function save(c){
      var hadLoaded=loaded, previous=choice, persisted=false;choice=c;
      try{localStorage.setItem(key,JSON.stringify(c));persisted=true;}catch(e){}
      shareAdsConsent(c);apply(c);clearOptionalCookies(c);attribution();panel.hidden=true;details.hidden=true;
      if(hadLoaded && previous && (previous.analytics!==c.analytics||previous.ads!==c.ads)){
        if(persisted){location.reload();return;}
      }
      if(!hadLoaded && loaded)emit('landing_view',{section:location.pathname==='/'?'landing':'seo'});
    }
    function action(e){var b=e.target.closest('[data-choice]');if(!b)return;var a=b.dataset.choice;if(a==='privacy')openDetails(b);else if(a==='all')save({analytics:true,ads:true});else if(a==='none')save({analytics:false,ads:false});else if(a==='save')save({analytics:an.checked,ads:ad.checked});else if(a==='close'){details.hidden=true;if(opener)opener.focus();}}
    panel.addEventListener('click',action);details.addEventListener('click',action);
    var settings=document.createElement('button');settings.type='button';settings.id='yb-cookie-settings';settings.textContent='Preferências de cookies';settings.addEventListener('click',function(){openDetails(settings);});
    var footer=document.querySelector('footer');(footer||document.body).appendChild(settings);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize);else initialize();
})();
