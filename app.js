// Actualidad Tributaria — versión con botones grandes (sin control por voz)
// Los contenidos vienen de data.json, que más adelante generará el proceso diario.
{
const $ = id => document.getElementById(id);
const audio = $('audio');
const KEY = 'tributaria-estado-v2';

let datos = null;
let vista = 'inicio';
let busqueda = '';

// ---------- Estado guardado en el móvil ----------
let estado = { oidos: {} };   // id -> fecha en que se escuchó el 90 %
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.oidos) estado = s; } catch (e) {}
const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) {} };

// ---------- Utilidades ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fecha = f => { const [a, m, d] = String(f).split('-'); return `${d}/${m}/${a}`; };
const esNuevo = t => t.alta === datos.generado;

// ---------- Vistas ----------
const TITULOS = { inicio: 'Actualidad Tributaria', temas: 'Temas de actualidad', aeat: 'Novedades AEAT', historico: 'Histórico' };

function pintar() {
  $('titulo').textContent = TITULOS[vista];
  $('back').style.display = vista === 'inicio' ? 'none' : 'block';
  const v = $('vista');
  if (!datos) { v.innerHTML = '<p class="vacio">Cargando…</p>'; return; }
  const aviso = datos.ejemplo ? '<span class="ejemplo">Datos de ejemplo</span>' : '';

  if (vista === 'inicio') {
    const nuevos = datos.temas.filter(esNuevo).length;
    const pendientes = datos.temas.filter(t => !estado.oidos[t.id]).length;
    const ultima = datos.aeat[0];
    v.innerHTML = `${aviso}
      <p class="info">Actualizado el ${fecha(datos.generado)} · ${nuevos ? nuevos + (nuevos > 1 ? ' temas nuevos' : ' tema nuevo') + ' desde ayer' : 'mismos temas que ayer'}${ultima ? ' · Última novedad AEAT: ' + fecha(ultima.fecha) : ''}</p>
      <button class="big prim" data-acc="todos-corto">▶ Escuchar temas de hoy · cortos<small>Seguidos, ${pendientes ? 'empezando por los ' + pendientes + ' no escuchados' : 'todos ya escuchados'}</small></button>
      <button class="big prim" data-acc="todos-largo">▶ Escuchar temas de hoy · largos<small>Los 5 audios de 15 minutos seguidos</small></button>
      <button class="big" data-ir="temas">Temas de actualidad<small>${datos.temas.length} temas · ${nuevos} nuevos · ${pendientes} sin escuchar</small></button>
      <button class="big" data-ir="aeat">Novedades AEAT<small>${ultima ? 'Última: ' + fecha(ultima.fecha) : 'Sin novedades'}</small></button>
      <button class="big" data-ir="historico">Histórico<small>${datos.historico.length} temas guardados (últimos 6 meses)</small></button>`;
  }

  if (vista === 'temas') {
    v.innerHTML = aviso + datos.temas.map(t => tarjetaTema(t, `Desde el ${fecha(t.alta)}`)).join('');
  }

  if (vista === 'aeat') {
    v.innerHTML = aviso + `<button class="big prim" data-acc="aeat-todas">▶ Escuchar todas · resumidas<small>${datos.aeat.length} novedades, de la más reciente a la más antigua</small></button>` +
      datos.aeat.map(n => `<div class="item"><h3>${esc(n.titulo)}${estado.oidos[n.id] ? '<span class="badge oido">Escuchada</span>' : ''}</h3>
        <div class="meta">${fecha(n.fecha)}</div>
        <div class="pair"><button data-play="aeat:${n.id}:resumen">Resumen</button><button data-play="aeat:${n.id}:literal">Literal</button></div></div>`).join('');
  }

  if (vista === 'historico') {
    const q = busqueda.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const lista = datos.historico.filter(h => !q || h.titulo.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q));
    v.innerHTML = aviso + `<input id="q" type="search" placeholder="Buscar en el histórico…" value="${esc(busqueda)}">` +
      (lista.length ? lista.map(h => tarjetaTema(h, `En la lista del ${fecha(h.alta)} al ${fecha(h.baja)}`, 'hist')).join('') : '<p class="vacio">No hay temas que coincidan</p>');
    const q2 = $('q');
    q2.addEventListener('input', () => { busqueda = q2.value; const pos = q2.selectionStart; pintar(); const n = $('q'); n.focus(); n.setSelectionRange(pos, pos); });
  }
  marcarActivo();
}

function tarjetaTema(t, meta, origen = 'tema') {
  const badges = (origen === 'tema' && esNuevo(t) ? '<span class="badge nuevo">Nuevo</span>' : '') + (estado.oidos[t.id] ? '<span class="badge oido">Escuchado</span>' : '');
  return `<div class="item"><h3>${esc(t.titulo)}${badges}</h3><div class="meta">${meta}</div>
    <div class="pair"><button data-play="${origen}:${t.id}:corto">Corto · 5′</button><button data-play="${origen}:${t.id}:largo">Largo · 15′</button></div></div>`;
}

// ---------- Navegación y acciones ----------
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'back') { vista = 'inicio'; pintar(); scrollTo(0, 0); return; }
  if (b.dataset.ir) { vista = b.dataset.ir; pintar(); scrollTo(0, 0); return; }
  if (b.dataset.play) {
    const [origen, id, tipo] = b.dataset.play.split(':');
    const lista = origen === 'aeat' ? datos.aeat : origen === 'hist' ? datos.historico : datos.temas;
    const x = lista.find(i => i.id === id);
    if (x) reproducirCola([pista(x, tipo, origen)]);
    return;
  }
  const acc = b.dataset.acc;
  if (acc === 'todos-corto' || acc === 'todos-largo') {
    const tipo = acc.endsWith('corto') ? 'corto' : 'largo';
    const orden = [...datos.temas.filter(t => !estado.oidos[t.id]), ...datos.temas.filter(t => estado.oidos[t.id])];
    reproducirCola(orden.map(t => pista(t, tipo, 'tema')));
  }
  if (acc === 'aeat-todas') reproducirCola(datos.aeat.map(n => pista(n, 'resumen', 'aeat')));
});

const NOMBRE_TIPO = { corto: 'audio corto', largo: 'audio largo', resumen: 'resumen', literal: 'literal' };
function pista(x, tipo, origen) {
  return { id: x.id, titulo: x.titulo, tipo, url: x.audios[tipo], marca: origen === 'tema' || origen === 'aeat', clave: `${origen}:${x.id}:${tipo}` };
}

// ---------- Reproductor con cola ----------
let cola = [], pos = -1, marcado = false;

function reproducirCola(lista, inicio = 0) { cola = lista; cargar(inicio); }
function cargar(i) {
  if (i < 0 || i >= cola.length) { fin(); return; }
  pos = i; marcado = false;
  const p = cola[pos];
  audio.src = p.url; audio.load();
  audio.play().catch(() => {});
  $('now').textContent = p.titulo;
  $('sub').textContent = `${NOMBRE_TIPO[p.tipo]}${cola.length > 1 ? ` · ${pos + 1} de ${cola.length}` : ''}`;
  sesionMedia(p);
  marcarActivo();
}
function fin() {
  pos = -1; cola = [];
  $('now').textContent = 'Fin de la lista'; $('sub').innerHTML = '&nbsp;'; $('fill').style.width = '0';
  marcarActivo();
}
const siguiente = () => { if (pos >= 0) cargar(pos + 1); };
const salto = s => { if (audio.duration) audio.currentTime = Math.max(0, Math.min(audio.duration - 0.5, audio.currentTime + s)); };
const playPausa = () => { if (!audio.src || pos < 0) return; audio.paused ? audio.play().catch(() => {}) : audio.pause(); };

audio.addEventListener('play', () => { $('bPlay').textContent = '❚❚'; actualizarEstadoMedia(); });
audio.addEventListener('pause', () => { $('bPlay').textContent = '▶'; actualizarEstadoMedia(); });
audio.addEventListener('ended', siguiente);
audio.addEventListener('timeupdate', () => {
  if (!audio.duration || pos < 0) return;
  const p = audio.currentTime / audio.duration;
  $('fill').style.width = (p * 100).toFixed(1) + '%';
  if (!marcado && p >= 0.9 && cola[pos].marca) {
    marcado = true;
    estado.oidos[cola[pos].id] = new Date().toISOString().slice(0, 10);
    guardar();
    if (vista !== 'historico') pintar();
  }
  if ('mediaSession' in navigator && navigator.mediaSession.setPositionState) {
    try { navigator.mediaSession.setPositionState({ duration: audio.duration, position: audio.currentTime, playbackRate: 1 }); } catch (e) {}
  }
});

$('bPlay').addEventListener('click', playPausa);
$('bBack').addEventListener('click', () => salto(-15));
$('bFwd').addEventListener('click', () => salto(15));
$('bNext').addEventListener('click', siguiente);

// Resalta el botón que está sonando
function marcarActivo() {
  const clave = pos >= 0 ? cola[pos].clave : '';
  document.querySelectorAll('[data-play]').forEach(b => b.classList.toggle('on', b.dataset.play === clave));
}

// ---------- Controles del coche y de la pantalla de bloqueo ----------
function sesionMedia(p) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: p.titulo, artist: 'Actualidad Tributaria · ' + NOMBRE_TIPO[p.tipo],
    artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }]
  });
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
  h('play', () => audio.play().catch(() => {}));
  h('pause', () => audio.pause());
  h('nexttrack', siguiente);
  h('previoustrack', () => salto(-15));
  h('seekforward', () => salto(15));
  h('seekbackward', () => salto(-15));
}
function actualizarEstadoMedia() {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
}

// ---------- Mantener la pantalla encendida mientras está abierta ----------
async function pantalla() { try { if ('wakeLock' in navigator && !document.hidden) await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', pantalla);
pantalla();

// ---------- Arranque ----------
pintar();
fetch('data.json', { cache: 'no-store' })
  .then(r => r.json())
  .then(d => { datos = d; datos.aeat.sort((a, b) => b.fecha.localeCompare(a.fecha)); pintar(); })
  .catch(() => { $('vista').innerHTML = '<p class="vacio">No se han podido cargar los contenidos. Comprueba la conexión.</p>'; });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
