(async()=>{
const P="5OZbOrKUrx643ztPq8PgY4";
const O="Them Bones|Outshined|Man in the Box|Dam That River|Spoonman|Sex Type Thing|Junkhead|Pretty Noose|We Die Young|Breed|Angry Chair|Song For The Dead|Would?|Hunger Strike|Again|Jeremy|Rooster|Fell On Black Days|Check My Brain|Even Flow|Sludge Factory|Plush|Hate To Feel|Alive|Grind|Black Hole Sun|Smells Like Teen Spirit|Sunshine|Heart-Shaped Box|It Ain't Like That|Vasoline|Lithium|Bleed The Freak|Machinehead|Real Thing|In Bloom|Big Empty|Love, Hate, Love|Interstate Love Song|Hollow|Come As You Are|Stone|Nutshell|Black|Down In A Hole|Heaven Beside You|Better Man|I Stay Away|Daughter|No Excuses|Over Now|Last Kiss|Creep|Rearviewmirror|Dead & Bloated|Sea Of Sorrow|You Know You're Right|Crackerman|Pretend We're Dead|Nearly Lost You|Died|State of Love and Trust|Israel's Son|Acid Bubble|School|Freak|Tomorrow|Far Behind|What the Hell Have I|Trippin' on a Hole in a Paper Heart|Shine|Confusion|Piece of Pie|Miss You Love|I Know Somethin (Bout You)|The Greatest View|I Can't Remember|Foxey Lady".split("|");
const b=document.createElement("div");
b.style.cssText="position:fixed;z-index:2147483647;left:8px;right:8px;bottom:8px;max-height:50vh;overflow:auto;background:#111;color:#1db954;font:12px monospace;padding:8px;border:2px solid #1db954;white-space:pre-wrap;pointer-events:none";
document.body.appendChild(b);
const D=document.documentElement;D.removeAttribute("data-jnp-done");D.setAttribute("data-jnp-log","");const L=m=>{b.textContent+=m+"\n";b.scrollTop=1e9;D.setAttribute("data-jnp-log",D.getAttribute("data-jnp-log")+m+"\n")};
const S=ms=>new Promise(r=>setTimeout(r,ms));
const N=s=>s.normalize("NFKD").replace(/[\u0300-\u036f'\u2019]/g,"").toLowerCase().replace(/\s*\(.*?\)/g,"").replace(/\s+-\s+.*$/,"").replace(/[^a-z0-9]+/g," ").trim();
const T=()=>new Promise((res,rej)=>{const F=window.fetch,H=XMLHttpRequest.prototype.setRequestHeader;let d=0;const R=()=>{window.fetch=F;XMLHttpRequest.prototype.setRequestHeader=H};const C=v=>{if(!d&&v&&/^Bearer /i.test(v)){d=1;R();res(v.slice(7))}};window.fetch=function(i,o){try{const h=o&&o.headers;if(h instanceof Headers)C(h.get("authorization"));else if(Array.isArray(h)){const p=h.find(x=>/^authorization$/i.test(x[0]));if(p)C(p[1])}else if(h)C(h.authorization||h.Authorization);if(i instanceof Request)C(i.headers.get("authorization"))}catch(e){}return F.apply(this,arguments)};XMLHttpRequest.prototype.setRequestHeader=function(k,v){if(/^authorization$/i.test(k))C(v);return H.apply(this,arguments)};setTimeout(()=>{if(!d){d=1;R();rej(Error("sem token em 60s"))}},6e4)});
try{
if(!location.pathname.includes(P))throw Error("abra a playlist primeiro");
L("Pegando token... toque em algo no player se demorar");
const tk=window.SPOTIFY_TOKEN||await T();
L("Token OK. Rolando a lista...");
const g=document.querySelector('[data-testid="playlist-tracklist"]')||document.querySelector('[role="grid"]');
if(!g)throw Error("lista de faixas nao encontrada");
const tot=parseInt(g.getAttribute("aria-rowcount")||"0",10)-1;
let sc=document.scrollingElement;for(let p=g.parentElement;p;p=p.parentElement){const y=getComputedStyle(p).overflowY;if((y=="auto"||y=="scroll")&&p.scrollHeight>p.clientHeight+10){sc=p;break}}
const m=new Map();let st=0;sc.scrollTop=0;await S(800);
while(st<6){const n0=m.size;for(const r of g.querySelectorAll('[role="row"][aria-rowindex]')){const i=+r.getAttribute("aria-rowindex");if(i<2||m.has(i))continue;const a=r.querySelector('a[href*="/track/"]');if(!a)throw Error("faixa "+(i-1)+" sem link");m.set(i,{u:"spotify:track:"+a.getAttribute("href").split("/track/")[1].split(/[?#/]/)[0],n:a.textContent.trim()})}if(tot>0&&m.size>=tot)break;st=m.size==n0?st+1:0;sc.scrollTop+=Math.max(200,sc.clientHeight*.7);await S(500)}
const tr=[...m.entries()].sort((x,y)=>x[0]-y[0]).map(e=>e[1]);
if(tot>0&&tr.length!=tot)throw Error("coletei "+tr.length+" de "+tot);
L("Coletadas "+tr.length+" faixas");sc.scrollTop=0;L("Esperando token...");const tk=await tkP;L("Token OK");
const k=new Map();for(const t of tr){const x=N(t.n);if(k.has(x))throw Error("titulo repetido: "+t.n);k.set(x,t)}
const f=[],miss=[];for(const o of O){const x=N(o);if(k.has(x)){f.push(k.get(x));k.delete(x)}else miss.push(o)}
f.push(...k.values());
if(miss.length)L("Nao achadas: "+miss.join(", "));
if(tr.map(t=>t.u).sort().join()!=f.map(t=>t.u).sort().join())throw Error("conjunto mudou, abortado");
const bk=JSON.stringify(tr.map(t=>t.u));try{localStorage.setItem("backup_ja_no_pente",bk)}catch(e){}console.log("BACKUP",bk);
L(f.map((t,i)=>i+1+". "+t.n).join("\n"));
if(!confirm("Aplicar nova ordem nas "+f.length+" faixas?")){L("Cancelado");return}
const put=async(ep,at=0)=>{const r=await fetch("https://api.spotify.com/v1/playlists/"+P+"/"+ep,{method:"PUT",headers:{Authorization:"Bearer "+tk,"Content-Type":"application/json"},body:JSON.stringify({uris:f.map(t=>t.u)})});if(r.status==429&&at<5){const ra=+(r.headers.get("retry-after")||0),w=Math.max(ra,5*2**at);if(w>600)throw Error("429: esperar "+Math.round(ra/60)+" min");L("429, esperando "+w+"s");await S(w*1e3);return put(ep,at+1)}return r};
let r=await put("items");if(r.status==404||r.status==410)r=await put("tracks");
if(!r.ok)throw Error(r.status+" "+(await r.text()).slice(0,200));
L("PRONTO! Recarregue a pagina.");
}catch(e){L("ERRO: "+e.message)}
})();
