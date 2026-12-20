// Actualidad Tributaria — prototipo de control por voz
// Objetivo: comprobar en el iPhone que la app escucha, contesta y reproduce audio sin tocar la pantalla.
{
const $ = id => document.getElementById(id);
const audio = $('audio');
const KEY = 'tributaria-proto-v1';

// ---------- Datos de prueba ----------
const TEMAS_BASE = [
  { titulo: 'Tema de prueba 1 (IRPF)' },
  { titulo: 'Tema de prueba 2 (IVA)' },
  { titulo: 'Tema de prueba 3 (Impuesto sobre Sociedades)' },
  { titulo: 'Tema de prueba 4 (Procedimiento tributario)' },
  { titulo: 'Tema de prueba 5 (IRPF)' }
];
const AUDIOS = { corto: 'audio/corto.mp3', largo: 'audio/largo.mp3' };

let estado = cargar();
function cargar() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.temas) return s; } catch (e) {}
  return { temas: TEMAS_BASE.map(t => ({ ...t, escuchado: false })) };
}
function guardar() { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) {} }

function pintarTemas() {
  $('temas').innerHTML = estado.temas.map(t =>
    `<li>${t.titulo}${t.escuchado ? ' <span class="done">✓ escuchado (pasará al histórico)</span>' : ''}</li>`).join('');
}

// ---------- Registro ----------
function log(msg) {
  const hora = new Date().toLocaleTimeString('es-ES');
  const el = $('log');
  el.textContent = `${hora}  ${msg}\n` + el.textContent.slice(0, 4000);
}

// ---------- Voz que habla (gratis, la del iPhone) ----------
let vozES = null;
function elegirVoz() {
  const voces = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith('es'));
  vozES = voces.find(v => v.lang === 'es-ES' && /mejorad|enhanced|premium/i.test(v.name))
       || voces.find(v => v.lang === 'es-ES') || voces[0] || null;
  if (vozES) log('Voz: ' + vozES.name + ' (' + vozES.lang + ')');
}
if ('speechSynthesis' in window) { elegirVoz(); speechSynthesis.onvoiceschanged = elegirVoz; }

let hablando = false;
function decir(texto, despues) {
  $('said').textContent = texto;
  if (!('speechSynthesis' in window)) { despues && despues(); return; }
  const volverAReproducir = !audio.paused;
  if (volverAReproducir) pausaPropia();
  hablando = true;
  pararEscucha();
  modoSonido('playback');
  $('mic').classList.add('speaking');
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'es-ES'; if (vozES) u.voice = vozES; u.rate = 1.0;
  const fin = () => {
    if (!hablando) return;
    hablando = false;
    $('mic').classList.remove('speaking');
    if (volverAReproducir) reproducirPropio();
    despues && despues();
    if (manosLibres && !despues) setTimeout(escuchar, 300);   // si después va a sonar un audio, no abrir el micrófono
  };
  u.onend = fin; u.onerror = fin;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// ---------- Modo de sonido del iPhone ----------
// 'playback' = como música (sale por el coche); 'play-and-record' = micrófono abierto (iOS lo saca por el móvil)
function modoSonido(tipo) {
  try { if (navigator.audioSession && navigator.audioSession.type !== tipo) { navigator.audioSession.type = tipo; log('Modo de sonido: ' + tipo); } } catch (e) {}
}
const sonando = () => !!audio.src && !audio.paused && !audio.ended;

// ---------- Oído (reconocimiento de voz de Safari) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, escuchando = false, manosLibres = false;

function crearRec() {
  rec = new SR();
  rec.lang = 'es-ES';
  rec.continuous = false;      // en iPhone es más fiable reiniciarlo que dejarlo continuo
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onstart = () => { escuchando = true; log('Escuchando…'); };
  rec.onresult = e => {
    const txt = e.results[e.results.length - 1][0].transcript.trim();
    $('heard').textContent = txt;
    log('Oído: «' + txt + '»');
    interpretar(txt);
  };
  rec.onerror = e => {
    log('Error de reconocimiento: ' + e.error);
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      manosLibres = false; actualizarBoton();
      $('said').textContent = 'No tengo permiso para usar el micrófono. Revísalo en Ajustes > Safari > Micrófono.';
    }
  };
  rec.onend = () => {
    escuchando = false;
    if (manosLibres && !hablando) setTimeout(escuchar, 250);   // vuelve a escuchar solo
  };
}
function escuchar() {
  if (!SR || escuchando || hablando || !manosLibres || sonando()) return;   // nunca escuchar con el audio sonando
  modoSonido('play-and-record');
  try { if (!rec) crearRec(); rec.start(); } catch (e) { log('No se pudo iniciar la escucha: ' + e.message); }
}
function pararEscucha() { try { rec && escuchando && rec.abort(); } catch (e) {} }

// ---------- Mantener la pantalla encendida ----------
let wakeLock = null;
async function pantallaEncendida(on) {
  try {
    if (on && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); log('Pantalla: se mantendrá encendida'); }
    else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { log('No se pudo mantener la pantalla encendida: ' + e.message); }
}
document.addEventListener('visibilitychange', () => {
  log(document.hidden ? 'La app ha pasado a segundo plano' : 'La app vuelve a primer plano');
  if (!document.hidden && manosLibres) { pantallaEncendida(true); escuchar(); }
});

// ---------- Botón principal ----------
function actualizarBoton() {
  const b = $('mic');
  b.classList.toggle('on', manosLibres);
  b.innerHTML = manosLibres
    ? 'Te escucho<small>Habla cuando quieras · pulsa para desactivar</small>'
    : 'Pulsa para activar la voz<small>Después ya no hace falta tocar nada</small>';
}
$('mic').addEventListener('click', () => {
  if (!SR) { decir('Este navegador no permite reconocimiento de voz.'); return; }
  manosLibres = !manosLibres;
  actualizarBoton();
  if (manosLibres) {
    pantallaEncendida(true);
    // Desbloquea el audio en iOS (necesita un toque la primera vez)
    audio.muted = true; audio.src = AUDIOS.corto;
    audio.play().then(() => { pausaNuestra = true; audio.pause(); audio.muted = false; audio.currentTime = 0; audio.removeAttribute('src'); audio.load(); }).catch(() => { audio.muted = false; });
    decir('Hola. Te escucho. Puedes pedirme los temas de hoy o un audio.');
  } else {
    pararEscucha(); pantallaEncendida(false);
    decir('Voz desactivada.');
  }
});

// ---------- Interpretar órdenes ----------
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,]/g, ' ').replace(/\s+/g, ' ').trim();
const NUMEROS = [
  [1, /\b(1|uno|primer|primero|primera)\b/],
  [2, /\b(2|dos|segundo|segunda)\b/],
  [3, /\b(3|tres|tercer|tercero|tercera)\b/],
  [4, /\b(4|cuatro|cuarto|cuarta)\b/],
  [5, /\b(5|cinco|quinto|quinta)\b/]
];
function numeroTema(t) { t = t.replace(/\b(5|cinco|15|quince) minutos\b/g, ''); for (const [n, re] of NUMEROS) if (re.test(t)) return n; return null; }
function tipoAudio(t) {
  if (/\b(corto|breve|5 minutos|cinco minutos)\b/.test(t)) return 'corto';
  if (/\b(largo|15 minutos|quince minutos)\b/.test(t)) return 'largo';
  return null;
}

let pendiente = null;   // { tipo, tema } cuando falta un dato

function interpretar(original) {
  const t = norm(original);

  // Respuesta a una pregunta anterior ("¿de qué tema?", "¿corto o largo?")
  if (pendiente) {
    const tema = pendiente.tema || numeroTema(t);
    const tipo = pendiente.tipo || tipoAudio(t);
    if ((tema && !pendiente.tema) || (tipo && !pendiente.tipo)) { pendiente = null; return pedirAudio(tema, tipo); }
    pendiente = null;
  }

  if (/\bayuda\b|que puedo decir|que puedes hacer/.test(t))
    return decir('Puedes decir: qué temas hay. Pon el audio corto del tema dos. Audio largo del tercero. Pausa. Sigue. Repite. Cuánto queda. O para.');

  if (/\btemas?\b|que hay hoy|lista/.test(t) && !/\baudio\b/.test(t) && !tipoAudio(t)) {
    const lista = estado.temas.map((x, i) => `Tema ${i + 1}: ${x.titulo.replace(/\(.*\)/, '')}${x.escuchado ? ', ya escuchado' : ''}`).join('. ');
    return decir('Los temas de hoy son. ' + lista + '.');
  }

  if (/\b(pausa|espera|deten)/.test(t)) { if (!audio.src || audio.paused) return decir('No hay nada sonando.'); pausaPropia(); return decir('En pausa.'); }
  if (/\b(sigue|continua|reanuda|seguir|continuar)\b/.test(t)) { if (!audio.src) return decir('No hay ningún audio empezado.'); return decir('Sigo.', reproducirPropio); }
  if (/\b(repite|repetir|desde el principio|otra vez)\b/.test(t)) { if (!audio.src) return decir('No hay ningún audio empezado.'); audio.currentTime = 0; return decir('Desde el principio.', reproducirPropio); }
  if (/cuanto queda|cuanto falta/.test(t)) {
    if (!audio.src || !audio.duration) return decir('No hay ningún audio en marcha.');
    const s = Math.round(audio.duration - audio.currentTime);
    return decir(s >= 60 ? `Quedan ${Math.floor(s / 60)} minutos y ${s % 60} segundos.` : `Quedan ${s} segundos.`);
  }
  if (/^(para|parar|stop|basta|detenlo)$|\bpara el audio\b|\bpara ya\b/.test(t)) { pararAudio(); return decir('Parado.'); }

  if (/\b(audio|pon|ponme|escuchar|reproduce|quiero oir|quiero escuchar)\b/.test(t) || tipoAudio(t))
    return pedirAudio(numeroTema(t), tipoAudio(t));

  decir('No te he entendido. Di ayuda si quieres saber qué puedes pedirme.');
}

function pedirAudio(tema, tipo) {
  if (!tema && !tipo) { pendiente = {}; return decir('¿Qué audio quieres? Dime el tema y si lo quieres corto o largo.'); }
  if (!tema) { pendiente = { tipo }; return decir('¿De qué tema?'); }
  if (!tipo) { pendiente = { tema }; return decir('¿Corto o largo?'); }
  if (tema > estado.temas.length) return decir(`Solo hay ${estado.temas.length} temas.`);
  temaActual = tema - 1; tipoActual = tipo; marcado = false;
  pausaNuestra = true; audio.src = AUDIOS[tipo]; audio.load();
  $('now').textContent = `Tema ${tema} · audio ${tipo}`;
  mediaSession(`Tema ${tema} · audio ${tipo}`);
  decir(`Audio ${tipo} del tema ${tema}.`, reproducirPropio);
}

// ---------- Reproductor ----------
let temaActual = null, tipoActual = null, marcado = false, pausaNuestra = false;
function reproducirPropio() { pararEscucha(); modoSonido('playback'); audio.play().then(() => log('Reproduciendo')).catch(e => log('No se pudo reproducir: ' + e.message)); }

function pausaPropia() { pausaNuestra = true; audio.pause(); }
function pararAudio() { pausaPropia(); audio.removeAttribute('src'); audio.load(); $('now').textContent = 'Nada'; $('fill').style.width = '0'; }

audio.addEventListener('pause', () => {
  if (!pausaNuestra && audio.src && !audio.ended) {
    log('Pausa desde el coche o la pantalla de bloqueo');
    if (manosLibres) decir('En pausa. Te escucho.');
  }
  pausaNuestra = false;
});
audio.addEventListener('timeupdate', () => {
  if (!audio.duration) return;
  const p = audio.currentTime / audio.duration;
  $('fill').style.width = (p * 100).toFixed(1) + '%';
  if (!marcado && p >= 0.9 && temaActual !== null) {
    marcado = true;
    estado.temas[temaActual].escuchado = true; guardar(); pintarTemas();
    log(`Tema ${temaActual + 1} marcado como escuchado (90 %)`);
  }
});
audio.addEventListener('ended', () => { log('Audio terminado'); if (manosLibres) decir('Fin del audio.'); });

function mediaSession(titulo) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: titulo, artist: 'Actualidad Tributaria',
    artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  const salto = seg => { if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration - 1, audio.currentTime + seg)); log('Salto ' + (seg > 0 ? '+' : '') + seg + ' s'); };
  const h = (accion, fn) => { try { navigator.mediaSession.setActionHandler(accion, fn); } catch (e) {} };
  h('play', () => { log('Play desde el coche'); reproducirPropio(); });
  h('pause', () => audio.pause());                 // la pausa "externa" activa la escucha (ver evento pause)
  h('nexttrack', () => salto(15));
  h('previoustrack', () => salto(-15));
  h('seekforward', () => salto(15));
  h('seekbackward', () => salto(-15));
}

$('bPause').addEventListener('click', () => { if (!audio.src) return; audio.paused ? reproducirPropio() : pausaPropia(); });
$('bStop').addEventListener('click', pararAudio);
$('bReset').addEventListener('click', () => {
  estado = { temas: TEMAS_BASE.map(t => ({ ...t, escuchado: false })) }; guardar(); pintarTemas(); log('Prueba reiniciada');
});

// ---------- Arranque ----------
pintarTemas();
if (!SR) log('⚠ Este navegador no tiene reconocimiento de voz');
log(window.matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '⚠ Abierta como app independiente: aquí el iPhone no deja usar el reconocimiento de voz. Borra el icono y vuelve a añadirlo desactivando «Abrir como app web».' : 'Abierta en Safari (correcto para la voz)');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => log('Service worker: ' + e.message));
}
