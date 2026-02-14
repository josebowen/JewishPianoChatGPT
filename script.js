function norm(s){ return (s||"").toString().toLowerCase(); }
function safeGet(id){ return document.getElementById(id); }

function hasVerifiedScores(c){
  return Array.isArray(c.works) && c.works.some(w => w && w.url);
}
function tiesBucket(c){
  const t = norm(c.jewish_ties);
  if(t.includes("non-jewish") || t.includes("institution") || t.includes("theme")) return "institutional";
  return "heritage";
}
function composerSearchBlob(c){
  const parts = [c.country,c.last,c.first,c.born,c.died,c.bio,c.jewish_ties,c.works_list];
  if(Array.isArray(c.works)){
    for(const w of c.works) parts.push(w.title,w.title_en,w.key,w.duration,w.url);
  }
  return norm(parts.filter(Boolean).join(" | "));
}

function render(){
  const errEl = safeGet("err");
  if(errEl) errEl.textContent = "";

  if(typeof COMPOSERS === "undefined" || !Array.isArray(COMPOSERS)){
    if(errEl) errEl.textContent = "Data error: COMPOSERS is missing. Check that data.js is loading.";
    return;
  }

  const q = norm(safeGet("q").value.trim());
  const country = safeGet("country").value;
  const ties = safeGet("ties").value;
  const onlyWithScores = safeGet("onlyWithScores").checked;

  let filtered = COMPOSERS.filter(c=>{
    if(country && c.country !== country) return false;
    if(ties && tiesBucket(c) !== ties) return false;
    if(onlyWithScores && !hasVerifiedScores(c)) return false;
    if(q) return composerSearchBlob(c).includes(q);
    return true;
  });

  const byCountry = new Map();
  for(const c of filtered){
    if(!byCountry.has(c.country)) byCountry.set(c.country, []);
    byCountry.get(c.country).push(c);
  }
  for(const arr of byCountry.values()){
    arr.sort((a,b)=>{
      const la=norm(a.last), lb=norm(b.last);
      if(la!==lb) return la<lb?-1:1;
      const fa=norm(a.first), fb=norm(b.first);
      if(fa!==fb) return fa<fb?-1:1;
      return (a.born||9999)-(b.born||9999);
    });
  }
  const countries = Array.from(byCountry.keys()).sort((a,b)=> norm(a)<norm(b)?-1:1);

  safeGet("count").textContent = `${filtered.length} composer records • ${countries.length} countries`;

  const root = safeGet("results");
  root.innerHTML = "";
  if(filtered.length===0){
    root.innerHTML = `<div class="card"><strong>No results.</strong> Try clearing filters.</div>`;
    return;
  }

  for(const ctry of countries){
    const block = document.createElement("div");
    block.className = "country-block";
    block.innerHTML = `<div class="country-head"><h2 class="country-title">${ctry}</h2><div class="country-count">${byCountry.get(ctry).length} composers</div></div>`;
    for(const c of byCountry.get(ctry)){
      const div = document.createElement("div");
      div.className = "composer";
      const years = `${c.born ?? ""}–${c.died ?? ""}`.replace("–", "–");
      const name = `${c.last}, ${c.first} (${years})`.replace("(–)", "").replace("( )","").replace("(–","(");
      const worksCount = Array.isArray(c.works) ? c.works.length : 0;

      div.innerHTML = `
        <h3>${name}</h3>
        <p class="kicker">${c.jewish_ties || ""}</p>
        <p class="bio">${c.bio || ""}</p>
        <div class="row">
          <span class="chip">Highlights: ${worksCount}</span>
          ${hasVerifiedScores(c) ? `<span class="chip">Verified score/work links</span>` : ``}
          ${c.works_list ? `<a class="chip" href="${c.works_list}" target="_blank" rel="noopener">Complete works list ↗</a>` : ``}
        </div>
      `;

      if(worksCount){
        const ul = document.createElement("ul");
        ul.className="works";
        for(const w of c.works){
          const en = w.title_en ? ` — <span class="small">${w.title_en}</span>` : "";
          const key = w.key ? ` • key: ${w.key}` : "";
          const dur = w.duration ? ` • duration: ${w.duration}` : "";
          const link = w.url ? `<a href="${w.url}" target="_blank" rel="noopener">score/work page ↗</a>` : "";
          const li = document.createElement("li");
          li.innerHTML = `<strong>${w.title || ""}</strong>${en}${dur}${key}${link?` • ${link}`:""}`;
          ul.appendChild(li);
        }
        div.appendChild(ul);
      } else {
        const p=document.createElement("p");
        p.className="small";
        p.textContent="No verified solo-piano highlights stored yet. Use “Complete works list” to locate solo piano items (and add highlights once score availability is confirmed).";
        div.appendChild(p);
      }

      block.appendChild(div);
    }
    root.appendChild(block);
  }
}

function init(){
  const errEl = safeGet("err");
  if(typeof COMPOSERS === "undefined" || !Array.isArray(COMPOSERS)){
    if(errEl) errEl.textContent = "Data error: COMPOSERS is missing. Check that data.js is loading.";
    return;
  }
  const countries = Array.from(new Set(COMPOSERS.map(c=>c.country))).sort((a,b)=>norm(a)<norm(b)?-1:1);
  const sel = safeGet("country");
  for(const c of countries){
    const opt=document.createElement("option"); opt.value=c; opt.textContent=c; sel.appendChild(opt);
  }
  ["q","country","ties","onlyWithScores"].forEach(id=>{
    const el=safeGet(id);
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  });
  render();
}
document.addEventListener("DOMContentLoaded", init);
