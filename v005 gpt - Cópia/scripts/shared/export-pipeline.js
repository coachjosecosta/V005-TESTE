/* =========================================================
   SUBSISTEMA DE EXPORTAÇÃO DE VÍDEO (partilhado por todos os módulos)

   Pipeline único:
     VideoSource -> ClipExtractor -> OverlayRenderer -> MP4Exporter
     -> PlaylistExporter -> DownloadManager

   Cada módulo (Análise de Vídeo, Ferramenta de Corte) só constrói um
   pequeno objeto de contexto (ficheiro local ou adaptador de vídeo do
   YouTube, dimensões, nomes de ficheiro) e chama este pipeline — nenhuma
   lógica de exportação vive dentro dos módulos.

   Depende de scripts/shared/utils.js (nacLoadExternalScript).
   Extraido fisicamente da V004 (Implementacao 1 da Fase V005).
   Conteudo inalterado - apenas relocalizado.
   ========================================================= */

// ---- DownloadManager: único ponto de descarregamento de ficheiros ----
function nacSetExportButtonsDisabled(disabled){
  ["btn-open-export","btn-open-export-cut"].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.disabled = disabled;
  });
}
const DownloadManager = {
  saveBlob(data, filename, mime){
    const blob = (data instanceof Blob) ? data : new Blob([data.buffer||data], {type: mime||"application/octet-stream"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
  }
};

// nacLoadExternalScript movido para scripts/shared/utils.js
let nacJSZipLoadPromise = null;
function ensureJSZipShared(){
  if(window.JSZip) return Promise.resolve(window.JSZip);
  if(!nacJSZipLoadPromise){
    nacJSZipLoadPromise = nacLoadExternalScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js").then(()=>window.JSZip);
  }
  return nacJSZipLoadPromise;
}

// ---- FFmpegEngine: uma única instância, nunca recriada, com fila ----
const FFmpegEngine = (function(){
  let ffmpeg = null;
  let loadPromise = null;
  let chain = Promise.resolve();
  let scheduleTaskCounter = 0; // apenas para logging em schedule()

  async function ensureLoaded(onProgress){
    if(ffmpeg) return ffmpeg;
    if(!loadPromise){
      loadPromise = (async ()=>{
        if(onProgress) onProgress("A carregar motor de vídeo (primeira vez pode demorar)…");
        if(!window.FFmpegWASM){
          await nacLoadExternalScript("https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/umd/ffmpeg.js");
        }
        if(!window.FFmpegUtil){
          await nacLoadExternalScript("https://unpkg.com/@ffmpeg/util@0.12.1/dist/umd/index.js");
        }
        const { FFmpeg } = window.FFmpegWASM;
        const { toBlobURL } = window.FFmpegUtil;
        // Core single-thread (equivalente ao antigo @ffmpeg/core-st): evita o requisito de
        // SharedArrayBuffer/cross-origin-isolation que o core multi-thread (-mt) exigiria.
        const coreBaseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
const ffmpegBaseURL = "https://unpkg.com/@ffmpeg/ffmpeg@0.12.10/dist/umd";

const [coreURL, wasmURL, classWorkerURL] = await Promise.all([
  toBlobURL(`${coreBaseURL}/ffmpeg-core.js`, "text/javascript"),
  toBlobURL(`${coreBaseURL}/ffmpeg-core.wasm`, "application/wasm"),
  toBlobURL(`${ffmpegBaseURL}/814.ffmpeg.js`, "text/javascript"),
]);

const ff = new FFmpeg();
await ff.load({ coreURL, wasmURL, classWorkerURL });
        ffmpeg = ff;
        return ff;
      })();
    }
    return loadPromise;
  }

  // Coloca uma tarefa em fila — garante que só uma operação do ffmpeg
  // decorre de cada vez, sempre na MESMA instância (nunca recriada).
  function schedule(task){
    const taskId = ++scheduleTaskCounter;
    let startTime = null;
    console.log(`[FFmpegEngine.schedule] Tarefa #${taskId}: entrou na fila`);
    const result = chain.then(()=>{
      console.log(`[FFmpegEngine.schedule] Tarefa #${taskId}: saiu da fila`);
      return ensureLoaded();
    }).then((ff)=>{
      startTime = Date.now();
      console.log(`[FFmpegEngine.schedule] Tarefa #${taskId}: início da tarefa`);
      return task(ff);
    }).then((res)=>{
      const duration = Date.now() - startTime;
      console.log(`[FFmpegEngine.schedule] Tarefa #${taskId}: fim da tarefa (duração: ${duration}ms)`);
      return res;
    }, (err)=>{
      const duration = startTime!==null ? (Date.now() - startTime) : null;
      console.error(`[FFmpegEngine.schedule] Tarefa #${taskId}: exceção${duration!==null ? ` (duração: ${duration}ms)` : ""}`, err);
      throw err;
    });
    chain = result.then(()=>{}, ()=>{}); // a fila continua mesmo que esta tarefa falhe
    return result;
  }

  function cleanupFS(ff, names){
    names.forEach(n=>{ try{ ff.deleteFile(n); }catch(e){} });
  }

  return { ensureLoaded, schedule, cleanupFS };
})();

// ---- ClipExtractor: corta o clip (recodifica sempre — fiável para qualquer ponto de corte) ----
async function nacFileExists(ff, name){
  try{ await ff.readFile(name); return true; }catch(e){ return false; }
}
async function nacReadOutputOrThrow(ff, name, label){
  if(!(await nacFileExists(ff, name))){
    throw new Error(`O ffmpeg terminou sem gerar o ficheiro esperado (${label}). O comando falhou sem lançar exceção.`);
  }
  const data = await ff.readFile(name);
  if(!data || data.length===0){
    throw new Error(`O ficheiro gerado por "${label}" está vazio.`);
  }
  return data;
}

const ClipExtractor = {
  async trim(ff, inputName, start, end, outName){
    const dur = Math.max(0.1, end-start);
    console.log(`[ClipExtractor.trim] antes de ff.exec | entrada=${inputName} saida=${outName} timestamp=${Date.now()}`);
    await ff.exec(["-y", "-ss", String(start), "-i", inputName, "-t", String(dur), "-c:v", "libx264", "-preset", "veryfast", "-c:a", "aac", outName]);
    console.log(`[ClipExtractor.trim] depois de ff.exec | entrada=${inputName} saida=${outName} timestamp=${Date.now()}`);
    console.log(`[ClipExtractor.trim] antes de nacReadOutputOrThrow | entrada=${inputName} saida=${outName} timestamp=${Date.now()}`);
    return nacReadOutputOrThrow(ff, outName, "corte do clip");
  }
};

// ---- OverlayRenderer: desenha as caixas de texto sobre o clip já cortado ----
const OverlayRenderer = {
  drawOnCanvas(ctx, ov, vw, vh){
    const fontPx = Math.max(6, Math.round((ov.sizePct/100) * vh));
    ctx.font = `bold ${fontPx}px ${ov.font}`;
    ctx.textBaseline = "top";
    const paddingPx = Math.round(fontPx*0.3);
    const lines = (ov.text||"").split("\n");
    let maxWidth = 0;
    lines.forEach(l=>{ maxWidth = Math.max(maxWidth, ctx.measureText(l).width); });
    const lineHeight = fontPx*1.15;
    const boxW = maxWidth + paddingPx*2;
    const boxH = lines.length*lineHeight + paddingPx*2;
    const x = (ov.x/100)*vw;
    const y = (ov.y/100)*vh;
    if(!ov.bgTransparent){ ctx.fillStyle = ov.bgColor; ctx.fillRect(x, y, boxW, boxH); }
    if(!ov.borderTransparent){ ctx.strokeStyle = ov.borderColor; ctx.lineWidth = Math.max(1, Math.round(fontPx*0.05)); ctx.strokeRect(x, y, boxW, boxH); }
    ctx.fillStyle = ov.color;
    lines.forEach((l,i)=>{
      const lw = ctx.measureText(l).width;
      let lx = x + paddingPx;
      if(ov.align==="center") lx = x + (boxW-lw)/2;
      else if(ov.align==="right") lx = x + boxW - paddingPx - lw;
      ctx.fillText(l, lx, y+paddingPx+i*lineHeight);
    });
  },
  async renderPng(overlays, vw, vh){
    const canvas = document.createElement("canvas");
    canvas.width = vw; canvas.height = vh;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0,0,vw,vh);
    overlays.forEach(ov=>this.drawOnCanvas(ctx, ov, vw, vh));
    const blob = await new Promise(res=>canvas.toBlob(res, "image/png"));
    return new Uint8Array(await blob.arrayBuffer());
  },
  async bake(ff, inputName, outputName, overlays, vw, vh){
    const pngName = "overlay_"+Math.random().toString(36).slice(2)+".png";
    const pngBytes = await this.renderPng(overlays, vw, vh);
    if(!pngBytes || pngBytes.length===0){
      throw new Error("Falha a gerar a imagem da sobreposição de texto (dimensões do vídeo inválidas?).");
    }
    await ff.writeFile(pngName, pngBytes);
    try{
      // O filtro tem de ficar com entradas/saída rotuladas explicitamente: sem isto,
      // acrescentar "-map" ao comando faz o ffmpeg deixar de escolher automaticamente
      // o vídeo já com a sobreposição, podendo mapear o vídeo original sem ela.
      console.log(`[OverlayRenderer.bake] antes de ff.exec | entrada=${inputName} saida=${outputName} timestamp=${Date.now()}`);
      await ff.exec(["-y", "-i", inputName, "-i", pngName, "-filter_complex", "[0:v][1:v]overlay=0:0[outv]", "-map", "[outv]", "-map", "0:a?", "-c:a", "copy", outputName]);
      console.log(`[OverlayRenderer.bake] depois de ff.exec | entrada=${inputName} saida=${outputName} timestamp=${Date.now()}`);
      console.log(`[OverlayRenderer.bake] antes de nacReadOutputOrThrow | entrada=${inputName} saida=${outputName} timestamp=${Date.now()}`);
      return nacReadOutputOrThrow(ff, outputName, "sobreposição de texto");
    } finally {
      try{ await ff.deleteFile(pngName); }catch(e){}
    }
  }
};

// ---- ScreenCaptureRecorder: única implementação da gravação por captura de
//      ecrã (necessária para YouTube, que não permite acesso ao ficheiro) ----
function nacWaitForAdapterClipEnd(adapter, clip){
  return new Promise(resolve=>{
    const maxMs = (clip.end-clip.start)*1500 + 4000;
    const startedAt = Date.now();
    const check = ()=>{
      if(!adapter) return resolve();
      if(adapter.getCurrentTime() >= clip.end) return resolve();
      if(Date.now()-startedAt > maxMs) return resolve();
      requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  });
}
function setRecordingMode(on){ document.body.classList.toggle("recording-mode", on); }
function nacShowLiveOverlays(videoShellId, layerId, clip){
  nacHideLiveOverlays(layerId);
  if(!clip.textOverlays || clip.textOverlays.length===0) return;
  const shell = document.getElementById(videoShellId);
  if(!shell) return;
  const layer = document.createElement("div");
  layer.id = layerId;
  layer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5;";
  clip.textOverlays.forEach(ov=>{
    const el = document.createElement("div");
    el.className = "text-ov-box";
    el.style.left = ov.x+"%"; el.style.top = ov.y+"%";
    el.style.fontFamily = ov.font; el.style.fontSize = ov.sizePct+"%";
    el.style.color = ov.color;
    el.style.textAlign = ov.align || "left";
    el.style.background = ov.bgTransparent ? "transparent" : ov.bgColor;
    el.style.borderColor = ov.borderTransparent ? "transparent" : ov.borderColor;
    el.style.cursor = "default";
    el.textContent = ov.text;
    layer.appendChild(el);
  });
  shell.appendChild(layer);
}
function nacHideLiveOverlays(layerId){
  const el = document.getElementById(layerId);
  if(el) el.remove();
}
const ScreenCaptureRecorder = {
  async recordClips(clips, ctx, onProgress){
    if(!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia){
      throw new Error("Este browser não suporta captura de ecrã.");
    }
    if(onProgress) onProgress("A pedir partilha de ecrã — escolhe 'Este separador' e ativa o áudio do separador…");
    const stream = await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:"browser"}, audio:true});
    const mimeCandidates = ["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"];
    const mimeType = (window.MediaRecorder && MediaRecorder.isTypeSupported)
      ? (mimeCandidates.find(t=>MediaRecorder.isTypeSupported(t)) || "") : "";
    const JSZipLib = await ensureJSZipShared();
    const zip = new JSZipLib();
    const layerId = "live-text-overlays-"+Math.random().toString(36).slice(2);
    setRecordingMode(true);
    try{
      for(let i=0;i<clips.length;i++){
        const clip = clips[i];
        const adapter = ctx.getAdapter();
        if(stream.getVideoTracks()[0].readyState === "ended"){
          throw new Error("A partilha de ecrã foi terminada antes de acabar.");
        }
        if(onProgress) onProgress(`A gravar clip ${i+1} de ${clips.length}…`);
        const recorder = new MediaRecorder(stream, mimeType?{mimeType}:undefined);
        const chunks = [];
        recorder.ondataavailable = e=>{ if(e.data && e.data.size>0) chunks.push(e.data); };
        const stopped = new Promise(res=>{ recorder.onstop = res; });
        adapter.seekTo(clip.start);
        nacShowLiveOverlays(ctx.videoShellId, layerId, clip);
        recorder.start();
        adapter.play();
        await nacWaitForAdapterClipEnd(adapter, clip);
        recorder.stop();
        adapter.pause();
        nacHideLiveOverlays(layerId);
        await stopped;
        const blob = new Blob(chunks, {type: mimeType||"video/webm"});
        const ext = (mimeType||"").includes("mp4") ? "mp4" : "webm";
        zip.file(ctx.filenameFor(clip, i)+"."+ext, blob);
      }
    } finally {
      nacHideLiveOverlays(layerId);
      stream.getTracks().forEach(t=>t.stop());
      setRecordingMode(false);
    }
    return zip;
  }
};

const VideoExportSession = {
  async run(clips, ctx, onProgress){
    return FFmpegEngine.schedule(async (ff)=>{
      const file = ctx.getFile();
      if(!file) throw new Error("Sem ficheiro de vídeo local carregado.");
      const ext = (file.name.split(".").pop()||"mp4").toLowerCase();
      const inputName = "input_"+Math.random().toString(36).slice(2)+"."+ext;
      const { fetchFile } = window.FFmpegUtil;
      const fileData = await fetchFile(file);
      await ff.writeFile(inputName, fileData);
      const results = [];
      try{
        for(let i=0;i<clips.length;i++){
          const clip = clips[i];
          if(onProgress) onProgress(`A processar clip ${i+1} de ${clips.length}…`);
          const outName = "output_"+Math.random().toString(36).slice(2)+".mp4";
          const trimmedName = "trim_"+Math.random().toString(36).slice(2)+".mp4";
          const clipTempFiles = clip.textOverlays && clip.textOverlays.length ? [outName, trimmedName] : [outName];
          try{
            let blobData;
            if(clip.textOverlays && clip.textOverlays.length){
              await ClipExtractor.trim(ff, inputName, clip.start, clip.end, trimmedName);
              const {vw, vh} = ctx.getDims();
              blobData = await OverlayRenderer.bake(ff, trimmedName, outName, clip.textOverlays, vw, vh);
            } else {
              blobData = await ClipExtractor.trim(ff, inputName, clip.start, clip.end, outName);
            }
            results.push({ clip, index:i, blob: new Blob([blobData.buffer||blobData], {type:"video/mp4"}) });
          } finally {
            for(const n of clipTempFiles){ try{ await ff.deleteFile(n); }catch(e){} }
          }
        }
      } finally {
        try{ await ff.deleteFile(inputName); }catch(e){}
      }
      return results;
    });
  }
};

// ---- MP4Exporter: produz o artefacto final de UM clip (Blob + extensão) ----
const MP4Exporter = {
  async exportClip(clip, ctx){
    if(ctx.type === "youtube"){
      const zip = await ScreenCaptureRecorder.recordClips([clip], ctx);
      const blob = await zip.generateAsync({type:"blob"});
      return { blob, ext:"zip" };
    }
    const results = await VideoExportSession.run([clip], ctx);
    return { blob: results[0].blob, ext:"mp4" };
  }
};

// ---- PlaylistExporter: várias exportações -> um único .zip ----
const PlaylistExporter = {
  async exportAll(clips, ctx, onProgress){
    if(ctx.type === "youtube"){
      const zip = await ScreenCaptureRecorder.recordClips(clips, ctx, onProgress);
      if(onProgress) onProgress("A gerar ficheiro final…");
      return zip.generateAsync({type:"blob"});
    }
    const results = await VideoExportSession.run(clips, ctx, onProgress);
    const JSZipLib = await ensureJSZipShared();
    const zip = new JSZipLib();
    results.forEach(r=>{ zip.file(ctx.filenameFor(r.clip, r.index)+".mp4", r.blob); });
    if(onProgress) onProgress("A gerar ficheiro final…");
    return zip.generateAsync({type:"blob"});
  }
};
