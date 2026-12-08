// Deterministic static Trust Center renderer. No network access or dependencies.
'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const indexPolicy=JSON.parse(require('fs').readFileSync(require('path').join(__dirname,'index-policy.json'),'utf8'));
const isIndexed=(l,f)=>indexPolicy.index_languages.includes(l)||(indexPolicy.index_pages[l]||[]).includes(f);
function renderTrust(lang,locales,e){
  const t=locales[lang],s=e.snapshot,m=e.external.mdn_observatory,root=e.website,gh="https://github.com/IamAlex-afk/game-account-value",p=lang==="en"?"./":"../";
  const esc=x=>String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  const url=l=>root+(l==="en"?"":l+"/")+"trust.html";
  const a=(href,label)=>`<a href="${esc(href)}">${esc(label)}</a>`;
  const w=file=>e.workflows.find(x=>x.workflow===file);
  const live=w("gav-live-probe.yml"),audit=w("gav-audit.yml"),secret=w("gav-secrets.yml"),code=w("gav-codeql.yml");
  const val=x=>`<bdi dir="ltr">${esc(x)}</bdi>`;
  const metric=(label,n)=>`${esc(label)}: ${val(n)}`;
  const section=(title,body)=>`<h2>${esc(title)}</h2>\n${body}`;
  const names=Object.keys(locales);
  const langs=names.map(l=>l===lang?`<span lang="${l}" aria-current="page">${esc(locales[l].native)}</span>`:`<a href="${esc(url(l))}" hreflang="${l}" lang="${l}">${esc(locales[l].native)}</a>`).join(" ");
  return `<!DOCTYPE html>
<html lang="${lang}"${lang==="ar"?' dir="rtl"':""}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0A0C14">
<title>${esc(t.title)} | GameAccountValue</title>
<meta name="description" content="${esc(t.intro)}">
<meta name="robots" content="${isIndexed(lang,"trust.html")?"index, follow":"noindex, follow"}">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'none';">
<link rel="canonical" href="${url(lang)}">
${isIndexed(lang,"trust.html")?names.filter(l=>isIndexed(l,"trust.html")).map(l=>`<link rel="alternate" hreflang="${l}" href="${url(l)}">\n`).join("")+`<link rel="alternate" hreflang="x-default" href="${url("en")}">\n`:""}<link rel="icon" href="${p}favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" sizes="192x192" href="${p}favicon-192.png">
<link rel="stylesheet" href="${p}assets/style.css?v=20261008a">
<style>html{background:#0A0C14;color-scheme:dark}body{background:var(--bg,#0A0C14);color:var(--text,#eee);font-family:system-ui,sans-serif;line-height:1.65}main{max-width:780px;margin:auto;padding:28px 20px 60px}h1{font-size:clamp(28px,5vw,44px);line-height:1.2;margin:24px 0 16px}h2{font-size:22px;margin:32px 0 12px}p,li{margin:10px 0}ul{padding-inline-start:24px}main a{color:var(--gold,#e0bb55);text-decoration:underline;overflow-wrap:anywhere}main a:focus-visible{outline:2px solid currentColor}.trust-langs{display:flex;gap:8px 16px;flex-wrap:wrap;margin-top:16px;font-size:14px}.trust-langs span{font-weight:700}</style>
</head>
<body><main id="main-content">
<p>${a("./",t.home)}</p>
<h1>${esc(t.title)}</h1>
<p>${esc(t.intro)}</p>
${section(t.results,`<p>${esc(t.dated)} <time datetime="${s.observed_at_utc}">${val(s.observed_at_utc)}</time> · ${a(gh+"/commit/"+s.tested_revision,s.tested_revision.slice(0,7))}</p>
<ul>
<li>${a(live.snapshot_run,t.privacy)} — ${metric(t.pages,s.privacy.pages_passed+"/"+s.privacy.pages)}; ${metric(t.scenarios,s.privacy.scenarios)}; ${metric(t.cookies,s.privacy.cookies_detected)}; ${metric(t.outside,s.privacy.external_attempts)}; ${metric(t.dynamic,s.privacy.dynamic_attempts)}.</li>
<li>${a(live.snapshot_run,t.offline)} — ${metric(t.pages,s.pwa.passed+"/"+s.pwa.pages)}; ${metric(t.cookies,s.pwa.cookies_detected)}; ${metric(t.outside,s.pwa.external_attempts)}.</li>
<li>${a(live.snapshot_run,t.http)} — ${val(s.http.status_matches+"/"+s.http.probes)}; ${metric(t.matches,s.http.source_comparisons)}.</li>
<li>${a(audit.snapshot_run,t.browser)} — ${metric(t.scenarios,s.browser.passed+"/"+s.browser.scenarios)}.</li>
<li>${a(secret.snapshot_run,t.gitleaks)}</li>
<li>${a(code.snapshot_run,t.codeql)}</li>
</ul>`)}
${section(t.current,`<p>${esc(t.freshness)}</p><p>${a(live.current_status_page,t.privacy)} · ${a(audit.current_status_page,t.browser)} · ${a(secret.current_status_page,"Gitleaks")} · ${a(code.current_status_page,"CodeQL")} · ${a(gh+"/tree/main/.github",t.testCode)} · ${a(p+"verification.json","verification.json")}</p>`)}
${section(t.external,`<p><strong>${a(m.report,"MDN HTTP Observatory")} — ${val(m.grade)} (${metric(t.points,m.score)}; ${metric(t.passed,m.tests_passed+"/"+m.tests_quantity)})</strong> · <time datetime="${m.scanned_at}">${val(m.scanned_at)}</time> · ID ${val(m.scan_id)} · ${a(m.snapshot_run,"GitHub Actions")} · ${a(m.workflow,"MDN / GitHub")}</p><p>${esc(t.mdn)} ${a(e.external.ssl_labs.report,"SSL Labs")} · ${a(e.external.google_safe_browsing.report,"Google Safe Browsing")}</p>`)}
${section(t.valuation,`<p>${esc(t.valuationText)} ${a("./methodology.html",t.methodology)} · ${a("./market-report.html",t.market)} · ${a(p+"data/game-account-prices.csv","CSV (CC BY 4.0)")}</p>`)}
${section(t.scope,`<p>${esc(t.scopeText)} ${a("./privacy.html",t.policy)}</p>`)}
<nav class="trust-langs" aria-label="Language / ${esc(t.native)}">${langs}</nav>
</main></body></html>
`;
}
const locales=JSON.parse(fs.readFileSync('.github/trust-locales.json','utf8'));
const evidence=JSON.parse(fs.readFileSync('verification.json','utf8'));
const langs='en ru es pt id tr ar de fr vi hi it ja ko zh pl th tl sw ms uz kk tk ky'.split(' ');
assert.deepEqual(Object.keys(locales).sort(),langs.slice().sort());
const expectedFields=Object.keys(locales.en).sort();
for(const l of langs){assert.deepEqual(Object.keys(locales[l]).sort(),expectedFields);assert.ok(Object.values(locales[l]).every(x=>typeof x==='string'&&x.trim().length>0));}
assert.equal(evidence.snapshot.kind,'historical_observation');
assert.match(evidence.snapshot.tested_revision,/^[a-f0-9]{40}$/);
assert.ok(Number.isFinite(Date.parse(evidence.snapshot.observed_at_utc)));
const check=process.argv.includes('--check');
const master=fs.readFileSync('sitemap.xml','utf8');
for(const lang of langs){const prefix=lang==='en'?'':lang+'/';const file=prefix+'trust.html';const html=renderTrust(lang,locales,evidence);if(check){assert.equal(fs.readFileSync(file,'utf8'),html,file+' differs from shared evidence or translations');const home=fs.readFileSync(prefix+'index.html','utf8');assert.ok(home.includes('href="./trust.html"'),prefix+'missing local Trust Center link');const loc='<loc>'+evidence.website+file+'</loc>';if(isIndexed(lang,'trust.html')){assert.equal(master.split(loc).length,2,file+' master sitemap');assert.equal(fs.readFileSync('sitemaps/sitemap-'+lang+'.xml','utf8').split(loc).length,2,file+' local sitemap');}else assert.equal(master.split(loc).length,1,file+' noindex page must stay out of the sitemap');}else fs.writeFileSync(file,html);}
console.log(JSON.stringify({kind:'trust-localization',pages:langs.length,mode:check?'check':'render',revision:evidence.snapshot.tested_revision}));
