/* =========================================================
   HUB DE VÍDEO PARTILHADO ENTRE PÁGINAS
   Cada página (Análise de Vídeo, Shot Chart, Jogo Completo, Ferramenta de
   Corte) tem o seu PRÓPRIO leitor de vídeo, totalmente independente (nunca
   reparentado — por isso nunca "esquece" o vídeo ao mudar de página nem
   quebra o scroll/resize). Quando se carrega um ficheiro/link numa página,
   este hub avisa as restantes para carregarem o mesmo vídeo nos seus
   próprios leitores. A reprodução/tempo atual de cada leitor é independente.

   Extraído fisicamente da V004 (Implementação 1 da Fase V005).
   Conteúdo inalterado — apenas relocalizado.
   ========================================================= */
window.__nacScoutVideoHub = { players: [] };
function nacGetPlayers(){ return window.__nacScoutVideoHub.players; }
function nacRegisterVideoPlayer(player){ window.__nacScoutVideoHub.players.push(player); }
function nacBroadcastVideo(kind, payload, source){
  nacGetPlayers().forEach(p=>{
    if(p === source) return;
    try{ if(kind === "local") p.loadLocal(payload); else p.loadYouTube(payload); }catch(e){}
  });
}
function nacPauseInactivePlayers(activeName){
  nacGetPlayers().forEach(p=>{
    if(p.name !== activeName && p.pause){ try{ p.pause(); }catch(e){} }
  });
}
