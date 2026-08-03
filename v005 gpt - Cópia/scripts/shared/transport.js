/* =========================================================
   REDIMENSIONAMENTO DO VIDEO (video-analysis + ferramenta de corte)

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas). Depende de scripts/shared/persistence.js (getVideoWidth,
   setVideoWidth, saveConfig) e de getCutVideoWidth/setCutVideoWidth/
   saveCutSettings, que permanecem no modulo da Ferramenta de Corte.

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 1/N:
   Redimensionamento do video). Conteudo inalterado -- apenas
   relocalizado.
   ========================================================= */

const videoCol = document.getElementById("video-col");
videoCol.style.width = (getVideoWidth()||480)+"px";
const videoShellEl = document.getElementById("video-shell");

const videoHandle = document.getElementById("video-resize-handle");
function syncVideoHandleHeight(){
  videoHandle.style.height = videoShellEl.getBoundingClientRect().height + "px";
}
syncVideoHandleHeight();
window.addEventListener("resize", syncVideoHandleHeight);

let vhDragging = false, vhStartX = 0, vhStartWidth = 0;
function vhMove(clientX){
  const delta = clientX - vhStartX;
  const newWidth = Math.max(200, Math.min(2000, vhStartWidth + delta));
  videoCol.style.width = newWidth+"px";
  syncVideoHandleHeight();
}
function vhEnd(){
  if(!vhDragging) return;
  vhDragging = false;
  document.body.style.userSelect = "";
  videoHandle.classList.remove("dragging");
  setVideoWidth(parseInt(videoCol.style.width, 10));
  saveConfig();
  syncVideoHandleHeight();
}
videoHandle.addEventListener("mousedown", (e)=>{
  vhDragging = true;
  vhStartX = e.clientX;
  vhStartWidth = videoCol.getBoundingClientRect().width;
  document.body.style.userSelect = "none";
  videoHandle.classList.add("dragging");
  e.preventDefault();
});
window.addEventListener("mousemove", (e)=>{ if(vhDragging) vhMove(e.clientX); });
window.addEventListener("mouseup", vhEnd);
videoHandle.addEventListener("touchstart", (e)=>{
  vhDragging = true;
  vhStartX = e.touches[0].clientX;
  vhStartWidth = videoCol.getBoundingClientRect().width;
  videoHandle.classList.add("dragging");
}, {passive:true});
window.addEventListener("touchmove", (e)=>{ if(vhDragging) vhMove(e.touches[0].clientX); }, {passive:true});
window.addEventListener("touchend", vhEnd);

/* ---- Slide bar para ajustar a largura do vídeo ---- */
const videoColC = document.getElementById("video-col-cut");
const videoShellElC = document.getElementById("video-shell-cut");
const videoHandleC = document.getElementById("video-resize-handle-cut");
function syncVideoHandleHeightC(){
  videoHandleC.style.height = videoShellElC.getBoundingClientRect().height + "px";
}
syncVideoHandleHeightC();
window.addEventListener("resize", syncVideoHandleHeightC);
let vhDraggingC = false, vhStartXC = 0, vhStartWidthC = 0;
function vhMoveC(clientX){
  const delta = clientX - vhStartXC;
  const newWidth = Math.max(200, Math.min(2000, vhStartWidthC + delta));
  videoColC.style.width = newWidth+"px";
  syncVideoHandleHeightC();
}
function vhEndC(){
  if(!vhDraggingC) return;
  vhDraggingC = false;
  document.body.style.userSelect = "";
  videoHandleC.classList.remove("dragging");
  setCutVideoWidth(parseInt(videoColC.style.width, 10));
  saveCutSettings();
  syncVideoHandleHeightC();
}
videoHandleC.addEventListener("mousedown", (e)=>{
  vhDraggingC = true;
  vhStartXC = e.clientX;
  vhStartWidthC = videoColC.getBoundingClientRect().width;
  document.body.style.userSelect = "none";
  videoHandleC.classList.add("dragging");
  e.preventDefault();
});
window.addEventListener("mousemove", (e)=>{ if(vhDraggingC) vhMoveC(e.clientX); });
window.addEventListener("mouseup", vhEndC);
videoHandleC.addEventListener("touchstart", (e)=>{
  vhDraggingC = true;
  vhStartXC = e.touches[0].clientX;
  vhStartWidthC = videoColC.getBoundingClientRect().width;
  videoHandleC.classList.add("dragging");
}, {passive:true});
window.addEventListener("touchmove", (e)=>{ if(vhDraggingC) vhMoveC(e.touches[0].clientX); }, {passive:true});
window.addEventListener("touchend", vhEndC);

/* =========================================================
   POPOUT DE VIDEO (video-analysis + ferramenta de corte)

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas). Nota: a versao da Ferramenta de Corte inclui polling
   (popoutLastTimeC/popoutLastPausedC/popoutPollTimerC,
   startPopoutPollC/stopPopoutPollC) que nao existe na versao da
   Analise de Video -- divergencia ja existente no original, preservada
   tal qual.

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 2/N:
   Popout de video). Conteudo inalterado -- apenas relocalizado.
   ========================================================= */

/* ---- Vídeo numa janela separada (2 ecrãs) ---- */
let popoutWin = null;

function safeCurrentTime(){
  try{ return adapter ? adapter.getCurrentTime() : 0; }catch(e){ return 0; }
}
function safeIsPaused(){
  try{ return adapter ? adapter.isPaused() : true; }catch(e){ return true; }
}

function restoreVideoToMainWindow(curTime){
  if(!session) return;
  if(getSessionType(session) === "local"){
    localVideoEl = document.getElementById("local-video");
    localVideoEl.style.display = "block";
    if(currentLocalFile){
      localVideoEl.src = URL.createObjectURL(currentLocalFile);
      localVideoEl.addEventListener("loadedmetadata", function onMeta(){
        localVideoEl.currentTime = curTime;
        setTimeout(()=>{ if(Math.abs(localVideoEl.currentTime-curTime)>0.5) localVideoEl.currentTime = curTime; }, 200);
        localVideoEl.removeEventListener("loadedmetadata", onMeta);
      });
    }
  } else if(getSessionType(session) === "youtube"){
    document.getElementById("yt-player").style.display = "block";
    if(window.YT && window.YT.Player){
      ytPlayer = new YT.Player("yt-player", {
        height:"100%", width:"100%",
        videoId: getSessionMeta(session).ident,
        playerVars:{ playsinline:1, start: Math.floor(curTime) },
        events:{
          onReady:function(){
            try{ ytPlayer.seekTo(curTime, true); }catch(e){}
          },
          onError:function(e){ handleYTError(e.data); }
        }
      });
    }
  }
  document.getElementById("video-popout-msg").style.display = "none";
}

function closeVideoPopout(){
  if(!popoutWin) return;
  const curTime = safeCurrentTime();
  if(!popoutWin.closed) popoutWin.close();
  popoutWin = null;
  restoreVideoToMainWindow(curTime);
}
document.getElementById("btn-popout-return").addEventListener("click", closeVideoPopout);

document.getElementById("btn-popout").addEventListener("click", ()=>{
  if(!session || !adapter){ toast("Carrega um vídeo primeiro."); return; }
  if(popoutWin && !popoutWin.closed){ popoutWin.focus(); return; }

  popoutWin = window.open("", "scout_video_popout", "width=960,height=580,menubar=no,toolbar=no,location=no,status=no");
  if(!popoutWin){
    toast("O browser bloqueou a janela pop-up — autoriza pop-ups para este site e tenta novamente.");
    popoutWin = null;
    return;
  }

  const doc = popoutWin.document;
  doc.open();
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Vídeo — Scout Basquetebol</title>
    <style>
      html,body{margin:0;background:#000;height:100%;overflow:hidden;}
      #wrap{width:100%;height:100%;}
      #wrap video, #yt-pop-player{width:100%;height:100%;display:block;border:none;}
    </style>
  </head><body><div id="wrap"></div></body></html>`);
  doc.close();

  const wrap = doc.getElementById("wrap");
  const wasPaused = safeIsPaused();
  const curTime = safeCurrentTime();

  if(getSessionType(session) === "local"){
    if(!currentLocalFile){
      toast("Carrega novamente o ficheiro de vídeo local primeiro.");
      popoutWin.close(); popoutWin = null;
      return;
    }
    const v = doc.createElement("video");
    v.playsInline = true;
    v.controls = true;
    v.src = URL.createObjectURL(currentLocalFile);
    wrap.appendChild(v);
    v.addEventListener("loadedmetadata", ()=>{
      v.currentTime = curTime;
      v.playbackRate = currentSpeed;
      setTimeout(()=>{ if(Math.abs(v.currentTime-curTime)>0.5) v.currentTime = curTime; }, 200);
      if(!wasPaused) v.play();
    });
    localVideoEl = v;
  } else if(getSessionType(session) === "youtube"){
    const div = doc.createElement("div");
    div.id = "yt-pop-player";
    wrap.appendChild(div);
    const tag = doc.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    doc.head.appendChild(tag);
    popoutWin.onYouTubeIframeAPIReady = function(){
      ytPlayer = new popoutWin.YT.Player("yt-pop-player", {
        height:"100%", width:"100%",
        videoId: getSessionMeta(session).ident,
        playerVars:{ playsinline:1, start: Math.floor(curTime) },
        events:{
          onReady:function(){
            try{ ytPlayer.seekTo(curTime, true); }catch(e){}
            try{ ytPlayer.setPlaybackRate(currentSpeed); }catch(e){}
            if(!wasPaused) ytPlayer.playVideo();
          },
          onError:function(e){ handleYTError(e.data); }
        }
      });
    };
  }

  document.getElementById("video-empty").style.display = "none";
  document.getElementById("local-video").style.display = "none";
  document.getElementById("yt-player").style.display = "none";
  document.getElementById("video-popout-msg").style.display = "flex";

  popoutWin.addEventListener("beforeunload", ()=>{
    setTimeout(()=>{
      if(!popoutWin || popoutWin.closed){
        popoutWin = null;
        restoreVideoToMainWindow(curTime);
        toast("A janela do vídeo foi fechada — o vídeo voltou para aqui.");
      }
    }, 60);
  });

  toast("Vídeo aberto numa nova janela — arrasta-a para o outro ecrã.");
});

/* ---- Vídeo numa janela separada (segundo ecrã) ---- */
let popoutWinC = null;
let popoutLastTimeC = 0, popoutLastPausedC = true, popoutPollTimerC = null;
function safeCurrentTimeC(){ try{ return adapterC ? adapterC.getCurrentTime() : 0; }catch(e){ return 0; } }
function safeIsPausedC(){ try{ return adapterC ? adapterC.isPaused() : true; }catch(e){ return true; } }
function startPopoutPollC(){
  stopPopoutPollC();
  popoutPollTimerC = setInterval(()=>{
    popoutLastTimeC = safeCurrentTimeC();
    popoutLastPausedC = safeIsPausedC();
  }, 400);
}
function stopPopoutPollC(){ if(popoutPollTimerC){ clearInterval(popoutPollTimerC); popoutPollTimerC = null; } }

function restoreVideoToMainWindowC(curTime, wasPaused){
  if(!sessionC) return;
  if(getSessionCType(sessionC) === "local"){
    localVideoElC = document.getElementById("local-video-cut");
    localVideoElC.style.display = "block";
    if(currentLocalFileC){
      localVideoElC.src = URL.createObjectURL(currentLocalFileC);
      localVideoElC.addEventListener("loadedmetadata", function onMeta(){
        localVideoElC.currentTime = curTime;
        if(!wasPaused) localVideoElC.play();
        localVideoElC.removeEventListener("loadedmetadata", onMeta);
      });
    }
  } else if(getSessionCType(sessionC) === "youtube"){
    document.getElementById("yt-player-cut").style.display = "block";
    if(window.YT && window.YT.Player){
      ytPlayerC = new YT.Player("yt-player-cut", {
        height:"100%", width:"100%",
        videoId: getSessionCMeta(sessionC).ident,
        playerVars:{ playsinline:1, start: Math.floor(curTime) },
        events:{
          onReady:function(){
            try{ ytPlayerC.seekTo(curTime, true); }catch(e){}
            if(!wasPaused){ try{ ytPlayerC.playVideo(); }catch(e){} }
          },
          onError:function(e){ handleYTErrorC(e.data); }
        }
      });
    }
  }
  document.getElementById("video-popout-msg-cut").style.display = "none";
}
function closeVideoPopoutC(){
  if(!popoutWinC) return;
  const curTime = safeCurrentTimeC();
  const wasPaused = safeIsPausedC();
  stopPopoutPollC();
  if(!popoutWinC.closed) popoutWinC.close();
  popoutWinC = null;
  restoreVideoToMainWindowC(curTime, wasPaused);
}
document.getElementById("btn-popout-return-cut").addEventListener("click", closeVideoPopoutC);

document.getElementById("btn-popout-cut").addEventListener("click", ()=>{
  if(!sessionC || !adapterC){ toastC("Carrega um vídeo primeiro."); return; }
  if(popoutWinC && !popoutWinC.closed){ popoutWinC.focus(); return; }

  popoutWinC = window.open("", "scout_cut_video_popout", "width=960,height=580,menubar=no,toolbar=no,location=no,status=no");
  if(!popoutWinC){
    toastC("O browser bloqueou a janela pop-up — autoriza pop-ups para este site e tenta novamente.");
    popoutWinC = null;
    return;
  }

  const doc = popoutWinC.document;
  doc.open();
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Vídeo — Ferramenta de Corte</title>
    <style>
      html,body{margin:0;background:#000;height:100%;overflow:hidden;}
      #wrap{width:100%;height:100%;}
      #wrap video, #yt-pop-player-cut{width:100%;height:100%;display:block;border:none;}
    </style>
  </head><body><div id="wrap"></div></body></html>`);
  doc.close();

  const wrap = doc.getElementById("wrap");
  const wasPaused = safeIsPausedC();
  const curTime = safeCurrentTimeC();
  popoutLastTimeC = curTime;
  popoutLastPausedC = wasPaused;

  if(getSessionCType(sessionC) === "local"){
    if(!currentLocalFileC){
      toastC("Carrega novamente o ficheiro de vídeo local primeiro.");
      popoutWinC.close(); popoutWinC = null;
      return;
    }
    const v = doc.createElement("video");
    v.playsInline = true;
    v.controls = true;
    v.src = URL.createObjectURL(currentLocalFileC);
    wrap.appendChild(v);
    v.addEventListener("loadedmetadata", ()=>{
      v.currentTime = curTime;
      v.playbackRate = currentSpeedC;
      if(!wasPaused) v.play();
    });
    localVideoElC = v;
  } else if(getSessionCType(sessionC) === "youtube"){
    const div = doc.createElement("div");
    div.id = "yt-pop-player-cut";
    wrap.appendChild(div);
    const tag = doc.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    doc.head.appendChild(tag);
    popoutWinC.onYouTubeIframeAPIReady = function(){
      ytPlayerC = new popoutWinC.YT.Player("yt-pop-player-cut", {
        height:"100%", width:"100%",
        videoId: getSessionCMeta(sessionC).ident,
        playerVars:{ playsinline:1, start: Math.floor(curTime) },
        events:{
          onReady:function(){
            try{ ytPlayerC.seekTo(curTime, true); }catch(e){}
            try{ ytPlayerC.setPlaybackRate(currentSpeedC); }catch(e){}
            if(!wasPaused) ytPlayerC.playVideo();
          },
          onError:function(e){ handleYTErrorC(e.data); }
        }
      });
    };
  }

  document.getElementById("video-empty-cut").style.display = "none";
  document.getElementById("local-video-cut").style.display = "none";
  document.getElementById("yt-player-cut").style.display = "none";
  document.getElementById("video-popout-msg-cut").style.display = "flex";
  startPopoutPollC();

  popoutWinC.addEventListener("beforeunload", ()=>{
    setTimeout(()=>{
      if(!popoutWinC || popoutWinC.closed){
        popoutWinC = null;
        stopPopoutPollC();
        restoreVideoToMainWindowC(popoutLastTimeC, popoutLastPausedC);
        toastC("A janela do vídeo foi fechada — o vídeo voltou para aqui.");
      }
    }, 60);
  });

  toastC("Vídeo aberto numa nova janela — arrasta-a para o outro ecrã.");
});

/* =========================================================
   ADAPTADORES DE VIDEO (video-analysis + ferramenta de corte)

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas). Inclui extractYouTubeId duplicada em ambos os lados
   (mesma logica, closures separadas na origem) -- ao serem
   fisicamente colocadas no mesmo ficheiro global, a segunda
   declaracao de function substitui a primeira no escopo global
   (semantica normal de redeclaracao de function em JS); como as duas
   sao identicas, o comportamento observavel nao se altera. Nao e uma
   unificacao de logica -- e um efeito colateral inerente de mover
   duas funcoes homonimas para o mesmo ficheiro.

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 3/N:
   Adaptadores de video). Conteudo inalterado -- apenas relocalizado.
   ========================================================= */

/* =========================================================
   ADAPTADORES DE VÍDEO (interface comum)
   ========================================================= */
let localVideoEl = document.getElementById("local-video");

const LocalAdapter = {
  type:"local",
  load(file){
    const url = URL.createObjectURL(file);
    localVideoEl.src = url;
    localVideoEl.style.display = "block";
    document.getElementById("yt-player").style.display = "none";
    document.getElementById("video-empty").style.display = "none";
    localVideoEl.playbackRate = currentSpeed;
    currentLocalFile = file;
    getOrCreateSession("local", file.name+"_"+file.size, file.name);
  },
  getCurrentTime(){ return localVideoEl.currentTime || 0; },
  seekTo(t){ localVideoEl.currentTime = Math.max(0,t); },
  play(){ localVideoEl.play(); },
  pause(){ localVideoEl.pause(); },
  getDuration(){ return localVideoEl.duration || 0; },
  isPaused(){ return localVideoEl.paused; },
  setSpeed(v){ localVideoEl.playbackRate = v; }
};

let ytPlayer = null, ytReady = false, ytPendingId = null;

function handleYTError(code){
  const messages = {
    2:   "Link do YouTube inválido (ID do vídeo mal formado).",
    5:   "Erro do leitor HTML5 do YouTube — tenta recarregar a página.",
    100: "Este vídeo não existe ou foi removido/tornado privado.",
    101: "O dono deste vídeo desativou a reprodução fora do YouTube (embedding). Escolhe outro vídeo ou descarrega-o e usa como ficheiro local.",
    150: "O dono deste vídeo desativou a reprodução fora do YouTube (embedding). Escolhe outro vídeo ou descarrega-o e usa como ficheiro local."
  };
  toast(messages[code] || ("Erro a carregar o vídeo do YouTube (código "+code+")."));
  document.getElementById("video-empty").style.display = "flex";
}

window.onYouTubeIframeAPIReady = function(){
  ytReady = true;
  ytPlayer = new YT.Player('yt-player', {
    height:'100%', width:'100%',
    playerVars:{ playsinline:1 },
    events:{
      onReady:function(){
        if(ytPendingId){ ytPlayer.cueVideoById(ytPendingId); ytPendingId=null; }
        try{ ytPlayer.setPlaybackRate(currentSpeed); }catch(e){}
      },
      onError:function(e){ handleYTError(e.data); }
    }
  });
};
(function injectYT(){
  const tag = document.createElement('script');
  tag.src = "https://www.youtube.com/iframe_api";
  tag.onerror = function(){
    toast("Não foi possível carregar a API do YouTube — verifica a ligação à internet ou se estás a abrir o ficheiro via file:// (usa um servidor local em alternativa).");
  };
  document.head.appendChild(tag);
})();
setTimeout(function(){
  if(!ytReady){
    console.warn("YouTube IFrame API não respondeu a tempo. Se abriste este ficheiro com duplo-clique (file://), corre um servidor local ou usa o Netlify Drop.");
  }
}, 4000);

function extractYouTubeId(url){
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
  if(m) return m[1];
  if(/^[A-Za-z0-9_-]{11}$/.test(url.trim())) return url.trim();
  return null;
}

const YouTubeAdapter = {
  type:"youtube",
  load(url){
    const id = extractYouTubeId(url);
    if(!id){ toast("Link do YouTube inválido."); return; }
    localVideoEl.style.display = "none";
    document.getElementById("yt-player").style.display = "block";
    document.getElementById("video-empty").style.display = "none";
    if(ytReady && ytPlayer && ytPlayer.cueVideoById){
      ytPlayer.cueVideoById(id);
      try{ ytPlayer.setPlaybackRate(currentSpeed); }catch(e){}
    } else {
      ytPendingId = id;
    }
    getOrCreateSession("youtube", id, "YouTube: "+id);
  },
  getCurrentTime(){ return (ytPlayer && ytPlayer.getCurrentTime) ? ytPlayer.getCurrentTime() : 0; },
  seekTo(t){ if(ytPlayer && ytPlayer.seekTo) ytPlayer.seekTo(Math.max(0,t), true); },
  play(){ if(ytPlayer && ytPlayer.playVideo) ytPlayer.playVideo(); },
  pause(){ if(ytPlayer && ytPlayer.pauseVideo) ytPlayer.pauseVideo(); },
  getDuration(){ return (ytPlayer && ytPlayer.getDuration) ? ytPlayer.getDuration() : 0; },
  isPaused(){ return !(ytPlayer && ytPlayer.getPlayerState && ytPlayer.getPlayerState()===1); },
  setSpeed(v){ if(ytPlayer && ytPlayer.setPlaybackRate) try{ ytPlayer.setPlaybackRate(v); }catch(e){} }
};

/* =========================================================
   ADAPTADORES DE VÍDEO (interface comum — local / YouTube)
   ========================================================= */
let localVideoElC = document.getElementById("local-video-cut");

const LocalAdapterC = {
  type:"local",
  load(file){
    const url = URL.createObjectURL(file);
    localVideoElC.src = url;
    localVideoElC.style.display = "block";
    document.getElementById("yt-player-cut").style.display = "none";
    document.getElementById("video-empty-cut").style.display = "none";
    localVideoElC.playbackRate = currentSpeedC;
    currentLocalFileC = file;
    getOrCreateSessionC("local", file.name+"_"+file.size, file.name);
  },
  getCurrentTime(){ return localVideoElC.currentTime || 0; },
  seekTo(t){ localVideoElC.currentTime = Math.max(0,t); },
  play(){ localVideoElC.play(); },
  pause(){ localVideoElC.pause(); },
  getDuration(){ return localVideoElC.duration || 0; },
  isPaused(){ return localVideoElC.paused; },
  setSpeed(v){ localVideoElC.playbackRate = v; }
};

let ytPlayerC = null, ytReadyC = false, ytPendingIdC = null;

function handleYTErrorC(code){
  const messages = {
    2:   "Link do YouTube inválido (ID do vídeo mal formado).",
    5:   "Erro do leitor HTML5 do YouTube — tenta recarregar a página.",
    100: "Este vídeo não existe ou foi removido/tornado privado.",
    101: "O dono deste vídeo desativou a reprodução fora do YouTube (embedding). Escolhe outro vídeo ou descarrega-o e usa como ficheiro local.",
    150: "O dono deste vídeo desativou a reprodução fora do YouTube (embedding). Escolhe outro vídeo ou descarrega-o e usa como ficheiro local."
  };
  toastC(messages[code] || ("Erro a carregar o vídeo do YouTube (código "+code+")."));
  document.getElementById("video-empty-cut").style.display = "flex";
}

// A API do YouTube já é carregada pela 1ª secção — encadeia o callback global
// em vez de o substituir, para não quebrar o vídeo da 1ª secção.
const prevOnYTReady = window.onYouTubeIframeAPIReady;
window.onYouTubeIframeAPIReady = function(){
  if(typeof prevOnYTReady === "function"){ try{ prevOnYTReady(); }catch(e){} }
  ytReadyC = true;
  ytPlayerC = new YT.Player('yt-player-cut', {
    height:'100%', width:'100%',
    playerVars:{ playsinline:1 },
    events:{
      onReady:function(){
        if(ytPendingIdC){ ytPlayerC.cueVideoById(ytPendingIdC); ytPendingIdC=null; }
        try{ ytPlayerC.setPlaybackRate(currentSpeedC); }catch(e){}
      },
      onError:function(e){ handleYTErrorC(e.data); }
    }
  });
};
// Se a API já estiver pronta (ex: 1ª secção já a carregou antes deste script correr), inicializa já.
if(window.YT && window.YT.Player && !ytPlayerC){
  window.onYouTubeIframeAPIReady();
}


function extractYouTubeId(url){
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
  if(m) return m[1];
  if(/^[A-Za-z0-9_-]{11}$/.test(url.trim())) return url.trim();
  return null;
}

const YouTubeAdapterC = {
  type:"youtube",
  load(url){
    const id = extractYouTubeId(url);
    if(!id){ toastC("Link do YouTube inválido."); return; }
    localVideoElC.style.display = "none";
    document.getElementById("yt-player-cut").style.display = "block";
    document.getElementById("video-empty-cut").style.display = "none";
    if(ytReadyC && ytPlayerC && ytPlayerC.cueVideoById){
      ytPlayerC.cueVideoById(id);
      try{ ytPlayerC.setPlaybackRate(currentSpeedC); }catch(e){}
    } else {
      ytPendingIdC = id;
    }
    getOrCreateSessionC("youtube", id, "YouTube: "+id);
  },
  getCurrentTime(){ return (ytPlayerC && ytPlayerC.getCurrentTime) ? ytPlayerC.getCurrentTime() : 0; },
  seekTo(t){ if(ytPlayerC && ytPlayerC.seekTo) ytPlayerC.seekTo(Math.max(0,t), true); },
  play(){ if(ytPlayerC && ytPlayerC.playVideo) ytPlayerC.playVideo(); },
  pause(){ if(ytPlayerC && ytPlayerC.pauseVideo) ytPlayerC.pauseVideo(); },
  getDuration(){ return (ytPlayerC && ytPlayerC.getDuration) ? ytPlayerC.getDuration() : 0; },
  isPaused(){ return !(ytPlayerC && ytPlayerC.getPlayerState && ytPlayerC.getPlayerState()===1); },
  setSpeed(v){ if(ytPlayerC && ytPlayerC.setPlaybackRate) try{ ytPlayerC.setPlaybackRate(v); }catch(e){} }
};

/* =========================================================
   TRANSPORTE / SEEK (video-analysis + ferramenta de corte)

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas).

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 4/N:
   Transporte / Seek). Conteudo inalterado -- apenas relocalizado.
   ========================================================= */

let currentSpeed = getPlaybackSpeed() || 1;

/* =========================================================
   TRANSPORTE (play/pause, seek, tempo, velocidade, tamanho)
   ========================================================= */
let seekKeyPendingDelta = 0;
let seekKeyRafScheduled = false;
function applySeekKeyFrame(){
  seekKeyRafScheduled = false;
  if(!adapter || seekKeyPendingDelta===0) return;
  adapter.seekTo(adapter.getCurrentTime()+seekKeyPendingDelta);
  seekKeyPendingDelta = 0;
}
function seekRelative(delta){
  if(!adapter) return;
  seekKeyPendingDelta += delta;
  if(!seekKeyRafScheduled){
    seekKeyRafScheduled = true;
    requestAnimationFrame(applySeekKeyFrame);
  }
}
function togglePlayPause(){
  if(!adapter) return;
  if(adapter.isPaused()){ adapter.play(); } else { adapter.pause(); }
}

document.getElementById("btn-playpause").addEventListener("click", togglePlayPause);
document.getElementById("video-shell").addEventListener("click", (e)=>{
  if(e.target.closest("#video-popout-msg")) return;
  if(e.target.closest("#video-empty")) return;
  togglePlayPause();
});

const seekbar = document.getElementById("seekbar");
const seekTooltip = document.createElement("div");
seekTooltip.className = "seek-tooltip";
seekbar.appendChild(seekTooltip);
const seekThumb = document.createElement("div");
seekThumb.className = "seek-thumb";
seekbar.appendChild(seekThumb);

let seekScrubbing = false;
let seekPendingClientX = null;
let seekRafScheduled = false;

function seekbarTimeAt(clientX){
  const rect = seekbar.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (clientX-rect.left)/rect.width));
  return ratio * (adapter ? adapter.getDuration() : 0);
}
function showSeekTooltip(clientX){
  const rect = seekbar.getBoundingClientRect();
  const clamped = Math.min(rect.right, Math.max(rect.left, clientX));
  const x = clamped - rect.left;
  seekTooltip.style.left = x+"px";
  seekTooltip.textContent = fmtTime(seekbarTimeAt(clamped));
  seekTooltip.style.display = "block";
}
function applySeekFrame(){
  seekRafScheduled = false;
  if(!seekScrubbing || seekPendingClientX==null || !adapter) return;
  adapter.seekTo(seekbarTimeAt(seekPendingClientX));
  showSeekTooltip(seekPendingClientX);
}
function scheduleSeek(clientX){
  seekPendingClientX = clientX;
  if(!seekRafScheduled){
    seekRafScheduled = true;
    requestAnimationFrame(applySeekFrame);
  }
}
seekbar.addEventListener("mousemove", (e)=>{
  if(!adapter) return;
  showSeekTooltip(e.clientX);
});
seekbar.addEventListener("mouseleave", ()=>{
  if(!seekScrubbing) seekTooltip.style.display = "none";
});
seekbar.addEventListener("mousedown", (e)=>{
  if(!adapter) return;
  seekScrubbing = true;
  adapter.seekTo(seekbarTimeAt(e.clientX));
  showSeekTooltip(e.clientX);
  e.preventDefault();
});
window.addEventListener("mousemove", (e)=>{
  if(!seekScrubbing || !adapter) return;
  scheduleSeek(e.clientX);
});
window.addEventListener("mouseup", ()=>{
  if(!seekScrubbing) return;
  seekScrubbing = false;
  seekTooltip.style.display = "none";
});
// Suporte tátil (toque) para a linha temporal
seekbar.addEventListener("touchstart", (e)=>{
  if(!adapter) return;
  seekScrubbing = true;
  const x = e.touches[0].clientX;
  adapter.seekTo(seekbarTimeAt(x));
  showSeekTooltip(x);
}, {passive:true});
window.addEventListener("touchmove", (e)=>{
  if(!seekScrubbing || !adapter) return;
  scheduleSeek(e.touches[0].clientX);
}, {passive:true});
window.addEventListener("touchend", ()=>{
  if(!seekScrubbing) return;
  seekScrubbing = false;
  seekTooltip.style.display = "none";
});

function renderSpeedSelect(){
  const sel = document.getElementById("speed-select");
  sel.innerHTML = SPEED_OPTIONS.map(v=>`<option value="${v}" ${v===currentSpeed?'selected':''}>${v}x</option>`).join("");
}
document.getElementById("speed-select").addEventListener("change", (e)=>{
  currentSpeed = +e.target.value;
  setPlaybackSpeed(currentSpeed);
  saveConfig();
  if(adapter && adapter.setSpeed) adapter.setSpeed(currentSpeed);
});

let currentSpeedC = 1;

/* =========================================================
   TRANSPORTE (play/pause, seek, tempo, velocidade)
   ========================================================= */
let seekKeyPendingDeltaC = 0, seekKeyRafScheduledC = false;
function applySeekKeyFrameC(){
  seekKeyRafScheduledC = false;
  if(!adapterC || seekKeyPendingDeltaC===0) return;
  adapterC.seekTo(adapterC.getCurrentTime()+seekKeyPendingDeltaC);
  seekKeyPendingDeltaC = 0;
}
function seekRelativeC(delta){
  if(!adapterC) return;
  seekKeyPendingDeltaC += delta;
  if(!seekKeyRafScheduledC){ seekKeyRafScheduledC = true; requestAnimationFrame(applySeekKeyFrameC); }
}
function togglePlayPauseC(){
  if(!adapterC) return;
  if(adapterC.isPaused()){ adapterC.play(); } else { adapterC.pause(); }
}
document.getElementById("btn-playpause-cut").addEventListener("click", togglePlayPauseC);
document.getElementById("video-shell-cut").addEventListener("click", (e)=>{
  if(e.target.closest("#video-empty-cut")) return;
  togglePlayPauseC();
});

const seekbarC = document.getElementById("seekbar-cut");
const seekThumbC = document.createElement("div");
seekThumbC.className = "seek-thumb";
seekbarC.appendChild(seekThumbC);
const seekTooltipC = document.createElement("div");
seekTooltipC.className = "seek-tooltip";
seekbarC.appendChild(seekTooltipC);

let seekScrubbingC = false, seekPendingClientXC = null, seekRafScheduledC = false;
function seekbarTimeAtC(clientX){
  const rect = seekbarC.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (clientX-rect.left)/rect.width));
  return ratio * (adapterC ? adapterC.getDuration() : 0);
}
function showSeekTooltipC(clientX){
  const rect = seekbarC.getBoundingClientRect();
  const clamped = Math.min(rect.right, Math.max(rect.left, clientX));
  const x = clamped - rect.left;
  seekTooltipC.style.left = x+"px";
  seekTooltipC.textContent = fmtTime(seekbarTimeAtC(clamped));
  seekTooltipC.style.display = "block";
}
function applySeekFrameC(){
  seekRafScheduledC = false;
  if(!seekScrubbingC || seekPendingClientXC==null || !adapterC) return;
  adapterC.seekTo(seekbarTimeAtC(seekPendingClientXC));
  showSeekTooltipC(seekPendingClientXC);
}
function scheduleSeekC(clientX){
  seekPendingClientXC = clientX;
  if(!seekRafScheduledC){ seekRafScheduledC = true; requestAnimationFrame(applySeekFrameC); }
}
seekbarC.addEventListener("mousemove", (e)=>{ if(adapterC) showSeekTooltipC(e.clientX); });
seekbarC.addEventListener("mouseleave", ()=>{ if(!seekScrubbingC) seekTooltipC.style.display = "none"; });
seekbarC.addEventListener("mousedown", (e)=>{
  if(!adapterC) return;
  seekScrubbingC = true;
  adapterC.seekTo(seekbarTimeAtC(e.clientX));
  showSeekTooltipC(e.clientX);
  e.preventDefault();
});
window.addEventListener("mousemove", (e)=>{ if(seekScrubbingC && adapterC) scheduleSeekC(e.clientX); });
window.addEventListener("mouseup", ()=>{ if(seekScrubbingC){ seekScrubbingC = false; seekTooltipC.style.display = "none"; } });
seekbarC.addEventListener("touchstart", (e)=>{
  if(!adapterC) return;
  seekScrubbingC = true;
  const x = e.touches[0].clientX;
  adapterC.seekTo(seekbarTimeAtC(x));
  showSeekTooltipC(x);
}, {passive:true});
window.addEventListener("touchmove", (e)=>{ if(seekScrubbingC && adapterC) scheduleSeekC(e.touches[0].clientX); }, {passive:true});
window.addEventListener("touchend", ()=>{ if(seekScrubbingC){ seekScrubbingC = false; seekTooltipC.style.display = "none"; } });

function renderSpeedSelectC(){
  const sel = document.getElementById("speed-select-cut");
  sel.innerHTML = SPEED_OPTIONS_CUT.map(v=>`<option value="${v}" ${v===currentSpeedC?'selected':''}>${v}x</option>`).join("");
}
document.getElementById("speed-select-cut").addEventListener("change", (e)=>{
  currentSpeedC = +e.target.value;
  setCutPlaybackSpeed(currentSpeedC);
  saveCutSettings();
  if(adapterC && adapterC.setSpeed) adapterC.setSpeed(currentSpeedC);
});

/* =========================================================
   FILA DE REPRODUCAO / EXPORTACAO (video-analysis + ferramenta de corte)

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas). currentLocalFile/currentLocalFileC permanecem no
   ficheiro principal (uso partilhado com blocos ainda nao extraidos).

   Nota: a versao da Analise de Video de openPlaylistFilterModal nao
   declara a variavel plfSelected (bug pre-existente na V004, nao
   corrigido aqui -- preservado tal qual). A versao da Ferramenta de
   Corte tem uma secao "PLAYLISTS / FILTRO" propria com plfSelectedC e
   plClipRowHtmlC, sem equivalente direto do lado da Analise de Video.

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 5/N:
   Fila de reproducao / exportacao). Conteudo inalterado -- apenas
   relocalizado.
   ========================================================= */

let playingClipEnd = null;

let playQueue = null;
let playQueueIndex = -1;

function stopQueue(silent){
  playQueue = null;
  playQueueIndex = -1;
  document.getElementById("queue-bar").style.display = "none";
  if(!silent) renderClipList();
}
function startQueue(clips){
  if(!adapter){ toast("Carrega um vídeo primeiro."); return; }
  if(!clips || clips.length===0){ toast("Não há clips para reproduzir."); return; }
  playQueue = clips.slice();
  playQueueIndex = -1;
  advanceQueue();
}
function advanceQueue(){
  playQueueIndex++;
  if(!playQueue || playQueueIndex>=playQueue.length){
    toast("Fim da playlist.");
    stopQueue(true);
    return;
  }
  const clip = playQueue[playQueueIndex];
  const disp = resolveButtonDisplay(clip);
  document.getElementById("queue-bar").style.display = "flex";
  document.getElementById("queue-bar-text").textContent =
    `A reproduzir ${playQueueIndex+1}/${playQueue.length} — ${disp.label} (${fmtTime(clip.start)})`;
  adapter.seekTo(clip.start);
  adapter.play();
  playingClipEnd = clip.end;
  highlightActivePlaylistRow(clip.id);
}
function highlightActivePlaylistRow(clipId){
  document.querySelectorAll("[data-pl-clip-id]").forEach(el=>{
    el.classList.toggle("playing", el.dataset.plClipId === clipId);
  });
}
document.getElementById("btn-queue-stop").addEventListener("click", ()=>{
  if(adapter) adapter.pause();
  playingClipEnd = null;
  stopQueue();
});

function tickTransport(){
  if(document.getElementById("module-video").style.display!=="none" || document.getElementById("module-shotchart").style.display!=="none" || document.getElementById("module-gamestats").style.display!=="none"){
    syncVideoHandleHeight();
  }
  if(adapter){
    const cur = adapter.getCurrentTime(), dur = adapter.getDuration();
    document.getElementById("tc-current").textContent = fmtTime(cur);
    document.getElementById("tc-duration").textContent = fmtTime(dur);
    const pct = dur ? (cur/dur*100) : 0;
    document.getElementById("seek-fill").style.width = pct+"%";
    seekThumb.style.left = pct+"%";
    document.getElementById("btn-playpause").textContent = adapter.isPaused() ? "▶" : "❚❚";

    if(playingClipEnd !== null && cur >= playingClipEnd){
      adapter.pause();
      playingClipEnd = null;
      if(playQueue){ advanceQueue(); } else { renderClipList(); }
    }
  }
  requestAnimationFrame(tickTransport);
}
requestAnimationFrame(tickTransport);

function playClip(clip){
  if(!adapter){ toast("Carrega um vídeo primeiro."); return; }
  if(playQueue) stopQueue(true);
  adapter.seekTo(clip.start);
  adapter.play();
  playingClipEnd = clip.end;
  renderClipList();
}

/* =========================================================
   EXPORTAÇÃO DE CLIPS EM MP4 (só para vídeo local — o YouTube
   não permite acesso ao ficheiro de vídeo em si)
   ========================================================= */
function projectFileBase(label){
  const proj = (document.getElementById("project-name-input").value||"").trim();
  const lbl = (label||"corte").trim();
  if(proj) return sanitizeFilename(lbl ? proj+"_"+lbl : proj);
  return sanitizeFilename(lbl);
}


/* =========================================================
   EXPORTAÇÃO DE VÍDEO — usa o pipeline partilhado (VideoSource ->
   ClipExtractor -> OverlayRenderer -> MP4Exporter -> PlaylistExporter ->
   DownloadManager). Este módulo só constrói o contexto (ficheiro local ou
   adaptador do YouTube) e trata da interface — nenhuma lógica de
   exportação vive aqui.
   ========================================================= */
function buildExportCtx(){
  if(getSessionType(session) === "local"){
    return {
      type: "local",
      getFile: ()=>currentLocalFile,
      getDims: ()=>({ vw:(localVideoEl&&localVideoEl.videoWidth)||1280, vh:(localVideoEl&&localVideoEl.videoHeight)||720 }),
      filenameFor: (c,i)=> sanitizeFilename(String(i+1).padStart(2,"0")+"_"+resolveButtonDisplay(c).label+"_"+fmtTime(c.start).replace(":","-"))
    };
  }
  return {
    type: "youtube",
    getAdapter: ()=>adapter,
    videoShellId: "video-shell",
    filenameFor: (c,i)=> sanitizeFilename(String(i+1).padStart(2,"0")+"_"+resolveButtonDisplay(c).label+"_"+fmtTime(c.start).replace(":","-"))
  };
}

document.getElementById("btn-playlist-open").addEventListener("click", openPlaylistFilterModal);

function openPlaylistFilterModal(){
  if(!session || getSessionClips(session).length===0){ toast("N\u00e3o h\u00e1 clips nesta sess\u00e3o."); return; }
  plfSelected = new Set();

  const sidesPresent = [...new Set(getSessionClips(session).map(c=>c.side||"geral"))];
  const catIdsPresent = new Set(getSessionClips(session).map(c=>c.catId));
  const catSideOrder = {ataque:0, defesa:1};
  const catIds = getButtons()
    .filter(b=>catIdsPresent.has(b.id))
    .slice()
    .sort((a,b)=>(catSideOrder[a.side]??2) - (catSideOrder[b.side]??2))
    .map(b=>b.id);
  const descriptorsPresent = [...new Set(getSessionClips(session).map(c=>c.descriptor).filter(Boolean))];
  const playersPresent = [...new Set(getSessionClips(session).map(c=>c.playerId).filter(Boolean))];

  const root = document.getElementById("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" style="width:640px;">
      <div class="modal-head"><h3>Playlists / Filtro de clips</h3><button class="icon-btn" id="m-close">\u2715</button></div>
      <div class="modal-body">
        <div class="field-group">
          <label>Favoritos</label>
          <div class="checklist" id="plf-fav">
            <label class="chk"><input type="checkbox" value="fav"> \u2b50 S\u00f3 favoritos</label>
          </div>
        </div>
        <div class="field-group">
          <label>Lado</label>
          <div class="checklist" id="plf-sides">
            ${sidesPresent.map(s=>`<label class="chk"><input type="checkbox" value="${escapeHtml(s)}"> ${escapeHtml(SIDE_LABELS[s]||s)}</label>`).join("")}
          </div>
        </div>
        <div class="field-group">
          <label>Tag / categoria</label>
          <div class="checklist" id="plf-cats">
            ${catIds.map(id=>{
              const b = getButtons().find(x=>x.id===id);
              const lbl = b ? b.label : id;
              return `<label class="chk"><input type="checkbox" value="${escapeHtml(id)}"> ${escapeHtml(lbl)}</label>`;
            }).join("")}
          </div>
        </div>
        ${descriptorsPresent.length ? `
        <div class="field-group">
          <label>Descritor</label>
          <div class="checklist" id="plf-descs">
            ${descriptorsPresent.map(d=>`<label class="chk"><input type="checkbox" value="${escapeHtml(d)}"> ${escapeHtml(d)}</label>`).join("")}
          </div>
        </div>` : `<div id="plf-descs"></div>`}
        ${playersPresent.length ? `
        <div class="field-group">
          <label>Atleta</label>
          <div class="checklist" id="plf-players">
            ${playersPresent.map(pid=>{
              const pl = getPlayers().find(p=>p.id===pid);
              const lbl = pl ? pl.label : pid;
              return `<label class="chk"><input type="checkbox" value="${escapeHtml(pid)}"> ${escapeHtml(lbl)}</label>`;
            }).join("")}
          </div>
        </div>` : `<div id="plf-players"></div>`}
        <div class="hint">Sem filtros selecionados = mostra todos os clips. Clica numa linha para abrir as op\u00e7\u00f5es desse clip; usa \u25b6 para reproduzir a partir dali; marca a caixa \u00e0 esquerda para selecionar clips a exportar.</div>
        <div id="plf-count" style="margin:12px 0 6px;font-weight:700;font-size:13px;"></div>
        <div id="plf-list"></div>
      </div>
      <div class="modal-foot" style="flex-wrap:wrap;">
        <button class="pill-btn" id="plf-export-selected">\u2b07 Exportar selecionados</button>
        <button class="pill-btn" id="plf-export-all">\u2b07 Exportar todos os filtrados</button>
        <button class="pill-btn primary" id="plf-play-all">\u25b6 Reproduzir tudo (filtrado)</button>
      </div>
    </div>
  `;
  root.appendChild(backdrop);
  backdrop.querySelector("#m-close").addEventListener("click", ()=>{ root.innerHTML=""; });
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) root.innerHTML=""; });

  let currentFiltered = [];

  function recompute(){
    const getChecked = (sel)=> [...backdrop.querySelectorAll(sel+" input:checked")].map(i=>i.value);
    const favOnly = backdrop.querySelector('#plf-fav input').checked;
    const sides = getChecked("#plf-sides");
    const cats = getChecked("#plf-cats");
    const descs = getChecked("#plf-descs");
    const players = getChecked("#plf-players");

    currentFiltered = getSessionClips(session).filter(c=>{
      if(favOnly && !c.favorite) return false;
      if(sides.length && !sides.includes(c.side||"geral")) return false;
      if(cats.length && !cats.includes(c.catId)) return false;
      if(descs.length && !descs.includes(c.descriptor)) return false;
      if(players.length && !players.includes(c.playerId)) return false;
      return true;
    }).sort((a,b)=>a.start-b.start);

    backdrop.querySelector("#plf-count").textContent = `${currentFiltered.length} clip(s) correspondem a este filtro`;
    const listEl = backdrop.querySelector("#plf-list");
    if(currentFiltered.length===0){
      listEl.innerHTML = `<div class="empty-note">Nenhum clip corresponde.</div>`;
      return;
    }
    listEl.innerHTML = currentFiltered.map(c=>plClipRowHtml(c)).join("");
    listEl.querySelectorAll(".pl-row").forEach(row=>{
      row.addEventListener("click", (ev)=>{
        if(ev.target.closest(".pl-row-check") || ev.target.closest(".pl-row-play")) return;
        const clip = getSessionClips(session).find(c=>c.id===row.dataset.plClipId);
        if(clip) openClipMenu(clip);
      });
    });
    listEl.querySelectorAll(".pl-row-check").forEach(cb=>{
      cb.addEventListener("click", (ev)=>{
        ev.stopPropagation();
        const id = ev.target.dataset.plCheck;
        if(ev.target.checked) plfSelected.add(id); else plfSelected.delete(id);
      });
    });
    listEl.querySelectorAll(".pl-row-play").forEach(btn=>{
      btn.addEventListener("click", (ev)=>{
        ev.stopPropagation();
        const idx = currentFiltered.findIndex(c=>c.id===btn.dataset.plPlay);
        startQueue(currentFiltered.slice(idx));
      });
    });
  }

  backdrop.querySelectorAll('.field-group input[type="checkbox"]').forEach(cb=>{
    cb.addEventListener("change", recompute);
  });
  backdrop.querySelector("#plf-play-all").addEventListener("click", ()=>{
    if(currentFiltered.length===0){ toast("Nenhum clip corresponde a este filtro."); return; }
    startQueue(currentFiltered);
  });
  backdrop.querySelector("#plf-export-all").addEventListener("click", ()=>{
    if(currentFiltered.length===0){ toast("Nenhum clip corresponde a este filtro."); return; }
    root.innerHTML = "";
    exportClipBatch(currentFiltered);
  });
  backdrop.querySelector("#plf-export-selected").addEventListener("click", ()=>{
    const selected = getSessionClips(session).filter(c=>plfSelected.has(c.id));
    if(selected.length===0){ toast("Seleciona pelo menos um clip (caixa \u00e0 esquerda)."); return; }
    root.innerHTML = "";
    exportClipBatch(selected);
  });

  recompute();
}

let playingClipEndC = null;

let playQueueC = null, playQueueIndexC = -1;
function stopQueueC(silent){
  playQueueC = null;
  playQueueIndexC = -1;
  document.getElementById("queue-bar-cut").style.display = "none";
  if(!silent) renderClipListC();
}
function startQueueC(clips){
  if(!adapterC){ toastC("Carrega um vídeo primeiro."); return; }
  if(!clips || clips.length===0){ toastC("Não há clips para reproduzir."); return; }
  playQueueC = clips.slice();
  playQueueIndexC = -1;
  advanceQueueC();
}
function advanceQueueC(){
  playQueueIndexC++;
  if(!playQueueC || playQueueIndexC>=playQueueC.length){
    toastC("Fim da playlist.");
    stopQueueC(true);
    return;
  }
  const clip = playQueueC[playQueueIndexC];
  document.getElementById("queue-bar-cut").style.display = "flex";
  document.getElementById("queue-bar-text-cut").textContent =
    `A reproduzir ${playQueueIndexC+1}/${playQueueC.length} — ${fmtTime(clip.start)}${clip.descriptor? " ("+clip.descriptor+")" : ""}`;
  adapterC.seekTo(clip.start);
  adapterC.play();
  playingClipEndC = clip.end;
  highlightActivePlaylistRowC(clip.id);
}
function highlightActivePlaylistRowC(clipId){
  document.querySelectorAll("[data-plc-clip-id]").forEach(el=>{
    el.classList.toggle("playing", el.dataset.plcClipId === clipId);
  });
}
document.getElementById("btn-queue-stop-cut").addEventListener("click", ()=>{
  if(adapterC) adapterC.pause();
  playingClipEndC = null;
  stopQueueC();
});

function tickTransportC(){
  if(isCutActive()) syncVideoHandleHeightC();
  if(adapterC){
    const cur = adapterC.getCurrentTime(), dur = adapterC.getDuration();
    document.getElementById("tc-current-cut").textContent = fmtTime(cur);
    document.getElementById("tc-duration-cut").textContent = fmtTime(dur);
    const pct = dur ? (cur/dur*100) : 0;
    document.getElementById("seek-fill-cut").style.width = pct+"%";
    seekThumbC.style.left = pct+"%";
    document.getElementById("btn-playpause-cut").textContent = adapterC.isPaused() ? "▶" : "❚❚";

    if(playingClipEndC !== null && cur >= playingClipEndC){
      adapterC.pause();
      playingClipEndC = null;
      if(playQueueC){ advanceQueueC(); } else { renderClipListC(); }
    }
  }
  requestAnimationFrame(tickTransportC);
}
requestAnimationFrame(tickTransportC);

function playClipC(clip){
  if(!adapterC){ toastC("Carrega um vídeo primeiro."); return; }
  if(playQueueC) stopQueueC(true);
  adapterC.seekTo(clip.start);
  adapterC.play();
  playingClipEndC = clip.end;
  renderClipListC();
}

/* =========================================================
   EXPORTAÇÃO DE CLIPS EM MP4 (local) / gravação de ecrã (YouTube)
   ========================================================= */
function projectFileBaseC(label){
  const proj = (document.getElementById("project-name-input").value||"").trim();
  const lbl = (label||"corte").trim();
  if(proj) return sanitizeFilename(lbl ? proj+"_"+lbl : proj);
  return sanitizeFilename(lbl);
}

/* =========================================================
   EXPORTAÇÃO DE VÍDEO — usa o pipeline partilhado (VideoSource ->
   ClipExtractor -> OverlayRenderer -> MP4Exporter -> PlaylistExporter ->
   DownloadManager). Este módulo só constrói o contexto (ficheiro local ou
   adaptador do YouTube) e trata da interface.
   ========================================================= */
function buildExportCtxC(){
  if(getSessionCType(sessionC) === "local"){
    return {
      type: "local",
      getFile: ()=>currentLocalFileC,
      getDims: ()=>({ vw:(localVideoElC&&localVideoElC.videoWidth)||1280, vh:(localVideoElC&&localVideoElC.videoHeight)||720 }),
      filenameFor: (c,i)=> sanitizeFilename(String(i+1).padStart(2,"0")+"_"+fmtTime(c.start).replace(":","-"))
    };
  }
  return {
    type: "youtube",
    getAdapter: ()=>adapterC,
    videoShellId: "video-shell-cut",
    filenameFor: (c,i)=> sanitizeFilename(String(i+1).padStart(2,"0")+"_"+fmtTime(c.start).replace(":","-"))
  };
}

/* =========================================================
   PLAYLISTS / FILTRO — por favoritos e por descritores
   ========================================================= */
let plfSelectedC = new Set();
function plClipRowHtmlC(clip){
  return `
    <div class="clip-row pl-row" data-plc-clip-id="${clip.id}">
      <input type="checkbox" class="pl-row-check" data-plc-check="${clip.id}" ${plfSelectedC.has(clip.id)?'checked':''}>
      <span class="clip-row-time">${fmtTime(clip.start)}</span>
      <span class="clip-row-dot" style="background:var(--amber)"></span>
      <span class="clip-row-tag">${clip.favorite? "⭐ " : ""}${fmtTime(clip.start)}–${fmtTime(clip.end)}</span>
      <span class="clip-row-badges">
        ${clip.descriptor? `<span class="clip-row-badge">${escapeHtml(clip.descriptor)}</span>` : ""}
      </span>
      <button class="icon-btn pl-row-play" data-plc-play="${clip.id}" title="Reproduzir a partir daqui">▶</button>
    </div>
  `;
}
document.getElementById("btn-playlist-open-cut").addEventListener("click", openPlaylistFilterModalC);

function openPlaylistFilterModalC(){
  if(!sessionC || getSessionCClips(sessionC).length===0){ toastC("Não há clips nesta sessão."); return; }
  plfSelectedC = new Set();
  const descriptorsPresent = [...new Set(getSessionCClips(sessionC).map(c=>c.descriptor).filter(Boolean))];

  const root = document.getElementById("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" style="width:640px;">
      <div class="modal-head"><h3>Playlists / Filtro de clips</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="modal-body">
        <div class="field-group">
          <label>Favoritos</label>
          <div class="checklist" id="plfc-fav">
            <label class="chk"><input type="checkbox" value="fav"> ⭐ Só favoritos</label>
          </div>
        </div>
        ${descriptorsPresent.length ? `
        <div class="field-group">
          <label>Descritor</label>
          <div class="checklist" id="plfc-descs">
            ${descriptorsPresent.map(d=>`<label class="chk"><input type="checkbox" value="${escapeHtml(d)}"> ${escapeHtml(d)}</label>`).join("")}
          </div>
        </div>` : `<div id="plfc-descs"></div>`}
        <div class="hint">Sem filtros selecionados = mostra todos os clips. Clica numa linha para abrir as opções desse clip; usa ▶ para reproduzir a partir dali; marca a caixa à esquerda para selecionar clips a exportar.</div>
        <div id="plfc-count" style="margin:12px 0 6px;font-weight:700;font-size:13px;"></div>
        <div id="plfc-list"></div>
      </div>
      <div class="modal-foot" style="flex-wrap:wrap;">
        <button class="pill-btn" id="plfc-export-selected">⬇ Exportar selecionados</button>
        <button class="pill-btn" id="plfc-export-all">⬇ Exportar todos os filtrados</button>
        <button class="pill-btn primary" id="plfc-play-all">▶ Reproduzir tudo (filtrado)</button>
      </div>
    </div>
  `;
  root.appendChild(backdrop);
  backdrop.querySelector("#m-close").addEventListener("click", ()=>{ root.innerHTML=""; });
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) root.innerHTML=""; });

  let currentFiltered = [];
  function recompute(){
    const getChecked = (sel)=> [...backdrop.querySelectorAll(sel+" input:checked")].map(i=>i.value);
    const favOnly = backdrop.querySelector('#plfc-fav input').checked;
    const descs = getChecked("#plfc-descs");
    currentFiltered = getSessionCClips(sessionC).filter(c=>{
      if(favOnly && !c.favorite) return false;
      if(descs.length && !descs.includes(c.descriptor)) return false;
      return true;
    }).sort((a,b)=>a.start-b.start);

    backdrop.querySelector("#plfc-count").textContent = `${currentFiltered.length} clip(s) correspondem a este filtro`;
    const listEl = backdrop.querySelector("#plfc-list");
    if(currentFiltered.length===0){ listEl.innerHTML = `<div class="empty-note">Nenhum clip corresponde.</div>`; return; }
    listEl.innerHTML = currentFiltered.map(c=>plClipRowHtmlC(c)).join("");
    listEl.querySelectorAll(".pl-row").forEach(row=>{
      row.addEventListener("click", (ev)=>{
        if(ev.target.closest(".pl-row-check") || ev.target.closest(".pl-row-play")) return;
        const clip = getSessionCClips(sessionC).find(c=>c.id===row.dataset.plcClipId);
        if(clip) openClipMenuC(clip);
      });
    });
    listEl.querySelectorAll(".pl-row-check").forEach(cb=>{
      cb.addEventListener("click", (ev)=>{
        ev.stopPropagation();
        const id = ev.target.dataset.plcCheck;
        if(ev.target.checked) plfSelectedC.add(id); else plfSelectedC.delete(id);
      });
    });
    listEl.querySelectorAll(".pl-row-play").forEach(btn=>{
      btn.addEventListener("click", (ev)=>{
        ev.stopPropagation();
        const idx = currentFiltered.findIndex(c=>c.id===btn.dataset.plcPlay);
        startQueueC(currentFiltered.slice(idx));
      });
    });
  }
  backdrop.querySelectorAll('.field-group input[type="checkbox"]').forEach(cb=>{ cb.addEventListener("change", recompute); });
  backdrop.querySelector("#plfc-play-all").addEventListener("click", ()=>{
    if(currentFiltered.length===0){ toastC("Nenhum clip corresponde a este filtro."); return; }
    startQueueC(currentFiltered);
  });
  backdrop.querySelector("#plfc-export-all").addEventListener("click", ()=>{
    if(currentFiltered.length===0){ toastC("Nenhum clip corresponde a este filtro."); return; }
    root.innerHTML = "";
    exportClipBatchC(currentFiltered);
  });
  backdrop.querySelector("#plfc-export-selected").addEventListener("click", ()=>{
    const selected = getSessionCClips(sessionC).filter(c=>plfSelectedC.has(c.id));
    if(selected.length===0){ toastC("Seleciona pelo menos um clip (caixa à esquerda)."); return; }
    root.innerHTML = "";
    exportClipBatchC(selected);
  });
  recompute();
}

/* =========================================================
   LISTA DE CLIPS / MENUS DE CONTEXTO (video-analysis + ferramenta de corte)

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas).

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 6/N:
   Lista de clips / menus de contexto). Conteudo inalterado -- apenas
   relocalizado.
   ========================================================= */

function createClip(buttonCfg){
  if(!adapter){ toast("Carrega um vídeo primeiro."); return; }
  const t = adapter.getCurrentTime();
  const preRoll = (buttonCfg.preRoll!=null && buttonCfg.preRoll!=="") ? +buttonCfg.preRoll : getPreRoll();
  const postRoll = (buttonCfg.postRoll!=null && buttonCfg.postRoll!=="") ? +buttonCfg.postRoll : getPostRoll();
  const start = Math.max(0, t - preRoll);
  const end = t + postRoll;
  const clip = {
    id: uid(),
    catId: buttonCfg.id,
    catLabel: buttonCfg.label,
    color: buttonCfg.color,
    side: buttonCfg.side || "geral",
    start, end,
    markedAt: t,
    descriptor: null,
    playerId: null,
    playerLabel: null,
    trimStep: 2,
    note: "",
    favorite: false,
    edited: false,
    textOverlays: []
  };
  getSessionClips(session).push(clip);
  lastClipId = clip.id;
  persistSession();
  flashButton(buttonCfg.id);
  renderFilterOptions();
  renderClipList();
  renderLastClipNote();
}

/* ---- Descritores e atletas rápidos aplicados ao último clip (ambos como "chips") ---- */
function renderDescRow(){
  const row = document.getElementById("desc-row");
  row.innerHTML = "";
  if(getDescriptors().length===0){
    row.innerHTML = `<span class="hint-line">Nenhum descritor configurado — adiciona em "Editar botões".</span>`;
    return;
  }
  getDescriptors().forEach(d=>{
    const el = document.createElement("button");
    el.className = "desc-chip "+(d.cls||"");
    el.textContent = d.label;
    el.addEventListener("click", ()=>{
      if(!lastClipId){ toast("Marca uma ação primeiro."); return; }
      const clip = getSessionClips(session).find(c=>c.id===lastClipId);
      if(clip){ clip.descriptor = d.label; persistSession(); renderClipList(); renderLastClipNote(); }
    });
    row.appendChild(el);
  });
}

/* =========================================================
   LISTA DE CLIPS (sidebar)
   ========================================================= */
function renderFilterOptions(){
  const sel = document.getElementById("filter-select");
  const current = sel.value;
  const cats = [...new Map(getButtons().map(b=>[b.id,b.label])).entries()];
  sel.innerHTML = `<option value="">Todas as categorias</option>` +
    cats.map(([id,label])=>`<option value="${id}">${escapeHtml(label)}</option>`).join("");
  sel.value = current;
}

function renderClipList(){
  const listEl = document.getElementById("clip-list");
  document.getElementById("clip-count").textContent = session ? getSessionClips(session).length : 0;
  if(!session || getSessionClips(session).length===0){
    listEl.innerHTML = `<div class="empty-note">Ainda não tens clips.<br>Carrega um vídeo e começa a marcar ações — cada clip aparece aqui automaticamente.</div>`;
    return;
  }
  const clips = getSessionClips(session)
    .filter(c => !filterCategory || c.catId === filterCategory)
    .slice()
    .sort((a,b)=> a.start - b.start);

  if(clips.length===0){
    listEl.innerHTML = `<div class="empty-note">Nenhum clip para este filtro.</div>`;
    return;
  }

  listEl.innerHTML = "";
  clips.forEach(clip=>{
    const disp = resolveButtonDisplay(clip);
    const playerLbl = resolvePlayerLabel(clip);
    const row = document.createElement("div");
    row.className = "clip-row";
    row.dataset.clipId = clip.id;
    row.innerHTML = `
      <span class="clip-row-time">${fmtTime(clip.start)}</span>
      <span class="clip-row-dot" style="background:${disp.color}"></span>
      <span class="clip-row-tag">${escapeHtml(disp.label)}</span>
      <span class="clip-row-icons">
        ${clip.favorite? `<span class="clip-row-icon" title="Favorito">⭐</span>` : ""}
        ${clip.edited? `<span class="clip-row-icon" title="Editado">✂️</span>` : ""}
        ${(clip.textOverlays && clip.textOverlays.length)? `<span class="clip-row-icon clip-row-icon-t" title="Tem texto">T</span>` : ""}
      </span>
      <span class="clip-row-badges">
        ${clip.descriptor? `<span class="clip-row-badge">${escapeHtml(clip.descriptor)}</span>` : ""}
        ${playerLbl? `<span class="clip-row-badge">👤 ${escapeHtml(playerLbl)}</span>` : ""}
      </span>
      <span class="clip-row-arrow">›</span>
    `;
    row.addEventListener("click", ()=>openClipMenu(clip));
    row.addEventListener("contextmenu", (e)=>{
      e.preventDefault();
      openClipRowMenu(clip, e.clientX, e.clientY);
    });
    listEl.appendChild(row);
  });
}
function closeClipRowMenu(){
  const m = document.getElementById("clip-ctx-menu");
  if(m) m.remove();
}

document.addEventListener("keydown", (e)=>{ if(e.key==="Escape") closeClipRowMenu(); });

function openClipRowMenu(clip, x, y){
  closeClipRowMenu();
  const menu = document.createElement("div");
  menu.id = "clip-ctx-menu";
  menu.className = "gs-context-menu";
  const tagOptions = getButtons().map(b=>`
    <button type="button" class="custom-select-option ${b.id===clip.catId?'active':''}" data-tag="${b.id}">
      <span class="custom-select-dot" style="background:${b.color}"></span>${escapeHtml(b.label)}
    </button>`).join("");
  menu.innerHTML = `
    <div class="mini-label" style="margin:0 0 4px;">Mudar tag</div>
    <div class="custom-select-menu" style="position:static;max-height:180px;overflow-y:auto;">${tagOptions}</div>
    <div class="gs-ef-actions" style="margin-top:8px;">
      <button class="pill-btn" id="ccm-edit" style="width:100%;">✎ Editar</button>
    </div>
    <div class="gs-ef-actions"><button class="pill-btn" id="ccm-delete" style="width:100%;">🗑 Apagar</button></div>`;
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  menu.style.left = Math.max(6, Math.min(x, window.innerWidth - rect.width - 10)) + "px";
  menu.style.top = Math.max(6, Math.min(y, window.innerHeight - rect.height - 10)) + "px";
  menu.querySelectorAll("[data-tag]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      clip.catId = btn.dataset.tag;
      persistSession();
      renderClipList();
      closeClipRowMenu();
      toast("Tag atualizada.");
    });
  });
  menu.querySelector("#ccm-edit").addEventListener("click", ()=>{ closeClipRowMenu(); openClipMenu(clip); });
  menu.querySelector("#ccm-delete").addEventListener("click", ()=>{
    if(!confirm("Apagar este clip?")) return;
    setSessionClips(session, getSessionClips(session).filter(c=>c.id!==clip.id));
    persistSession();
    renderClipList();
    closeClipRowMenu();
    toast("Clip apagado.");
  });
}

/* =========================================================
   MENU DE EDIÇÃO DE UM CLIP (abre ao clicar numa linha da lista)
   ========================================================= */
function openClipMenu(clip){
  const root = document.getElementById("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  function headerText(){
    const disp = resolveButtonDisplay(clip);
    return `${fmtTime(clip.start)}–${fmtTime(clip.end)} — ${disp.label}`;
  }

  const currentTagBtn = () => getButtons().find(b=>b.id===clip.catId);
  const currentPlayerBtn = () => getPlayers().find(p=>p.id===clip.playerId);

  function getOrderedClipList(){
    if(!session) return [];
    return getSessionClips(session)
      .filter(c => !filterCategory || c.catId === filterCategory)
      .slice()
      .sort((a,b)=> a.start - b.start);
  }
  const ordered = getOrderedClipList();
  const idxInOrder = ordered.findIndex(c=>c.id===clip.id);
  const prevClip = idxInOrder > 0 ? ordered[idxInOrder-1] : null;
  const nextClip = (idxInOrder>=0 && idxInOrder<ordered.length-1) ? ordered[idxInOrder+1] : null;

  backdrop.innerHTML = `
    <div class="modal" style="width:520px;">
      <div class="modal-head">
        <button class="icon-btn" id="cm-prev" title="Clip anterior" ${prevClip?'':'disabled'}>◀</button>
        <h3 id="cm-title">${escapeHtml(headerText())}</h3>
        <button class="icon-btn" id="cm-fav" title="Marcar como favorito">${clip.favorite? '⭐' : '☆'}</button>
        <button class="icon-btn" id="cm-next" title="Clip seguinte" ${nextClip?'':'disabled'}>▶</button>
        <button class="icon-btn" id="m-close">✕</button>
      </div>
      <div class="modal-body">
        <div class="cm-actions">
          <button class="pill-btn" id="cm-play">▶ Reproduzir</button>
          <button class="pill-btn" id="cm-trim">✂ Editar vídeo</button>
          <button class="pill-btn" id="cm-text">🔤 Texto</button>
          <button class="pill-btn" id="cm-export">⬇ Exportar</button>
          <button class="pill-btn" id="cm-delete">🗑 Apagar</button>
        </div>

        <div class="field-group" style="margin-top:18px;">
          <label>Tag</label>
          <div class="custom-select" id="cm-tag-select">
            <button type="button" class="custom-select-btn" id="cm-tag-btn">
              <span class="custom-select-dot" style="background:${currentTagBtn()?currentTagBtn().color:'var(--amber)'}"></span>
              <span class="custom-select-label" id="cm-tag-btn-label">${escapeHtml(currentTagBtn()?currentTagBtn().label:'—')}</span>
              <span class="custom-select-arrow">▾</span>
            </button>
            <div class="custom-select-menu" id="cm-tag-menu">
              ${getButtons().map(b=>`
                <button type="button" class="custom-select-option ${b.id===clip.catId?'active':''}" data-val="${b.id}">
                  <span class="custom-select-dot" style="background:${b.color}"></span>${escapeHtml(b.label)}
                </button>`).join("")}
            </div>
          </div>
        </div>

        <div class="field-group">
          <label>Descritor ${clip.descriptor? '<span class="hint" style="display:inline;">— clica novamente para remover</span>':''}</label>
          <div class="checklist" id="cm-descriptors">
            ${getDescriptors().map(d=>`<button class="chk-toggle ${clip.descriptor===d.label?'active':''}" data-val="${escapeHtml(d.label)}">${escapeHtml(d.label)}</button>`).join("")}
          </div>
        </div>

        <div class="field-group">
          <label>Atleta</label>
          <div class="custom-select" id="cm-player-select">
            <button type="button" class="custom-select-btn" id="cm-player-btn">
              <span class="custom-select-label" id="cm-player-btn-label">${clip.playerId && currentPlayerBtn() ? escapeHtml(currentPlayerBtn().label) : 'Sem atleta'}</span>
              <span class="custom-select-arrow">▾</span>
            </button>
            <div class="custom-select-menu" id="cm-player-menu">
              <button type="button" class="custom-select-option ${!clip.playerId?'active':''}" data-val="">Sem atleta</button>
              ${getPlayers().map(p=>`
                <button type="button" class="custom-select-option ${p.id===clip.playerId?'active':''}" data-val="${p.id}">${escapeHtml(p.label)}</button>`).join("")}
            </div>
          </div>
        </div>

        <div class="field-group">
          <label>Notas / observações</label>
          <textarea id="cm-note" placeholder="Escreve aqui observações sobre este clip…" rows="3">${escapeHtml(clip.note||"")}</textarea>
        </div>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  backdrop.querySelector("#cm-play").addEventListener("click", ()=>{
    playClip(clip);
    root.innerHTML = "";
  });
  backdrop.querySelector("#cm-trim").addEventListener("click", ()=>{
    root.innerHTML = "";
    openClipTrimEditor(clip);
  });
  backdrop.querySelector("#cm-text").addEventListener("click", ()=>{
    root.innerHTML = "";
    openTextOverlayEditor(clip);
  });
  backdrop.querySelector("#cm-fav").addEventListener("click", (e)=>{
    clip.favorite = !clip.favorite;
    e.currentTarget.textContent = clip.favorite ? "⭐" : "☆";
    persistSession(); renderClipList();
  });
  backdrop.querySelector("#cm-note").addEventListener("input", (e)=>{
    clip.note = e.target.value;
    persistSession();
  });
  backdrop.querySelector("#cm-export").addEventListener("click", ()=>{
    exportSingleClip(clip);
    root.innerHTML = "";
  });
  backdrop.querySelector("#cm-delete").addEventListener("click", ()=>{
    if(!confirm("Apagar este clip? Esta ação não pode ser desfeita.")) return;
    setSessionClips(session, getSessionClips(session).filter(c=>c.id!==clip.id));
    persistSession(); renderFilterOptions(); renderClipList();
    root.innerHTML = "";
  });

  function wireCustomSelect(wrapId, onPick){
    const wrap = backdrop.querySelector("#"+wrapId);
    const btn = wrap.querySelector(".custom-select-btn");
    const menu = wrap.querySelector(".custom-select-menu");
    btn.addEventListener("click", (e)=>{
      e.stopPropagation();
      const isOpen = menu.classList.contains("open");
      backdrop.querySelectorAll(".custom-select-menu.open").forEach(m=>m.classList.remove("open"));
      if(!isOpen) menu.classList.add("open");
    });
    menu.querySelectorAll(".custom-select-option").forEach(opt=>{
      opt.addEventListener("click", (e)=>{
        e.stopPropagation();
        menu.classList.remove("open");
        menu.querySelectorAll(".custom-select-option").forEach(o=>o.classList.remove("active"));
        opt.classList.add("active");
        onPick(opt.dataset.val);
      });
    });
  }

  wireCustomSelect("cm-tag-select", (val)=>{
    const b = getButtons().find(x=>x.id===val);
    if(!b) return;
    clip.catId = b.id; clip.catLabel = b.label; clip.color = b.color; clip.side = b.side||"geral";
    persistSession(); renderFilterOptions(); renderClipList();
    backdrop.querySelector("#cm-title").textContent = headerText();
    backdrop.querySelector("#cm-tag-btn-label").textContent = b.label;
    backdrop.querySelector("#cm-tag-btn .custom-select-dot").style.background = b.color;
  });

  wireCustomSelect("cm-player-select", (val)=>{
    if(val){
      clip.playerId = val;
      clip.playerLabel = getPlayers().find(p=>p.id===val).label;
    } else {
      clip.playerId = null; clip.playerLabel = null;
    }
    persistSession(); renderClipList();
    backdrop.querySelector("#cm-player-btn-label").textContent = clip.playerId ? clip.playerLabel : "Sem atleta";
  });

  document.addEventListener("click", ()=>{
    backdrop.querySelectorAll(".custom-select-menu.open").forEach(m=>m.classList.remove("open"));
  });

  backdrop.querySelectorAll("#cm-descriptors .chk-toggle").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      clip.descriptor = (clip.descriptor === btn.dataset.val) ? null : btn.dataset.val;
      persistSession(); renderClipList();
      backdrop.querySelectorAll("#cm-descriptors .chk-toggle").forEach(b2=>{
        b2.classList.toggle("active", clip.descriptor===b2.dataset.val);
      });
    });
  });

  backdrop.querySelector("#m-close").addEventListener("click", ()=>{ root.innerHTML = ""; });
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) root.innerHTML=""; });
  if(prevClip){
    backdrop.querySelector("#cm-prev").addEventListener("click", ()=>{ root.innerHTML=""; openClipMenu(prevClip); });
  }
  if(nextClip){
    backdrop.querySelector("#cm-next").addEventListener("click", ()=>{ root.innerHTML=""; openClipMenu(nextClip); });
  }
}

function createClipC(){
  if(!adapterC){ toastC("Carrega um vídeo primeiro."); return; }
  const t = adapterC.getCurrentTime();
  const preRoll = getCutPreRoll();
  const postRoll = getCutPostRoll();
  const start = Math.max(0, t - preRoll);
  const end = t + postRoll;
  const clip = {
    id: uid(),
    start, end,
    markedAt: t,
    descriptor: null,
    note: "",
    favorite: false,
    edited: false,
    textOverlays: []
  };
  getSessionCClips(sessionC).push(clip);
  lastClipIdC = clip.id;
  persistSessionC();
  flashCutButton();
  renderFilterOptionsC();
  renderClipListC();
}

/* ---- Descritor rápido, aplicado ao último clip cortado ---- */
function renderDescRowC(){
  const row = document.getElementById("desc-row-cut");
  const descriptors = getSharedDescriptors();
  row.innerHTML = "";
  if(descriptors.length===0){
    row.innerHTML = `<span class="hint-line">Nenhum descritor configurado — adiciona um na 1ª secção, em "Editar botões" > Descritores.</span>`;
    return;
  }
  descriptors.forEach(d=>{
    const el = document.createElement("button");
    el.className = "desc-chip "+(d.cls||"");
    el.textContent = d.label;
    el.addEventListener("click", ()=>{
      if(!lastClipIdC){ toastC("Corta um clip primeiro."); return; }
      const clip = getSessionCClips(sessionC).find(c=>c.id===lastClipIdC);
      if(clip){ clip.descriptor = d.label; persistSessionC(); renderClipListC(); }
    });
    row.appendChild(el);
  });
}

/* =========================================================
   LISTA DE CLIPS
   ========================================================= */
function renderFilterOptionsC(){
  const sel = document.getElementById("filter-select-cut");
  const current = sel.value;
  const descs = sessionC ? [...new Set(getSessionCClips(sessionC).map(c=>c.descriptor).filter(Boolean))] : [];
  sel.innerHTML = `<option value="">Todos os descritores</option>` +
    descs.map(d=>`<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("");
  sel.value = current;
}

function renderClipListC(){
  const listEl = document.getElementById("clip-list-cut");
  document.getElementById("clip-count-cut").textContent = sessionC ? getSessionCClips(sessionC).length : 0;
  if(!sessionC || getSessionCClips(sessionC).length===0){
    listEl.innerHTML = `<div class="empty-note">Ainda não tens clips.<br>Carrega um vídeo e prime ENTER (ou o botão de corte) para criares o primeiro clip.</div>`;
    return;
  }
  const clips = getSessionCClips(sessionC)
    .filter(c => !filterDescC || c.descriptor === filterDescC)
    .slice()
    .sort((a,b)=> a.start - b.start);

  if(clips.length===0){
    listEl.innerHTML = `<div class="empty-note">Nenhum clip para este filtro.</div>`;
    return;
  }

  listEl.innerHTML = "";
  clips.forEach(clip=>{
    const row = document.createElement("div");
    row.className = "clip-row";
    row.dataset.clipId = clip.id;
    row.innerHTML = `
      <span class="clip-row-time">${fmtTime(clip.start)}</span>
      <span class="clip-row-dot" style="background:var(--amber)"></span>
      <span class="clip-row-tag">${clip.name ? escapeHtml(clip.name) : fmtTime(clip.start)+"–"+fmtTime(clip.end)}</span>
      <span class="clip-row-icons">
        ${clip.favorite? `<span class="clip-row-icon" title="Favorito">⭐</span>` : ""}
        ${clip.edited? `<span class="clip-row-icon" title="Editado">✂️</span>` : ""}
        ${(clip.textOverlays && clip.textOverlays.length)? `<span class="clip-row-icon clip-row-icon-t" title="Tem texto">T</span>` : ""}
      </span>
      <span class="clip-row-badges">
        ${clip.descriptor? `<span class="clip-row-badge">${escapeHtml(clip.descriptor)}</span>` : ""}
      </span>
      <span class="clip-row-arrow">›</span>
    `;
    row.addEventListener("click", ()=>openClipMenuC(clip));
    row.addEventListener("contextmenu", (e)=>{
      e.preventDefault();
      openClipRowMenuC(clip, e.clientX, e.clientY);
    });
    listEl.appendChild(row);
  });
}
function closeClipRowMenuC(){
  const m = document.getElementById("clip-ctx-menu-c");
  if(m) m.remove();
}

document.addEventListener("keydown", (e)=>{ if(e.key==="Escape") closeClipRowMenuC(); });

function openClipRowMenuC(clip, x, y){
  closeClipRowMenuC();
  const menu = document.createElement("div");
  menu.id = "clip-ctx-menu-c";
  menu.className = "gs-context-menu";
  menu.innerHTML = `
    <div class="mini-label" style="margin:0 0 4px;">Nome do clip</div>
    <div class="gs-ef-row"><input type="text" class="filter-select" id="ccmc-name" value="${escapeHtml(clip.name||"")}" placeholder="Nome do clip" style="flex:1;"></div>
    <div class="gs-ef-actions">
      <button class="pill-btn" id="ccmc-save">Guardar</button>
      <button class="pill-btn" id="ccmc-cancel">Cancelar</button>
    </div>
    <div class="gs-ef-actions"><button class="pill-btn" id="ccmc-edit" style="width:100%;">✎ Editar</button></div>
    <div class="gs-ef-actions"><button class="pill-btn" id="ccmc-delete" style="width:100%;">🗑 Apagar</button></div>`;
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  menu.style.left = Math.max(6, Math.min(x, window.innerWidth - rect.width - 10)) + "px";
  menu.style.top = Math.max(6, Math.min(y, window.innerHeight - rect.height - 10)) + "px";
  menu.querySelector("#ccmc-save").addEventListener("click", ()=>{
    clip.name = menu.querySelector("#ccmc-name").value.trim();
    persistSessionC();
    renderClipListC();
    closeClipRowMenuC();
    toastC("Nome atualizado.");
  });
  menu.querySelector("#ccmc-cancel").addEventListener("click", closeClipRowMenuC);
  menu.querySelector("#ccmc-edit").addEventListener("click", ()=>{ closeClipRowMenuC(); openClipMenuC(clip); });
  menu.querySelector("#ccmc-delete").addEventListener("click", ()=>{
    if(!confirm("Apagar este clip?")) return;
    setSessionCClips(sessionC, getSessionCClips(sessionC).filter(c=>c.id!==clip.id));
    persistSessionC();
    renderClipListC();
    closeClipRowMenuC();
    toastC("Clip apagado.");
  });
}

/* =========================================================
   MENU DE EDIÇÃO DE UM CLIP
   ========================================================= */
function openClipMenuC(clip){
  const root = document.getElementById("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  function headerText(){ return clip.name ? clip.name : `${fmtTime(clip.start)}–${fmtTime(clip.end)}`; }

  function getOrderedClipList(){
    if(!sessionC) return [];
    return getSessionCClips(sessionC)
      .filter(c => !filterDescC || c.descriptor === filterDescC)
      .slice()
      .sort((a,b)=> a.start - b.start);
  }
  const ordered = getOrderedClipList();
  const idxInOrder = ordered.findIndex(c=>c.id===clip.id);
  const prevClip = idxInOrder > 0 ? ordered[idxInOrder-1] : null;
  const nextClip = (idxInOrder>=0 && idxInOrder<ordered.length-1) ? ordered[idxInOrder+1] : null;

  const descriptors = getSharedDescriptors();

  backdrop.innerHTML = `
    <div class="modal" style="width:520px;">
      <div class="modal-head">
        <button class="icon-btn" id="cm-prev" title="Clip anterior" ${prevClip?'':'disabled'}>◀</button>
        <h3 id="cm-title">${escapeHtml(headerText())}</h3>
        <button class="icon-btn" id="cm-fav" title="Marcar como favorito">${clip.favorite? '⭐' : '☆'}</button>
        <button class="icon-btn" id="cm-next" title="Clip seguinte" ${nextClip?'':'disabled'}>▶</button>
        <button class="icon-btn" id="m-close">✕</button>
      </div>
      <div class="modal-body">
        <div class="cm-actions">
          <button class="pill-btn" id="cm-play">▶ Reproduzir</button>
          <button class="pill-btn" id="cm-trim">✂ Editar corte</button>
          <button class="pill-btn" id="cm-text">🔤 Texto</button>
          <button class="pill-btn" id="cm-export">⬇ Exportar</button>
          <button class="pill-btn" id="cm-delete">🗑 Apagar</button>
        </div>

        <div class="field-group" style="margin-top:18px;">
          <label>Nome do clip</label>
          <input type="text" id="cm-name" class="filter-select" style="margin-top:0;" placeholder="Ex: Triplo #7 no 3º período" value="${escapeHtml(clip.name||"")}">
        </div>

        <div class="field-group">
          <label>Descritor ${clip.descriptor? '<span class="hint" style="display:inline;">— clica novamente para remover</span>':''}</label>
          <div class="checklist" id="cm-descriptors">
            ${descriptors.length ? descriptors.map(d=>`<button class="chk-toggle ${clip.descriptor===d.label?'active':''}" data-val="${escapeHtml(d.label)}">${escapeHtml(d.label)}</button>`).join("")
              : `<span class="hint-line">Nenhum descritor configurado — adiciona um na 1ª secção, em "Editar botões" > Descritores.</span>`}
          </div>
        </div>

        <div class="field-group">
          <label>Notas / observações</label>
          <textarea id="cm-note" placeholder="Escreve aqui observações sobre este clip…" rows="3">${escapeHtml(clip.note||"")}</textarea>
        </div>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  backdrop.querySelector("#cm-play").addEventListener("click", ()=>{
    playClipC(clip);
    root.innerHTML = "";
  });
  backdrop.querySelector("#cm-trim").addEventListener("click", ()=>{
    root.innerHTML = "";
    openClipTrimEditorC(clip);
  });
  backdrop.querySelector("#cm-text").addEventListener("click", ()=>{
    root.innerHTML = "";
    openTextOverlayEditorC(clip);
  });
  backdrop.querySelector("#cm-name").addEventListener("input", (e)=>{
    clip.name = e.target.value;
    persistSessionC();
    backdrop.querySelector("#cm-title").textContent = headerText();
    renderClipListC();
  });
  backdrop.querySelector("#cm-fav").addEventListener("click", (e)=>{
    clip.favorite = !clip.favorite;
    e.currentTarget.textContent = clip.favorite ? "⭐" : "☆";
    persistSessionC(); renderClipListC();
  });
  backdrop.querySelector("#cm-note").addEventListener("input", (e)=>{
    clip.note = e.target.value;
    persistSessionC();
  });
  backdrop.querySelector("#cm-export").addEventListener("click", ()=>{
    exportSingleClipC(clip);
    root.innerHTML = "";
  });
  backdrop.querySelector("#cm-delete").addEventListener("click", ()=>{
    if(!confirm("Apagar este clip? Esta ação não pode ser desfeita.")) return;
    setSessionCClips(sessionC, getSessionCClips(sessionC).filter(c=>c.id!==clip.id));
    persistSessionC(); renderFilterOptionsC(); renderClipListC();
    root.innerHTML = "";
  });
  backdrop.querySelectorAll("#cm-descriptors .chk-toggle").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      clip.descriptor = (clip.descriptor === btn.dataset.val) ? null : btn.dataset.val;
      persistSessionC(); renderClipListC(); renderFilterOptionsC();
      backdrop.querySelectorAll("#cm-descriptors .chk-toggle").forEach(b2=>{
        b2.classList.toggle("active", clip.descriptor===b2.dataset.val);
      });
    });
  });

  backdrop.querySelector("#m-close").addEventListener("click", ()=>{ root.innerHTML = ""; });
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) root.innerHTML=""; });
  if(prevClip){ backdrop.querySelector("#cm-prev").addEventListener("click", ()=>{ root.innerHTML=""; openClipMenuC(prevClip); }); }
  if(nextClip){ backdrop.querySelector("#cm-next").addEventListener("click", ()=>{ root.innerHTML=""; openClipMenuC(nextClip); }); }
}

/* =========================================================
   EDITOR DE CORTE (TRIM) -- funcao-pai completa
   (video-analysis + ferramenta de corte)

   openClipTrimEditor()/openClipTrimEditorC() movidas na integra, com
   todos os closures internos preservados exatamente como estavam
   (setupPreview, destroyPreview, pausePreview, previewPlayRange,
   seekPreviewNow, getPreviewTime, togglePreviewPlayPause, playheadLoop,
   applyDragFrame, onTrimMove, trimKeyHandler, timeForClientX, pctFor,
   recompute, renderBar, headerText, mouseMoveHandler, upHandler, onMeta,
   cleanup) -- nao promovidos a nivel de topo, nao renomeados.

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas).

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 7/N:
   Editor de corte). Conteudo inalterado -- apenas relocalizado.
   ========================================================= */

/* ---- Editor de corte do clip — arrastar pegas, estilo YouTube ---- */
function openClipTrimEditor(clip){
  const root = document.getElementById("modal-root");
  const dur = (adapter && adapter.getDuration()) || (clip.end + 30);
  const pad = 12;
  const winStart = Math.max(0, clip.start - pad);
  const winEnd = Math.min(dur || (clip.end+pad), clip.end + pad);
  const winDur = Math.max(0.5, winEnd - winStart);

  let localStart = clip.start, localEnd = clip.end;
  let previewVideoEl = null;
  let previewYT = null;
  let previewReady = false;
  let previewObjectUrl = null;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" style="width:600px;">
      <div class="modal-head"><h3>Editar corte do clip</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="modal-body">
        <div class="trim-preview-shell" id="trim-preview-shell">
          <video id="trim-preview-video" muted playsinline style="display:none;"></video>
          <div id="trim-preview-yt" style="display:none;"></div>
          <div class="trim-preview-empty" id="trim-preview-empty">A carregar pré-visualização…</div>
        </div>
        <div class="trim-times">
          <span>Início: <b id="trim-start-label">${fmtTime(localStart)}</b></span>
          <span>Fim: <b id="trim-end-label">${fmtTime(localEnd)}</b></span>
          <span>Duração: <b id="trim-dur-label">${(localEnd-localStart).toFixed(1)}s</b></span>
        </div>
        <div class="trim-bar" id="trim-bar">
          <div class="trim-range" id="trim-range"></div>
          <div class="trim-playhead" id="trim-playhead"></div>
          <div class="trim-handle" id="trim-handle-start" title="Arrasta para ajustar o início"></div>
          <div class="trim-handle" id="trim-handle-end" title="Arrasta para ajustar o fim"></div>
        </div>
        <div class="hint">Arrasta as pegas laranja para ajustar o início e o fim — o vídeo pausa automaticamente e a linha branca fica fixa, para poderes alinhar a pega por ela. Arrasta a própria linha branca para navegar no clip. Clica no vídeo para pausar/reproduzir, usa as setas ← → (1s) e a barra de espaço.</div>
        <div class="cm-actions" style="margin-top:14px;">
          <button class="pill-btn" id="trim-preview">▶ Pré-visualizar corte completo</button>
        </div>
      </div>
      <div class="modal-foot">
        <button class="pill-btn" id="trim-cancel">Cancelar</button>
        <button class="pill-btn primary" id="trim-save">Guardar</button>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  const emptyEl = backdrop.querySelector("#trim-preview-empty");

  function setupPreview(){
    if(!session){ emptyEl.textContent = "Sem vídeo carregado."; return; }
    if(getSessionType(session) === "local"){
      if(!currentLocalFile){ emptyEl.textContent = "Vídeo local não disponível — volta a carregá-lo na janela principal."; return; }
      previewVideoEl = backdrop.querySelector("#trim-preview-video");
      previewObjectUrl = URL.createObjectURL(currentLocalFile);
      previewVideoEl.src = previewObjectUrl;
      previewVideoEl.style.display = "block";
      previewVideoEl.addEventListener("loadedmetadata", ()=>{
        emptyEl.style.display = "none";
        previewReady = true;
        previewVideoEl.currentTime = localStart;
      }, {once:true});
    } else if(getSessionType(session) === "youtube"){
      if(!(window.YT && window.YT.Player)){ emptyEl.textContent = "O leitor do YouTube ainda está a carregar — tenta novamente em breve."; return; }
      const div = backdrop.querySelector("#trim-preview-yt");
      div.style.display = "block";
      previewYT = new YT.Player(div, {
        height:"100%", width:"100%",
        videoId: getSessionMeta(session).ident,
        playerVars:{ playsinline:1, start: Math.floor(localStart), mute:1 },
        events:{
          onReady:function(){
            emptyEl.style.display = "none";
            previewReady = true;
            try{ previewYT.mute(); previewYT.seekTo(localStart, true); }catch(e){}
          },
          onError:function(e){ handleYTError(e.data); }
        }
      });
    }
  }
  function seekPreviewNow(t){
    if(!previewReady) return;
    if(previewVideoEl){
      previewVideoEl.currentTime = t;
    } else if(previewYT){
      try{ previewYT.seekTo(t, true); }catch(e){}
    }
  }
  function getPreviewTime(){
    if(previewVideoEl) return previewVideoEl.currentTime;
    if(previewYT && previewYT.getCurrentTime){ try{ return previewYT.getCurrentTime(); }catch(e){ return 0; } }
    return 0;
  }
  function togglePreviewPlayPause(){
    if(previewVideoEl){
      if(previewVideoEl.paused) previewVideoEl.play(); else previewVideoEl.pause();
    } else if(previewYT){
      try{
        const state = previewYT.getPlayerState();
        if(state===1) previewYT.pauseVideo(); else previewYT.playVideo();
      }catch(e){}
    }
  }
  function previewPlayRange(start, end){
    if(!previewReady){ toast("Pré-visualização ainda não está pronta."); return; }
    if(previewVideoEl){
      previewVideoEl.muted = false;
      previewVideoEl.currentTime = start;
      previewVideoEl.play();
      const check = ()=>{
        if(!previewVideoEl) return;
        if(previewVideoEl.currentTime >= end || previewVideoEl.paused){ previewVideoEl.pause(); previewVideoEl.muted = true; return; }
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    } else if(previewYT){
      try{
        previewYT.unMute();
        previewYT.seekTo(start, true);
        previewYT.playVideo();
        const check = ()=>{
          if(!previewYT || !previewYT.getCurrentTime) return;
          if(previewYT.getCurrentTime() >= end){ previewYT.pauseVideo(); previewYT.mute(); return; }
          requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }catch(e){}
    }
  }
  function destroyPreview(){
    if(previewVideoEl){ previewVideoEl.pause(); previewVideoEl.removeAttribute("src"); previewVideoEl.load(); }
    if(previewObjectUrl){ URL.revokeObjectURL(previewObjectUrl); }
    if(previewYT && previewYT.destroy){ try{ previewYT.destroy(); }catch(e){} }
  }
  setupPreview();

  const previewShell = backdrop.querySelector("#trim-preview-shell");
  previewShell.addEventListener("click", (e)=>{
    if(e.target.closest(".trim-preview-empty")) return;
    togglePreviewPlayPause();
  });

  function trimKeyHandler(e){
    const tag = (e.target.tagName||"").toLowerCase();
    if(tag==="input" || tag==="textarea") return;
    if(e.code==="Space" || e.key===" "){
      e.preventDefault(); e.stopPropagation();
      togglePreviewPlayPause();
      return;
    }
    if(e.key==="ArrowLeft"){ e.preventDefault(); e.stopPropagation(); seekPreviewNow(getPreviewTime()-1); return; }
    if(e.key==="ArrowRight"){ e.preventDefault(); e.stopPropagation(); seekPreviewNow(getPreviewTime()+1); return; }
  }
  document.addEventListener("keydown", trimKeyHandler, true);

  const bar = backdrop.querySelector("#trim-bar");
  const rangeEl = backdrop.querySelector("#trim-range");
  const playheadEl = backdrop.querySelector("#trim-playhead");
  const hStart = backdrop.querySelector("#trim-handle-start");
  const hEnd = backdrop.querySelector("#trim-handle-end");
  const startLabel = backdrop.querySelector("#trim-start-label");
  const endLabel = backdrop.querySelector("#trim-end-label");
  const durLabel = backdrop.querySelector("#trim-dur-label");

  function pctFor(t){ return Math.min(100, Math.max(0, (t-winStart)/winDur*100)); }
  function timeForClientX(clientX){
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX-rect.left)/rect.width));
    return winStart + ratio*winDur;
  }
  function renderBar(){
    hStart.style.left = pctFor(localStart)+"%";
    hEnd.style.left = pctFor(localEnd)+"%";
    rangeEl.style.left = pctFor(localStart)+"%";
    rangeEl.style.width = Math.max(0, pctFor(localEnd)-pctFor(localStart))+"%";
    startLabel.textContent = fmtTime(localStart);
    endLabel.textContent = fmtTime(localEnd);
    durLabel.textContent = (localEnd-localStart).toFixed(1)+"s";
  }
  renderBar();

  // Linha de reprodução (mais grossa) — segue a posição real do vídeo durante a
  // reprodução, mas fica congelada no sítio enquanto se ajusta uma aba (para poderes
  // alinhar a aba por ela). Também pode ser agarrada e arrastada diretamente.
  let markerTime = localStart;
  let playheadLoopActive = true;
  function playheadLoop(){
    if(!playheadLoopActive) return;
    if(previewReady && !draggingHandle && !draggingMarker){
      markerTime = getPreviewTime();
    }
    playheadEl.style.left = pctFor(markerTime)+"%";
    requestAnimationFrame(playheadLoop);
  }
  requestAnimationFrame(playheadLoop);

  let draggingHandle = null;
  let dragPendingClientX = null;
  let dragRafScheduled = false;
  let draggingMarker = false;
  let markerPendingClientX = null;
  let markerDragRafScheduled = false;

  function pausePreview(){
    if(previewVideoEl){ if(!previewVideoEl.paused) previewVideoEl.pause(); }
    else if(previewYT){ try{ if(previewYT.getPlayerState()===1) previewYT.pauseVideo(); }catch(e){} }
  }

  function applyDragFrame(){
    dragRafScheduled = false;
    if(!draggingHandle || dragPendingClientX==null) return;
    const t = timeForClientX(dragPendingClientX);
    if(draggingHandle==="start"){ localStart = Math.min(t, localEnd-0.2); }
    else { localEnd = Math.max(t, localStart+0.2); }
    renderBar();
    seekPreviewNow(draggingHandle==="start" ? localStart : localEnd);
  }
  function applyMarkerDragFrame(){
    markerDragRafScheduled = false;
    if(!draggingMarker || markerPendingClientX==null) return;
    markerTime = Math.min(winEnd, Math.max(winStart, timeForClientX(markerPendingClientX)));
    playheadEl.style.left = pctFor(markerTime)+"%";
    seekPreviewNow(markerTime);
  }
  function onTrimMove(clientX){
    if(draggingHandle){
      dragPendingClientX = clientX;
      if(!dragRafScheduled){ dragRafScheduled = true; requestAnimationFrame(applyDragFrame); }
    } else if(draggingMarker){
      markerPendingClientX = clientX;
      if(!markerDragRafScheduled){ markerDragRafScheduled = true; requestAnimationFrame(applyMarkerDragFrame); }
    }
  }
  hStart.addEventListener("mousedown", (e)=>{ draggingHandle="start"; pausePreview(); e.preventDefault(); });
  hEnd.addEventListener("mousedown", (e)=>{ draggingHandle="end"; pausePreview(); e.preventDefault(); });
  hStart.addEventListener("touchstart", ()=>{ draggingHandle="start"; pausePreview(); }, {passive:true});
  hEnd.addEventListener("touchstart", ()=>{ draggingHandle="end"; pausePreview(); }, {passive:true});
  playheadEl.addEventListener("mousedown", (e)=>{ draggingMarker = true; pausePreview(); e.preventDefault(); e.stopPropagation(); });
  playheadEl.addEventListener("touchstart", (e)=>{ draggingMarker = true; pausePreview(); e.stopPropagation(); }, {passive:true});

  function mouseMoveHandler(e){ onTrimMove(e.clientX); }
  function touchMoveHandler(e){ onTrimMove(e.touches[0].clientX); }
  function upHandler(){
    draggingHandle = null; dragPendingClientX = null;
    draggingMarker = false; markerPendingClientX = null;
  }
  window.addEventListener("mousemove", mouseMoveHandler);
  window.addEventListener("mouseup", upHandler);
  window.addEventListener("touchmove", touchMoveHandler, {passive:true});
  window.addEventListener("touchend", upHandler);

  backdrop.querySelector("#trim-preview").addEventListener("click", ()=>{
    previewPlayRange(localStart, localEnd);
  });
  function cleanup(){
    window.removeEventListener("mousemove", mouseMoveHandler);
    window.removeEventListener("mouseup", upHandler);
    window.removeEventListener("touchmove", touchMoveHandler);
    window.removeEventListener("touchend", upHandler);
    document.removeEventListener("keydown", trimKeyHandler, true);
    playheadLoopActive = false;
    destroyPreview();
    root.innerHTML = "";
    openClipMenu(clip);
  }
  backdrop.querySelector("#trim-save").addEventListener("click", ()=>{
    clip.start = localStart;
    clip.end = localEnd;
    clip.edited = true;
    persistSession();
    renderClipList();
    toast("Corte atualizado.");
    cleanup();
  });
  backdrop.querySelector("#trim-cancel").addEventListener("click", cleanup);
  backdrop.querySelector("#m-close").addEventListener("click", cleanup);
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) cleanup(); });
}

/* ---- Editor de corte do clip — arrastar pegas, estilo YouTube ---- */
function openClipTrimEditorC(clip){
  const root = document.getElementById("modal-root");
  const dur = (adapterC && adapterC.getDuration()) || (clip.end + 30);
  const pad = 12;
  const winStart = Math.max(0, clip.start - pad);
  const winEnd = Math.min(dur || (clip.end+pad), clip.end + pad);
  const winDur = Math.max(0.5, winEnd - winStart);

  let localStart = clip.start, localEnd = clip.end;
  let previewVideoEl = null, previewYT = null, previewReady = false, previewObjectUrl = null;

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" style="width:600px;">
      <div class="modal-head"><h3>Editar corte do clip</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="modal-body">
        <div class="trim-preview-shell" id="trim-preview-shell-c">
          <video id="trim-preview-video-c" muted playsinline style="display:none;"></video>
          <div id="trim-preview-yt-c" style="display:none;"></div>
          <div class="trim-preview-empty" id="trim-preview-empty-c">A carregar pré-visualização…</div>
        </div>
        <div class="trim-times">
          <span>Início: <b id="trim-start-label-c">${fmtTime(localStart)}</b></span>
          <span>Fim: <b id="trim-end-label-c">${fmtTime(localEnd)}</b></span>
          <span>Duração: <b id="trim-dur-label-c">${(localEnd-localStart).toFixed(1)}s</b></span>
        </div>
        <div class="trim-bar" id="trim-bar-c">
          <div class="trim-range" id="trim-range-c"></div>
          <div class="trim-playhead" id="trim-playhead-c"></div>
          <div class="trim-handle" id="trim-handle-start-c" title="Arrasta para ajustar o início"></div>
          <div class="trim-handle" id="trim-handle-end-c" title="Arrasta para ajustar o fim"></div>
        </div>
        <div class="hint">Arrasta as pegas laranja para ajustar o início e o fim — o vídeo pausa automaticamente e a linha branca fica fixa, para poderes alinhar a pega por ela. Arrasta a própria linha branca para navegar no clip. Clica no vídeo para pausar/reproduzir, usa as setas ← → (1s) e a barra de espaço.</div>
        <div class="cm-actions" style="margin-top:14px;">
          <button class="pill-btn" id="trim-preview-c">▶ Pré-visualizar corte completo</button>
        </div>
      </div>
      <div class="modal-foot">
        <button class="pill-btn" id="trim-cancel-c">Cancelar</button>
        <button class="pill-btn primary" id="trim-save-c">Guardar</button>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  const emptyEl = backdrop.querySelector("#trim-preview-empty-c");

  function setupPreview(){
    if(!sessionC){ emptyEl.textContent = "Sem vídeo carregado."; return; }
    if(getSessionCType(sessionC) === "local"){
      if(!currentLocalFileC){ emptyEl.textContent = "Vídeo local não disponível — volta a carregá-lo na janela principal."; return; }
      previewVideoEl = backdrop.querySelector("#trim-preview-video-c");
      previewObjectUrl = URL.createObjectURL(currentLocalFileC);
      previewVideoEl.src = previewObjectUrl;
      previewVideoEl.style.display = "block";
      previewVideoEl.addEventListener("loadedmetadata", ()=>{
        emptyEl.style.display = "none";
        previewReady = true;
        previewVideoEl.currentTime = localStart;
      }, {once:true});
    } else if(getSessionCType(sessionC) === "youtube"){
      if(!(window.YT && window.YT.Player)){ emptyEl.textContent = "O leitor do YouTube ainda está a carregar — tenta novamente em breve."; return; }
      const div = backdrop.querySelector("#trim-preview-yt-c");
      div.style.display = "block";
      previewYT = new YT.Player(div, {
        height:"100%", width:"100%",
        videoId: getSessionCMeta(sessionC).ident,
        playerVars:{ playsinline:1, start: Math.floor(localStart), mute:1 },
        events:{
          onReady:function(){
            emptyEl.style.display = "none";
            previewReady = true;
            try{ previewYT.mute(); previewYT.seekTo(localStart, true); }catch(e){}
          },
          onError:function(e){ handleYTErrorC(e.data); }
        }
      });
    }
  }
  function seekPreviewNow(t){
    if(!previewReady) return;
    if(previewVideoEl){ previewVideoEl.currentTime = t; }
    else if(previewYT){ try{ previewYT.seekTo(t, true); }catch(e){} }
  }
  function getPreviewTime(){
    if(previewVideoEl) return previewVideoEl.currentTime;
    if(previewYT && previewYT.getCurrentTime){ try{ return previewYT.getCurrentTime(); }catch(e){ return 0; } }
    return 0;
  }
  function togglePreviewPlayPause(){
    if(previewVideoEl){ if(previewVideoEl.paused) previewVideoEl.play(); else previewVideoEl.pause(); }
    else if(previewYT){
      try{ const state = previewYT.getPlayerState(); if(state===1) previewYT.pauseVideo(); else previewYT.playVideo(); }catch(e){}
    }
  }
  function previewPlayRange(start, end){
    if(!previewReady){ toastC("Pré-visualização ainda não está pronta."); return; }
    if(previewVideoEl){
      previewVideoEl.muted = false;
      previewVideoEl.currentTime = start;
      previewVideoEl.play();
      const check = ()=>{
        if(!previewVideoEl) return;
        if(previewVideoEl.currentTime >= end || previewVideoEl.paused){ previewVideoEl.pause(); previewVideoEl.muted = true; return; }
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    } else if(previewYT){
      try{
        previewYT.unMute();
        previewYT.seekTo(start, true);
        previewYT.playVideo();
        const check = ()=>{
          if(!previewYT || !previewYT.getCurrentTime) return;
          if(previewYT.getCurrentTime() >= end){ previewYT.pauseVideo(); previewYT.mute(); return; }
          requestAnimationFrame(check);
        };
        requestAnimationFrame(check);
      }catch(e){}
    }
  }
  function destroyPreview(){
    if(previewVideoEl){ previewVideoEl.pause(); previewVideoEl.removeAttribute("src"); previewVideoEl.load(); }
    if(previewObjectUrl){ URL.revokeObjectURL(previewObjectUrl); }
    if(previewYT && previewYT.destroy){ try{ previewYT.destroy(); }catch(e){} }
  }
  setupPreview();

  const previewShell = backdrop.querySelector("#trim-preview-shell-c");
  previewShell.addEventListener("click", (e)=>{
    if(e.target.closest(".trim-preview-empty")) return;
    togglePreviewPlayPause();
  });

  function trimKeyHandler(e){
    const tag = (e.target.tagName||"").toLowerCase();
    if(tag==="input" || tag==="textarea") return;
    if(e.code==="Space" || e.key===" "){ e.preventDefault(); e.stopPropagation(); togglePreviewPlayPause(); return; }
    if(e.key==="ArrowLeft"){ e.preventDefault(); e.stopPropagation(); seekPreviewNow(getPreviewTime()-1); return; }
    if(e.key==="ArrowRight"){ e.preventDefault(); e.stopPropagation(); seekPreviewNow(getPreviewTime()+1); return; }
  }
  document.addEventListener("keydown", trimKeyHandler, true);

  const bar = backdrop.querySelector("#trim-bar-c");
  const rangeEl = backdrop.querySelector("#trim-range-c");
  const playheadEl = backdrop.querySelector("#trim-playhead-c");
  const hStart = backdrop.querySelector("#trim-handle-start-c");
  const hEnd = backdrop.querySelector("#trim-handle-end-c");
  const startLabel = backdrop.querySelector("#trim-start-label-c");
  const endLabel = backdrop.querySelector("#trim-end-label-c");
  const durLabel = backdrop.querySelector("#trim-dur-label-c");

  function pctFor(t){ return Math.min(100, Math.max(0, (t-winStart)/winDur*100)); }
  function timeForClientX(clientX){
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX-rect.left)/rect.width));
    return winStart + ratio*winDur;
  }
  function renderBar(){
    hStart.style.left = pctFor(localStart)+"%";
    hEnd.style.left = pctFor(localEnd)+"%";
    rangeEl.style.left = pctFor(localStart)+"%";
    rangeEl.style.width = Math.max(0, pctFor(localEnd)-pctFor(localStart))+"%";
    startLabel.textContent = fmtTime(localStart);
    endLabel.textContent = fmtTime(localEnd);
    durLabel.textContent = (localEnd-localStart).toFixed(1)+"s";
  }
  renderBar();

  let markerTime = localStart;
  let playheadLoopActive = true;
  function playheadLoop(){
    if(!playheadLoopActive) return;
    if(previewReady && !draggingHandle && !draggingMarker){ markerTime = getPreviewTime(); }
    playheadEl.style.left = pctFor(markerTime)+"%";
    requestAnimationFrame(playheadLoop);
  }
  requestAnimationFrame(playheadLoop);

  let draggingHandle = null, dragPendingClientX = null, dragRafScheduled = false;
  let draggingMarker = false, markerPendingClientX = null, markerDragRafScheduled = false;

  function pausePreview(){
    if(previewVideoEl){ if(!previewVideoEl.paused) previewVideoEl.pause(); }
    else if(previewYT){ try{ if(previewYT.getPlayerState()===1) previewYT.pauseVideo(); }catch(e){} }
  }
  function applyDragFrame(){
    dragRafScheduled = false;
    if(!draggingHandle || dragPendingClientX==null) return;
    const t = timeForClientX(dragPendingClientX);
    if(draggingHandle==="start"){ localStart = Math.min(t, localEnd-0.2); }
    else { localEnd = Math.max(t, localStart+0.2); }
    renderBar();
    seekPreviewNow(draggingHandle==="start" ? localStart : localEnd);
  }
  function applyMarkerDragFrame(){
    markerDragRafScheduled = false;
    if(!draggingMarker || markerPendingClientX==null) return;
    markerTime = Math.min(winEnd, Math.max(winStart, timeForClientX(markerPendingClientX)));
    playheadEl.style.left = pctFor(markerTime)+"%";
    seekPreviewNow(markerTime);
  }
  function onTrimMove(clientX){
    if(draggingHandle){
      dragPendingClientX = clientX;
      if(!dragRafScheduled){ dragRafScheduled = true; requestAnimationFrame(applyDragFrame); }
    } else if(draggingMarker){
      markerPendingClientX = clientX;
      if(!markerDragRafScheduled){ markerDragRafScheduled = true; requestAnimationFrame(applyMarkerDragFrame); }
    }
  }
  hStart.addEventListener("mousedown", (e)=>{ draggingHandle="start"; pausePreview(); e.preventDefault(); });
  hEnd.addEventListener("mousedown", (e)=>{ draggingHandle="end"; pausePreview(); e.preventDefault(); });
  hStart.addEventListener("touchstart", ()=>{ draggingHandle="start"; pausePreview(); }, {passive:true});
  hEnd.addEventListener("touchstart", ()=>{ draggingHandle="end"; pausePreview(); }, {passive:true});
  playheadEl.addEventListener("mousedown", (e)=>{ draggingMarker = true; pausePreview(); e.preventDefault(); e.stopPropagation(); });
  playheadEl.addEventListener("touchstart", (e)=>{ draggingMarker = true; pausePreview(); e.stopPropagation(); }, {passive:true});

  function mouseMoveHandler(e){ onTrimMove(e.clientX); }
  function touchMoveHandler(e){ onTrimMove(e.touches[0].clientX); }
  function upHandler(){
    draggingHandle = null; dragPendingClientX = null;
    draggingMarker = false; markerPendingClientX = null;
  }
  window.addEventListener("mousemove", mouseMoveHandler);
  window.addEventListener("mouseup", upHandler);
  window.addEventListener("touchmove", touchMoveHandler, {passive:true});
  window.addEventListener("touchend", upHandler);

  backdrop.querySelector("#trim-preview-c").addEventListener("click", ()=>{ previewPlayRange(localStart, localEnd); });

  function cleanup(){
    window.removeEventListener("mousemove", mouseMoveHandler);
    window.removeEventListener("mouseup", upHandler);
    window.removeEventListener("touchmove", touchMoveHandler);
    window.removeEventListener("touchend", upHandler);
    document.removeEventListener("keydown", trimKeyHandler, true);
    playheadLoopActive = false;
    destroyPreview();
    root.innerHTML = "";
    openClipMenuC(clip);
  }
  backdrop.querySelector("#trim-save-c").addEventListener("click", ()=>{
    clip.start = localStart;
    clip.end = localEnd;
    clip.edited = true;
    persistSessionC();
    renderClipListC();
    toastC("Corte atualizado.");
    cleanup();
  });
  backdrop.querySelector("#trim-cancel-c").addEventListener("click", cleanup);
  backdrop.querySelector("#m-close").addEventListener("click", cleanup);
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) cleanup(); });
}

/* =========================================================
   EDITOR DE TEXTO / OVERLAYS -- funcao-pai completa
   (video-analysis + ferramenta de corte)

   openTextOverlayEditor()/openTextOverlayEditorC() movidas na integra,
   com todos os closures internos preservados exatamente como estavam
   (setupTextPreview, destroyTextPreview, applyOverlayDragFrame,
   clampOverlayXY, renderOverlayLayer, getOrderedClipList,
   mouseMoveHandler, touchMoveHandler, upHandler, moveHandler, onMeta,
   cleanup) -- nao promovidos a nivel de topo, nao renomeados.

   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas).

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 8/N:
   Editor de texto / Overlays). Conteudo inalterado -- apenas
   relocalizado.
   ========================================================= */

function openTextOverlayEditor(clip){
  if(!clip.textOverlays) clip.textOverlays = [];
  const root = document.getElementById("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" style="width:660px;">
      <div class="modal-head"><h3>Texto no clip</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="modal-body">
        <div class="text-preview-wrap" id="text-preview-wrap">
          <video id="text-preview-video" muted playsinline style="display:none;"></video>
          <div id="text-preview-yt" style="display:none;"></div>
          <div class="text-preview-empty" id="text-preview-empty">A carregar pré-visualização…</div>
          <div class="text-overlays-layer" id="text-overlays-layer"></div>
        </div>
        <div class="cm-actions" style="margin-top:12px;">
          <button class="pill-btn" id="text-add">+ Nova caixa de texto</button>
          <button class="pill-btn" id="text-paste" ${textOverlayClipboard? '' : 'disabled'}>📋 Colar caixa copiada</button>
        </div>
        <div id="text-editor-list" style="margin-top:14px;"></div>
      </div>
      <div class="modal-foot">
        <button class="pill-btn" id="text-cancel">Cancelar</button>
        <button class="pill-btn primary" id="text-save">Guardar</button>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  // Cópia de trabalho — só se aplica de facto ao clicar em "Guardar"
  let workingOverlays = clip.textOverlays.map(o=>({...o}));

  const previewEmpty = backdrop.querySelector("#text-preview-empty");
  let previewVideoEl = null, previewYT = null, previewObjectUrl = null;
  function setupTextPreview(){
    if(!session){ previewEmpty.textContent = "Sem vídeo carregado."; return; }
    if(getSessionType(session) === "local"){
      if(!currentLocalFile){ previewEmpty.textContent = "Vídeo local não disponível — volta a carregá-lo na janela principal."; return; }
      previewVideoEl = backdrop.querySelector("#text-preview-video");
      previewObjectUrl = URL.createObjectURL(currentLocalFile);
      previewVideoEl.src = previewObjectUrl;
      previewVideoEl.style.display = "block";
      previewVideoEl.addEventListener("loadedmetadata", ()=>{
        previewEmpty.style.display = "none";
        previewVideoEl.currentTime = clip.start;
      }, {once:true});
    } else if(getSessionType(session) === "youtube"){
      if(!(window.YT && window.YT.Player)){ previewEmpty.textContent = "O leitor do YouTube ainda está a carregar."; return; }
      const div = backdrop.querySelector("#text-preview-yt");
      div.style.display = "block";
      previewYT = new YT.Player(div, {
        height:"100%", width:"100%",
        videoId: getSessionMeta(session).ident,
        playerVars:{ playsinline:1, start: Math.floor(clip.start), mute:1 },
        events:{
          onReady:function(){
            previewEmpty.style.display = "none";
            try{ previewYT.mute(); previewYT.seekTo(clip.start, true); }catch(e){}
          },
          onError:function(e){ handleYTError(e.data); }
        }
      });
    }
  }
  function destroyTextPreview(){
    if(previewVideoEl){ previewVideoEl.pause(); previewVideoEl.removeAttribute("src"); previewVideoEl.load(); }
    if(previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    if(previewYT && previewYT.destroy){ try{ previewYT.destroy(); }catch(e){} }
  }
  setupTextPreview();

  const layer = backdrop.querySelector("#text-overlays-layer");

  function clampOverlayXY(x, y, boxW, boxH, wrapRect){
    const boxWPct = wrapRect.width ? (boxW / wrapRect.width) * 100 : 0;
    const boxHPct = wrapRect.height ? (boxH / wrapRect.height) * 100 : 0;
    x = Math.min(100 - boxWPct, Math.max(0, x));
    y = Math.min(100 - boxHPct, Math.max(0, y));
    return {x: Math.max(0,x), y: Math.max(0,y)};
  }
  function renderOverlayLayer(){
    layer.innerHTML = "";
    workingOverlays.forEach(ov=>{
      const el = document.createElement("div");
      el.className = "text-ov-box";
      el.dataset.id = ov.id;
      el.style.left = ov.x+"%";
      el.style.top = ov.y+"%";
      el.style.fontFamily = ov.font;
      const wrapH = backdrop.querySelector("#text-preview-wrap").getBoundingClientRect().height || 300;
      el.style.fontSize = Math.round(wrapH * ov.sizePct/100)+"px";
      el.style.color = ov.color;
      el.style.textAlign = ov.align || "left";
      el.style.background = ov.bgTransparent ? "transparent" : ov.bgColor;
      el.style.borderColor = ov.borderTransparent ? "transparent" : ov.borderColor;
      el.textContent = ov.text;
      layer.appendChild(el);

      // Garante que a caixa não fica com o texto fora dos limites do vídeo
      // (usa o tamanho real já renderizado da caixa, não uma margem fixa).
      const wrapRectNow = backdrop.querySelector("#text-preview-wrap").getBoundingClientRect();
      const boxRectNow = el.getBoundingClientRect();
      const clamped = clampOverlayXY(ov.x, ov.y, boxRectNow.width, boxRectNow.height, wrapRectNow);
      ov.x = clamped.x; ov.y = clamped.y;
      el.style.left = ov.x+"%";
      el.style.top = ov.y+"%";

      let dragPendingXY = null, dragRaf = false;
      function applyOverlayDragFrame(){
        dragRaf = false;
        if(!dragPendingXY) return;
        const wrapRect = backdrop.querySelector("#text-preview-wrap").getBoundingClientRect();
        const boxRect = el.getBoundingClientRect();
        let x = (dragPendingXY.clientX - wrapRect.left) / wrapRect.width * 100;
        let y = (dragPendingXY.clientY - wrapRect.top) / wrapRect.height * 100;
        const clamped = clampOverlayXY(x, y, boxRect.width, boxRect.height, wrapRect);
        ov.x = clamped.x; ov.y = clamped.y;
        el.style.left = ov.x+"%";
        el.style.top = ov.y+"%";
      }
      function moveHandler(e){
        dragPendingXY = {clientX:e.clientX, clientY:e.clientY};
        if(!dragRaf){ dragRaf = true; requestAnimationFrame(applyOverlayDragFrame); }
      }
      function upHandler(){
        window.removeEventListener("mousemove", moveHandler);
        window.removeEventListener("mouseup", upHandler);
      }
      el.addEventListener("mousedown", (e)=>{
        e.preventDefault();
        window.addEventListener("mousemove", moveHandler);
        window.addEventListener("mouseup", upHandler);
      });
    });
  }

  function renderEditorList(){
    const listEl = backdrop.querySelector("#text-editor-list");
    if(workingOverlays.length===0){
      listEl.innerHTML = `<div class="empty-note">Ainda não tens caixas de texto neste clip.</div>`;
    } else {
      listEl.innerHTML = workingOverlays.map(ov=>`
        <div class="text-ov-card" data-id="${ov.id}">
          <input type="text" class="tov-text" value="${escapeHtml(ov.text)}" placeholder="Texto da caixa">
          <div class="tov-row">
            <select class="tov-font">
              ${TEXT_FONTS.map(f=>`<option value="${escapeHtml(f.value)}" ${ov.font===f.value?'selected':''}>${f.label}</option>`).join("")}
            </select>
            <input type="number" class="tov-size" value="${ov.sizePct}" min="2" max="20" title="Tamanho (% da altura do vídeo)">
            <input type="color" class="tov-color" value="${ov.color}" title="Cor do texto">
          </div>
          <div class="tov-row">
            <button type="button" class="pill-btn tov-align" data-align="left" style="flex:1;${(ov.align||'left')==='left'?'border-color:var(--amber);':''}" title="Alinhar à esquerda">⯇</button>
            <button type="button" class="pill-btn tov-align" data-align="center" style="flex:1;${ov.align==='center'?'border-color:var(--amber);':''}" title="Centrar">▪</button>
            <button type="button" class="pill-btn tov-align" data-align="right" style="flex:1;${ov.align==='right'?'border-color:var(--amber);':''}" title="Alinhar à direita">⯈</button>
          </div>
          <div class="tov-row">
            <label class="tov-check"><input type="checkbox" class="tov-bg-t" ${ov.bgTransparent?'checked':''}> Fundo transp.</label>
            <input type="color" class="tov-bg-color" value="${ov.bgColor}" title="Cor do fundo" ${ov.bgTransparent?'disabled':''}>
            <label class="tov-check"><input type="checkbox" class="tov-border-t" ${ov.borderTransparent?'checked':''}> Contorno transp.</label>
            <input type="color" class="tov-border-color" value="${ov.borderColor}" title="Cor do contorno" ${ov.borderTransparent?'disabled':''}>
          </div>
          <div class="tov-row">
            <button class="pill-btn tov-copy" style="flex:1;">Copiar</button>
            <button class="pill-btn tov-remove" style="flex:1;">Remover</button>
          </div>
        </div>
      `).join("");
    }
    listEl.querySelectorAll(".text-ov-card").forEach(card=>{
      const id = card.dataset.id;
      const ov = workingOverlays.find(o=>o.id===id);
      card.querySelector(".tov-text").addEventListener("input", e=>{ ov.text = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-font").addEventListener("change", e=>{ ov.font = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-size").addEventListener("input", e=>{ ov.sizePct = +e.target.value || 6; renderOverlayLayer(); });
      card.querySelector(".tov-color").addEventListener("input", e=>{ ov.color = e.target.value; renderOverlayLayer(); });
      card.querySelectorAll(".tov-align").forEach(btn=>{
        btn.addEventListener("click", ()=>{
          ov.align = btn.dataset.align;
          renderOverlayLayer();
          renderEditorList();
        });
      });
      card.querySelector(".tov-bg-color").addEventListener("input", e=>{ ov.bgColor = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-border-color").addEventListener("input", e=>{ ov.borderColor = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-bg-t").addEventListener("change", e=>{
        ov.bgTransparent = e.target.checked;
        card.querySelector(".tov-bg-color").disabled = ov.bgTransparent;
        renderOverlayLayer();
      });
      card.querySelector(".tov-border-t").addEventListener("change", e=>{
        ov.borderTransparent = e.target.checked;
        card.querySelector(".tov-border-color").disabled = ov.borderTransparent;
        renderOverlayLayer();
      });
      card.querySelector(".tov-copy").addEventListener("click", ()=>{
        textOverlayClipboard = {...ov, id:undefined};
        backdrop.querySelector("#text-paste").disabled = false;
        toast("Caixa de texto copiada — abre outro clip e clica em \"Colar\".");
      });
      card.querySelector(".tov-remove").addEventListener("click", ()=>{
        workingOverlays = workingOverlays.filter(o=>o.id!==id);
        renderEditorList();
        renderOverlayLayer();
      });
    });
  }

  backdrop.querySelector("#text-add").addEventListener("click", ()=>{
    workingOverlays.push(makeTextOverlay());
    renderEditorList();
    renderOverlayLayer();
  });
  backdrop.querySelector("#text-paste").addEventListener("click", ()=>{
    if(!textOverlayClipboard) return;
    workingOverlays.push({...textOverlayClipboard, id:uid()});
    renderEditorList();
    renderOverlayLayer();
  });

  renderEditorList();
  renderOverlayLayer();

  function cleanup(){
    destroyTextPreview();
    root.innerHTML = "";
    openClipMenu(clip);
  }
  backdrop.querySelector("#text-save").addEventListener("click", ()=>{
    clip.textOverlays = workingOverlays;
    persistSession();
    renderClipList();
    toast("Texto do clip guardado.");
    cleanup();
  });
  backdrop.querySelector("#text-cancel").addEventListener("click", cleanup);
  backdrop.querySelector("#m-close").addEventListener("click", cleanup);
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) cleanup(); });
}

function openTextOverlayEditorC(clip){
  if(!clip.textOverlays) clip.textOverlays = [];
  const root = document.getElementById("modal-root");
  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal" style="width:660px;">
      <div class="modal-head"><h3>Texto no clip</h3><button class="icon-btn" id="m-close">✕</button></div>
      <div class="modal-body">
        <div class="text-preview-wrap" id="text-preview-wrap-c">
          <video id="text-preview-video-c" muted playsinline style="display:none;"></video>
          <div id="text-preview-yt-c" style="display:none;"></div>
          <div class="text-preview-empty" id="text-preview-empty-c">A carregar pré-visualização…</div>
          <div class="text-overlays-layer" id="text-overlays-layer-c"></div>
        </div>
        <div class="cm-actions" style="margin-top:12px;">
          <button class="pill-btn" id="text-add-c">+ Nova caixa de texto</button>
          <button class="pill-btn" id="text-paste-c" ${textOverlayClipboardC? '' : 'disabled'}>📋 Colar caixa copiada</button>
        </div>
        <div id="text-editor-list-c" style="margin-top:14px;"></div>
      </div>
      <div class="modal-foot">
        <button class="pill-btn" id="text-cancel-c">Cancelar</button>
        <button class="pill-btn primary" id="text-save-c">Guardar</button>
      </div>
    </div>
  `;
  root.appendChild(backdrop);

  let workingOverlays = clip.textOverlays.map(o=>({...o}));

  const previewEmpty = backdrop.querySelector("#text-preview-empty-c");
  let previewVideoEl = null, previewYT = null, previewObjectUrl = null;
  function setupTextPreview(){
    if(!sessionC){ previewEmpty.textContent = "Sem vídeo carregado."; return; }
    if(getSessionCType(sessionC) === "local"){
      if(!currentLocalFileC){ previewEmpty.textContent = "Vídeo local não disponível — volta a carregá-lo na janela principal."; return; }
      previewVideoEl = backdrop.querySelector("#text-preview-video-c");
      previewObjectUrl = URL.createObjectURL(currentLocalFileC);
      previewVideoEl.src = previewObjectUrl;
      previewVideoEl.style.display = "block";
      previewVideoEl.addEventListener("loadedmetadata", ()=>{
        previewEmpty.style.display = "none";
        previewVideoEl.currentTime = clip.start;
      }, {once:true});
    } else if(getSessionCType(sessionC) === "youtube"){
      if(!(window.YT && window.YT.Player)){ previewEmpty.textContent = "O leitor do YouTube ainda está a carregar."; return; }
      const div = backdrop.querySelector("#text-preview-yt-c");
      div.style.display = "block";
      previewYT = new YT.Player(div, {
        height:"100%", width:"100%",
        videoId: getSessionCMeta(sessionC).ident,
        playerVars:{ playsinline:1, start: Math.floor(clip.start), mute:1 },
        events:{
          onReady:function(){
            previewEmpty.style.display = "none";
            try{ previewYT.mute(); previewYT.seekTo(clip.start, true); }catch(e){}
          },
          onError:function(e){ handleYTErrorC(e.data); }
        }
      });
    }
  }
  function destroyTextPreview(){
    if(previewVideoEl){ previewVideoEl.pause(); previewVideoEl.removeAttribute("src"); previewVideoEl.load(); }
    if(previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    if(previewYT && previewYT.destroy){ try{ previewYT.destroy(); }catch(e){} }
  }
  setupTextPreview();

  const layer = backdrop.querySelector("#text-overlays-layer-c");

  function clampOverlayXY(x, y, boxW, boxH, wrapRect){
    const boxWPct = wrapRect.width ? (boxW / wrapRect.width) * 100 : 0;
    const boxHPct = wrapRect.height ? (boxH / wrapRect.height) * 100 : 0;
    x = Math.min(100 - boxWPct, Math.max(0, x));
    y = Math.min(100 - boxHPct, Math.max(0, y));
    return {x: Math.max(0,x), y: Math.max(0,y)};
  }
  function renderOverlayLayer(){
    layer.innerHTML = "";
    workingOverlays.forEach(ov=>{
      const el = document.createElement("div");
      el.className = "text-ov-box";
      el.dataset.id = ov.id;
      el.style.left = ov.x+"%";
      el.style.top = ov.y+"%";
      el.style.fontFamily = ov.font;
      const wrapH = backdrop.querySelector("#text-preview-wrap-c").getBoundingClientRect().height || 300;
      el.style.fontSize = Math.round(wrapH * ov.sizePct/100)+"px";
      el.style.color = ov.color;
      el.style.textAlign = ov.align || "left";
      el.style.background = ov.bgTransparent ? "transparent" : ov.bgColor;
      el.style.borderColor = ov.borderTransparent ? "transparent" : ov.borderColor;
      el.textContent = ov.text;
      layer.appendChild(el);

      // Garante que a caixa não fica com o texto fora dos limites do vídeo.
      const wrapRectNow = backdrop.querySelector("#text-preview-wrap-c").getBoundingClientRect();
      const boxRectNow = el.getBoundingClientRect();
      const clampedNow = clampOverlayXY(ov.x, ov.y, boxRectNow.width, boxRectNow.height, wrapRectNow);
      ov.x = clampedNow.x; ov.y = clampedNow.y;
      el.style.left = ov.x+"%";
      el.style.top = ov.y+"%";

      let dragPendingXY = null, dragRaf = false;
      function applyOverlayDragFrame(){
        dragRaf = false;
        if(!dragPendingXY) return;
        const wrapRect = backdrop.querySelector("#text-preview-wrap-c").getBoundingClientRect();
        const boxRect = el.getBoundingClientRect();
        let x = (dragPendingXY.clientX - wrapRect.left) / wrapRect.width * 100;
        let y = (dragPendingXY.clientY - wrapRect.top) / wrapRect.height * 100;
        const clamped = clampOverlayXY(x, y, boxRect.width, boxRect.height, wrapRect);
        ov.x = clamped.x; ov.y = clamped.y;
        el.style.left = ov.x+"%";
        el.style.top = ov.y+"%";
      }
      function moveHandler(e){
        dragPendingXY = {clientX:e.clientX, clientY:e.clientY};
        if(!dragRaf){ dragRaf = true; requestAnimationFrame(applyOverlayDragFrame); }
      }
      function upHandler(){
        window.removeEventListener("mousemove", moveHandler);
        window.removeEventListener("mouseup", upHandler);
      }
      el.addEventListener("mousedown", (e)=>{
        e.preventDefault();
        window.addEventListener("mousemove", moveHandler);
        window.addEventListener("mouseup", upHandler);
      });
    });
  }

  function renderEditorList(){
    const listEl = backdrop.querySelector("#text-editor-list-c");
    if(workingOverlays.length===0){
      listEl.innerHTML = `<div class="empty-note">Ainda não tens caixas de texto neste clip.</div>`;
    } else {
      listEl.innerHTML = workingOverlays.map(ov=>`
        <div class="text-ov-card" data-id="${ov.id}">
          <input type="text" class="tov-text" value="${escapeHtml(ov.text)}" placeholder="Texto da caixa">
          <div class="tov-row">
            <select class="tov-font">
              ${TEXT_FONTS_C.map(f=>`<option value="${escapeHtml(f.value)}" ${ov.font===f.value?'selected':''}>${f.label}</option>`).join("")}
            </select>
            <input type="number" class="tov-size" value="${ov.sizePct}" min="2" max="20" title="Tamanho (% da altura do vídeo)">
            <input type="color" class="tov-color" value="${ov.color}" title="Cor do texto">
          </div>
          <div class="tov-row">
            <button type="button" class="pill-btn tov-align" data-align="left" style="flex:1;${(ov.align||'left')==='left'?'border-color:var(--amber);':''}" title="Alinhar à esquerda">⯇</button>
            <button type="button" class="pill-btn tov-align" data-align="center" style="flex:1;${ov.align==='center'?'border-color:var(--amber);':''}" title="Centrar">▪</button>
            <button type="button" class="pill-btn tov-align" data-align="right" style="flex:1;${ov.align==='right'?'border-color:var(--amber);':''}" title="Alinhar à direita">⯈</button>
          </div>
          <div class="tov-row">
            <label class="tov-check"><input type="checkbox" class="tov-bg-t" ${ov.bgTransparent?'checked':''}> Fundo transp.</label>
            <input type="color" class="tov-bg-color" value="${ov.bgColor}" title="Cor do fundo" ${ov.bgTransparent?'disabled':''}>
            <label class="tov-check"><input type="checkbox" class="tov-border-t" ${ov.borderTransparent?'checked':''}> Contorno transp.</label>
            <input type="color" class="tov-border-color" value="${ov.borderColor}" title="Cor do contorno" ${ov.borderTransparent?'disabled':''}>
          </div>
          <div class="tov-row">
            <button class="pill-btn tov-copy" style="flex:1;">Copiar</button>
            <button class="pill-btn tov-remove" style="flex:1;">Remover</button>
          </div>
        </div>
      `).join("");
    }
    listEl.querySelectorAll(".text-ov-card").forEach(card=>{
      const id = card.dataset.id;
      const ov = workingOverlays.find(o=>o.id===id);
      card.querySelector(".tov-text").addEventListener("input", e=>{ ov.text = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-font").addEventListener("change", e=>{ ov.font = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-size").addEventListener("input", e=>{ ov.sizePct = +e.target.value || 6; renderOverlayLayer(); });
      card.querySelector(".tov-color").addEventListener("input", e=>{ ov.color = e.target.value; renderOverlayLayer(); });
      card.querySelectorAll(".tov-align").forEach(btn=>{
        btn.addEventListener("click", ()=>{
          ov.align = btn.dataset.align;
          renderOverlayLayer();
          renderEditorList();
        });
      });
      card.querySelector(".tov-bg-color").addEventListener("input", e=>{ ov.bgColor = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-border-color").addEventListener("input", e=>{ ov.borderColor = e.target.value; renderOverlayLayer(); });
      card.querySelector(".tov-bg-t").addEventListener("change", e=>{
        ov.bgTransparent = e.target.checked;
        card.querySelector(".tov-bg-color").disabled = ov.bgTransparent;
        renderOverlayLayer();
      });
      card.querySelector(".tov-border-t").addEventListener("change", e=>{
        ov.borderTransparent = e.target.checked;
        card.querySelector(".tov-border-color").disabled = ov.borderTransparent;
        renderOverlayLayer();
      });
      card.querySelector(".tov-copy").addEventListener("click", ()=>{
        textOverlayClipboardC = {...ov, id:undefined};
        backdrop.querySelector("#text-paste-c").disabled = false;
        toastC("Caixa de texto copiada — abre outro clip e clica em \"Colar\".");
      });
      card.querySelector(".tov-remove").addEventListener("click", ()=>{
        workingOverlays = workingOverlays.filter(o=>o.id!==id);
        renderEditorList();
        renderOverlayLayer();
      });
    });
  }

  backdrop.querySelector("#text-add-c").addEventListener("click", ()=>{
    workingOverlays.push(makeTextOverlayC());
    renderEditorList();
    renderOverlayLayer();
  });
  backdrop.querySelector("#text-paste-c").addEventListener("click", ()=>{
    if(!textOverlayClipboardC) return;
    workingOverlays.push({...textOverlayClipboardC, id:uid()});
    renderEditorList();
    renderOverlayLayer();
  });

  renderEditorList();
  renderOverlayLayer();

  function cleanup(){ destroyTextPreview(); root.innerHTML = ""; openClipMenuC(clip); }
  backdrop.querySelector("#text-save-c").addEventListener("click", ()=>{
    clip.textOverlays = workingOverlays;
    persistSessionC();
    renderClipListC();
    toastC("Texto do clip guardado.");
    cleanup();
  });
  backdrop.querySelector("#text-cancel-c").addEventListener("click", cleanup);
  backdrop.querySelector("#m-close").addEventListener("click", cleanup);
  backdrop.addEventListener("click", (e)=>{ if(e.target===backdrop) cleanup(); });
}

/* =========================================================
   SESSOES (video-analysis + ferramenta de corte)

   Divergencia existente preservada tal qual:
   - sessionKeyFor usa type+"::"+ident
   - sessionKeyForC usa "cut::"+type+"::"+ident
   Duas implementacoes paralelas, fisicamente co-localizadas (nao
   unificadas). loadAllSessions/saveAllSessions e loadAllCutSessions/
   saveAllCutSessions permanecem no ficheiro principal (fora do
   escopo desta sub-etapa).

   Extraido fisicamente da V004 (Fase V005 -- transport.js, bloco 9/N
   e ultimo: Sessoes). Conteudo inalterado -- apenas relocalizado.
   ========================================================= */

let allSessions = null;
let session = null;

function sessionKeyFor(type, ident){ return type+"::"+ident; }

function getOrCreateSession(type, ident, label){
  const key = sessionKeyFor(type, ident);
  if(!allSessions[key]){
    allSessions[key] = { id:key, label, type, meta:{ident}, clips:[] };
  }
  session = allSessions[key];
  saveAllSessions(allSessions);
  renderFilterOptions();
  renderClipList();
}
function persistSession(){
  allSessions[getSessionId(session)] = session;
  saveAllSessions(allSessions);
}

let allCutSessions = null;
let sessionC = null;

function sessionKeyForC(type, ident){ return "cut::"+type+"::"+ident; }
function getOrCreateSessionC(type, ident, label){
  const key = sessionKeyForC(type, ident);
  if(!allCutSessions[key]){
    allCutSessions[key] = { id:key, label, type, meta:{ident}, clips:[] };
  }
  sessionC = allCutSessions[key];
  saveAllCutSessions(allCutSessions);
  renderFilterOptionsC();
  renderClipListC();
}
function persistSessionC(){
  allCutSessions[getSessionCId(sessionC)] = sessionC;
  saveAllCutSessions(allCutSessions);
}

/* =========================================================
   BOOTSTRAP EXPLICITO -- inicializacao de topo que depende de
   identificadores so definidos no script inline (V004.html)

   As 4 execucoes de topo abaixo foram retiradas do fluxo automatico
   de carregamento deste ficheiro porque dependem de getCutVideoWidth,
   getCutPlaybackSpeed, loadAllSessions e loadAllCutSessions -- todas
   definidas apenas no script inline, que carrega depois deste ficheiro.

   Esta funcao NAO e chamada a partir daqui. E invocada explicitamente
   a partir de V004.html, no ponto da sequencia de inicializacao em que
   essas dependencias ja existem.

   Decisao arquitetural: V005, Opcao B (bootstrap explicito).
   Nenhuma outra logica foi alterada.
   ========================================================= */
function initTransportBootstrap(){
  videoColC.style.width = (getCutVideoWidth()||480)+"px";
  currentSpeedC = getCutPlaybackSpeed() || 1;
  allSessions = loadAllSessions();
  allCutSessions = loadAllCutSessions();
}
