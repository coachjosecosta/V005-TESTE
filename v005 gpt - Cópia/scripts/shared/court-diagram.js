/* =========================================================
   DIAGRAMA DE CAMPO E UTILITARIOS DE EQUIPA PARTILHADOS (court-diagram.js)

   Funcoes verdadeiramente comuns entre Shot Chart e Jogo Completo,
   confirmadas por chamada direta a partir de ambos os modulos:
   ensureTeam, scEnsureTeams, scApplyTeamColor, scPlayerLabel,
   scUpdateTeamLabels, scIsInPaint, scIs3PT, scRenderTeamGrids,
   scRenderTeamEditors.

   NOTA: a renderizacao de marcadores em si (scRenderMarkers vs
   gsRenderMarkers) NAO e comum -- cada modulo mantem a sua propria
   implementacao, nao movida aqui.

   Extraido fisicamente da V004 (Fase V005). Conteudo inalterado --
   apenas relocalizado. Nomes de funcoes mantidos tal como no original.
   ========================================================= */

function ensureTeam(key){
  if(key==="A"){
    if(!config.teamA) config.teamA = scDefaultTeam("Equipa A", "AAA", SC_DEMO_NAMES_A);
    return config.teamA;
  }
  if(!config.teamB) config.teamB = scDefaultTeam("Equipa B", "BBB", SC_DEMO_NAMES_B);
  return config.teamB;
}

function scEnsureTeams(){
  const teamA = ensureTeam("A");
  const teamB = ensureTeam("B");
  if(!getColor(teamA)) setColor(teamA, "#e8832a");
  if(!getColor(teamB)) setColor(teamB, "#2ab3a6");
  document.documentElement.style.setProperty("--team-a-color", getColor(teamA));
  document.documentElement.style.setProperty("--team-b-color", getColor(teamB));
  [teamA, teamB].forEach(t=>{
    if(getAbbr(t) === undefined) setAbbr(t, "");
    setAbbr(t, (getAbbr(t)||"").toUpperCase().replace(/[^A-Z]/g,"").slice(0,3));
    if(!Array.isArray(getRoster(t))) setRoster(t, []);
    setRoster(t, getRoster(t).slice(0,12));
    while(getRoster(t).length < 12) getRoster(t).push({id:"scp_"+uid(), number:"", name:""});
    getRoster(t).forEach(p=>{
      normalizePlayer(p);
    });
  });
}

function scApplyTeamColor(k, hex){
  const team = ensureTeam(k==="a" ? "A" : "B");
  setColor(team, hex);
  document.documentElement.style.setProperty(`--team-${k}-color`, hex);
  saveConfig();
  document.getElementById(`sc-team-${k}-color`).value = hex;
  document.getElementById(`gs-team-${k}-color`).value = hex;
}

function scPlayerLabel(p){
  const num = (p.number||"").trim();
  const name = (p.name||"").trim();
  if(!num && !name) return "";
  return num ? `${num} - ${name}` : name;
}

function scUpdateTeamLabels(){
  document.getElementById("sc-legend-a-made").textContent = getName(config.teamA) + " — convertido";
  document.getElementById("sc-legend-a-missed").textContent = getName(config.teamA) + " — falhado";
  document.getElementById("sc-legend-b-made").textContent = getName(config.teamB) + " — convertido";
  document.getElementById("sc-legend-b-missed").textContent = getName(config.teamB) + " — falhado";
  document.getElementById("sc-filter-a-label").textContent = getName(config.teamA);
  document.getElementById("sc-filter-b-label").textContent = getName(config.teamB);
}

/* ---- Deteção automática da zona pintada (raquete) ---- */
function scIsInPaint(x, y){
  return x>=169.6 && x<=330.4 && y>=275.8 && y<=466;
}
function scIs3PT(x, y){
  if(typeof x!=="number") return false;
  if(x<33.5 || x>466.5) return true; // esquina (corner 3)
  const dx = x-250, dy = y-414.3;
  return Math.sqrt(dx*dx+dy*dy) > 221.4;
}

function scRenderTeamGrids(){
  ["A","B"].forEach(key=>{
    const grid = document.getElementById(`sc-team-${key.toLowerCase()}-grid`);
    if(!grid) return;
    const team = ensureTeam(key==="A" ? "A" : "B");
    grid.innerHTML = getRoster(team).map(p=>{
      const label = scPlayerLabel(p);
      const empty = label==="";
      return `<button class="sc-grid-player-btn ${empty?'hidden':''}" data-team="${key}" data-id="${p.id}">${escapeHtml(label)}</button>`;
    }).join("") + `<button class="sc-skip-btn" data-team="${key}">Sem atleta identificado</button>`;
    grid.classList.toggle("disabled", scStep!==2);
    grid.querySelectorAll(".sc-grid-player-btn:not(.hidden)").forEach(btn=>{
      btn.addEventListener("click", ()=>{
        if(scStep!==2){ toast("Escolhe primeiro Made/Attempt."); return; }
        const teamKey = btn.dataset.team, id = btn.dataset.id;
        const p = getRoster(ensureTeam(teamKey==="A" ? "A" : "B")).find(x=>x.id===id);
        scPendingPlayer = { teamKey, playerId:id, label: p ? scPlayerLabel(p) : "" };
        if(scPendingType==="FT"){ scRegisterShot(null, null); } else { scGoToStep(3); }
      });
    });
    grid.querySelector(".sc-skip-btn").addEventListener("click", ()=>{
      if(scStep!==2){ toast("Escolhe primeiro Made/Attempt."); return; }
      scPendingPlayer = { teamKey:key, playerId:null, label:"Sem atleta" };
      if(scPendingType==="FT"){ scRegisterShot(null, null); } else { scGoToStep(3); }
    });
  });
}

function scRenderTeamEditors(){
  ["A","B"].forEach(key=>{
    const team = ensureTeam(key==="A" ? "A" : "B");
    const k = key.toLowerCase();
    const nameInput = document.getElementById(`sc-team-${k}-name`);
    nameInput.value = getName(team);
    document.getElementById(`sc-team-${k}-color`).value = getColor(team);
    const list = document.getElementById(`sc-team-${k}-edit-list`);
    list.innerHTML = getRoster(team).map((p,i)=>`
      <div class="sc-edit-row">
        <input type="text" class="sc-edit-num" data-team="${key}" data-i="${i}" value="${escapeHtml(p.number||'')}" placeholder="Nº" maxlength="3">
        <input type="text" class="sc-edit-name" data-team="${key}" data-i="${i}" value="${escapeHtml(p.name||'')}" placeholder="Nome do atleta">
      </div>`).join("");
    list.querySelectorAll(".sc-edit-num, .sc-edit-name").forEach(inp=>{
      inp.addEventListener("input", e=>{
        const t = ensureTeam(e.target.dataset.team==="A" ? "A" : "B");
        const i = +e.target.dataset.i;
        if(e.target.classList.contains("sc-edit-num")) getRoster(t)[i].number = e.target.value;
        else getRoster(t)[i].name = e.target.value;
        saveConfig();
        scRenderTeamGrids();
        scRenderPlayerFilter();
      });
    });
  });
}
