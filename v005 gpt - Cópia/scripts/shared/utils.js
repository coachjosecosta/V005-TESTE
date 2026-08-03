/* =========================================================
   UTILITÁRIOS PARTILHADOS (sem estado)
   Extraído fisicamente da V004 (Implementação 1 da Fase V005).
   Conteúdo inalterado — apenas relocalizado.
   ========================================================= */
function uid(){ return Math.random().toString(36).slice(2,10) + Date.now().toString(36); }
function fmtTime(t){
  if(!isFinite(t) || t<0) t = 0;
  const m = Math.floor(t/60), s = Math.floor(t%60);
  return String(m).padStart(2,"0")+":"+String(s).padStart(2,"0");
}
function escapeHtml(s){ return (s||"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
function sanitizeFilename(s){ return (s||"clip").replace(/[^a-z0-9_-]+/gi,"_").slice(0,60); }

// ---- Carregadores partilhados (script externo / JSZip) ----
function nacLoadExternalScript(src){
  return new Promise((resolve, reject)=>{
    const s = document.createElement("script");
    s.src = src;
    s.onload = ()=>resolve();
    s.onerror = ()=>reject(new Error("Falha ao carregar "+src));
    document.head.appendChild(s);
  });
}
