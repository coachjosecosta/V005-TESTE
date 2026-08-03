/* =========================================================
   ESTADO DE CONFIGURACAO PARTILHADO (persistence.js)

   Unico ponto de leitura/escrita da configuracao persistida em
   localStorage (chave LS_CONFIG): botoes, descritores, jogadores,
   definicoes de reproducao e dados de equipa (teamA/teamB).

   Consumido pela Analise de Video (dona da UI de edicao) e pelo Jogo
   Completo (leitura de nomes/cores de equipa via getConfig()/getName()).

   NOTA: a Ferramenta de Corte nao consome este ficheiro - le a mesma
   chave de localStorage diretamente, de forma independente (dependencia
   oculta documentada na Fase 1.1 / decisao da Fase 3-D3, que permanece
   por resolver; nao alterada nesta extracao).

   Modelos/presets (LS_PRESETS) e sessoes de etiquetagem (LS_SESSIONS)
   NAO foram incluidos aqui: sao especificos da UI da Analise de Video
   (manipulam DOM e funcoes de renderizacao proprias do modulo) e
   permanecem no ficheiro principal.

   Extraido fisicamente da V004 (Fase V005 - conclusao da camada shared).
   Conteudo inalterado - apenas relocalizado.
   ========================================================= */

const LS_CONFIG = "nacscout_config_v2";

const DEFAULT_BUTTONS = [
  {id:"atk_pos",       label:"Ataque Posicional",      key:"1", color:"#e8832a", side:"ataque"},
  {id:"transicao_of",  label:"Transição Ofensiva",     key:"2", color:"#e8832a", side:"ataque"},
  {id:"pnr_of",        label:"Pick and Roll (Ataque)", key:"3", color:"#e8832a", side:"ataque"},
  {id:"iso",           label:"Isolamento",             key:"4", color:"#e8832a", side:"ataque"},
  {id:"l3",            label:"Lançamento 3PT",         key:"q", color:"#2ab3a6", side:"ataque"},
  {id:"l2",            label:"Lançamento 2PT",         key:"w", color:"#2ab3a6", side:"ataque"},
  {id:"lliv",          label:"Lance Livre",            key:"e", color:"#2ab3a6", side:"ataque"},
  {id:"falta_s",       label:"Falta Sofrida",          key:"s", color:"#3fbf6b", side:"ataque"},
  {id:"perda",         label:"Perda de Bola",          key:"r", color:"#d94f4f", side:"ataque"},
  {id:"reb_of",        label:"Ressalto Ofensivo",      key:"d", color:"#3fbf6b", side:"ataque", preRoll:3, postRoll:1},

  {id:"transicao_def", label:"Transição Defensiva",    key:"z", color:"#e8832a", side:"defesa"},
  {id:"pnr_def",       label:"Pick and Roll (Defesa)", key:"x", color:"#e8832a", side:"defesa"},
  {id:"bloco_dir",     label:"Bloco Direto/Indireto",  key:"5", color:"#e8832a", side:"defesa"},
  {id:"falta_c",       label:"Falta Cometida",         key:"a", color:"#d94f4f", side:"defesa"},
  {id:"roubo",         label:"Roubo de Bola",          key:"c", color:"#3fbf6b", side:"defesa"},
  {id:"bloco_shot",    label:"Bloco (Shot Block)",     key:"v", color:"#3fbf6b", side:"defesa"},
  {id:"reb_def",       label:"Ressalto Defensivo",     key:"f", color:"#3fbf6b", side:"defesa", preRoll:3, postRoll:1},
];

const DEFAULT_SETTINGS = { preRoll:6, postRoll:2, adjustStep:2, playbackSpeed:1, videoWidth:480, sidebarWidth:380, bottomHeight:340 };

const DEFAULT_DESCRIPTORS = [
  {id:"conv", label:"✓ Convertido", cls:"ok"},
  {id:"fal",  label:"✗ Falhado", cls:"bad"},
  {id:"to",   label:"Turnover", cls:"bad"},
];

function loadConfig(){
  try{
    const raw = localStorage.getItem(LS_CONFIG);
    if(!raw) return {
      buttons: DEFAULT_BUTTONS.map(b=>({...b})),
      settings: {...DEFAULT_SETTINGS},
      descriptors: DEFAULT_DESCRIPTORS.map(d=>({...d})),
      players: [],
      teamA: null,
      teamB: null
    };
    const parsed = JSON.parse(raw);
    return {
      buttons: parsed.buttons && parsed.buttons.length ? parsed.buttons : DEFAULT_BUTTONS.map(b=>({...b})),
      settings: {...DEFAULT_SETTINGS, ...(parsed.settings||{})},
      descriptors: parsed.descriptors && parsed.descriptors.length ? parsed.descriptors : DEFAULT_DESCRIPTORS.map(d=>({...d})),
      players: parsed.players || [],
      teamA: parsed.teamA || null,
      teamB: parsed.teamB || null
    };
  }catch(e){ return {
    buttons: DEFAULT_BUTTONS.map(b=>({...b})),
    settings:{...DEFAULT_SETTINGS},
    descriptors: DEFAULT_DESCRIPTORS.map(d=>({...d})),
    players: [],
    teamA: null,
    teamB: null
  }; }
}
function saveConfig(){ localStorage.setItem(LS_CONFIG, JSON.stringify(config)); }

let config = loadConfig();
function getConfig(){ return config; }
function getDescriptors(){ return config.descriptors; }
function setDescriptors(newDescriptors){ config.descriptors = newDescriptors; }
function getPlayers(){ return config.players; }
function setPlayers(newPlayers){ config.players = newPlayers; }
function getButtons(){ return config.buttons; }
function setButtons(newButtons){ config.buttons = newButtons; }
function getPlaybackSpeed(){ return config.settings.playbackSpeed; }
function setPlaybackSpeed(value){ config.settings.playbackSpeed = value; }
function getVideoWidth(){ return config.settings.videoWidth; }
function setVideoWidth(value){ config.settings.videoWidth = value; }
function getSidebarWidth(){ return config.settings.sidebarWidth; }
function setSidebarWidth(value){ config.settings.sidebarWidth = value; }
function getBottomHeight(){ return config.settings.bottomHeight; }
function setBottomHeight(value){ config.settings.bottomHeight = value; }
function getScBottomHeight(){ return config.settings.scBottomHeight; }
function setScBottomHeight(value){ config.settings.scBottomHeight = value; }
function getGsBottomHeight(){ return config.settings.gsBottomHeight; }
function setGsBottomHeight(value){ config.settings.gsBottomHeight = value; }
function getPreRoll(){ return config.settings.preRoll; }
function setPreRoll(value){ config.settings.preRoll = value; }
function getPostRoll(){ return config.settings.postRoll; }
function setPostRoll(value){ config.settings.postRoll = value; }
function getAbbr(team){ return team.abbr; }
function setAbbr(team, value){ team.abbr = value; }
function getColor(team){ return team.color; }
function setColor(team, value){ team.color = value; }
function getName(team){ return team.name; }
function setName(team, value){ team.name = value; }
function getRoster(team){ return team.players; }
function setRoster(team, newPlayers){ team.players = newPlayers; }
