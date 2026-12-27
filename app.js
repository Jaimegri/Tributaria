// Actualidad Tributaria — app con botones grandes
// Los contenidos vienen de data.json, que genera cada día el proceso automático a partir de contenido.json.
{
const $ = id => document.getElementById(id);
const audio = $('audio');
const KEY = 'tributaria-estado-v2';
const REPO = 'Jaimegri/Tributaria';

let datos = null;
let vista = 'inicio';
let busqueda = '';

// ---------- Estado guardado en el móvil ----------
// oidos: id -> fecha en que se escuchó el 90 % · pendientes: ids aún no enviados a GitHub · token: clave de GitHub
let estado = { oidos: {}, pendientes: [], token: '', sync: '' };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.oidos) estado = { ...estado, ...s }; } catch (e) {}
const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(estado)); } catch (e) {} };

// ---------- Utilidades ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fecha = f => { if (!f) return '—'; const [a, m, d] = String(f).split('-'); return `${d}/${m}/${a}`; };
const hoyLocal = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const esNuevo = t => t.alta === datos.generado;
const esActualizado = t => t.actualizado && t.actualizado !== t.alta && t.actualizado === datos.generado;
const urlDe = a => (a && typeof a === 'object') ? a.url : a;
const dur = a => { const s = a && a.segundos; return s ? ` · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : ''; };
const sinAcentos = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ---------- Vistas ----------
const TITULOS = { inicio: 'Actualidad Tributaria', temas: 'Temas de actualidad', aeat: 'Novedades AEAT', historico: 'Histórico', ajustes: 'Ajustes' };

function pintar() {
  $('titulo').textContent = TITULOS[vista];
  $('back').style.display = vista === 'inicio' ? 'none' : 'block';
  const v = $('vista');
  if (vista === 'ajustes') { pintarAjustes(v); return; }
  if (!datos) { v.innerHTML = '<p class="vacio">Cargando…</p>'; return; }
  const aviso = datos.ejemplo ? '<span class="ejemplo">Datos de ejemplo</span>' : '';
  const avisoError = datos.error ? '<p class="info">⚠ No se han podido cargar los contenidos. Si acabas de configurar GitHub, espera unos minutos y vuelve a abrir la app.</p>' : '';

  if (vista === 'inicio') {
    const temas = datos.temas;
    const nuevos = temas.filter(esNuevo).length;
    const pendientes = temas.filter(t => !estado.oidos[t.id]).length;
    const ultima = datos.aeat[0];
    const avisoSync = estado.token ? '' : '<p class="info">⚠ Falta configurar GitHub en Ajustes: sin eso, los temas escuchados no pasarán al histórico.</p>';
    v.innerHTML = `${aviso}${avisoError}${avisoSync}
      <p class="info">${datos.generado ? 'Actualizado el ' + fecha(datos.generado) : 'Aún sin contenido'}${temas.length ? ' · ' + (nuevos ? nuevos + (nuevos > 1 ? ' temas nuevos' : ' tema nuevo') + ' hoy' : 'mismos temas que ayer') : ''}${ultima ? ' · Última novedad AEAT: ' + fecha(ultima.fecha) : ''}</p>
      ${temas.length ? `
      <button class="big prim" data-acc="todos-corto">▶ Escuchar temas de hoy · cortos<small>Seguidos, ${pendientes ? 'empezando por los ' + pendientes + ' no escuchados' : 'todos ya escuchados'}</small></button>
      <button class="big prim" data-acc="todos-largo">▶ Escuchar temas de hoy · largos<small>Los ${temas.length} audios de 15 minutos seguidos</small></button>` : '<p class="vacio">Todavía no hay temas. Aparecerán tras la próxima actualización diaria.</p>'}
      <button class="big" data-ir="temas">Temas de actualidad<small>${temas.length} temas · ${nuevos} nuevos · ${pendientes} sin escuchar</small></button>
      <button class="big" data-ir="aeat">Novedades AEAT<small>${ultima ? 'Última: ' + fecha(ultima.fecha) : 'Sin novedades'}</small></button>
      <button class="big" data-ir="historico">Histórico<small>${datos.historico.length} temas guardados (últimos 6 meses)</small></button>
      <button class="big" data-ir="ajustes">Ajustes<small>${estado.token ? 'GitHub conectado' + (estado.sync ? ' · ' + estado.sync : '') : 'Conectar con GitHub'}</small></button>`;
  }

  if (vista === 'temas') {
    v.innerHTML = aviso + (datos.temas.length ? datos.temas.map(t => tarjetaTema(t, `Desde el ${fecha(t.alta)}${t.impuesto ? ' · ' + esc(t.impuesto) : ''}`)).join('') : '<p class="vacio">Todavía no hay temas</p>');
  }

  if (vista === 'aeat') {
    v.innerHTML = aviso + (datos.aeat.length ? `<button class="big prim" data-acc="aeat-todas">▶ Escuchar todas · resumidas<small>${datos.aeat.length} novedades, de la más reciente a la más antigua</small></button>` +
      datos.aeat.map(n => `<div class="item"><h3>${esc(n.titulo)}${estado.oidos[n.id] ? '<span class="badge oido">Escuchada</span>' : ''}</h3>
        <div class="meta">${fecha(n.fecha)}${n.url ? ` · <a href="${esc(n.url)}" target="_blank" rel="noopener">ver en la sede</a>` : ''}</div>
        <div class="pair"><button data-play="aeat:${esc(n.id)}:resumen">Resumen${dur(n.audios.resumen)}</button><button data-play="aeat:${esc(n.id)}:literal">Literal${dur(n.audios.literal)}</button></div></div>`).join('')
      : '<p class="vacio">Todavía no hay novedades</p>');
  }

  if (vista === 'historico') {
    const q = sinAcentos(busqueda);
    const lista = datos.historico.filter(h => !q || sinAcentos(h.titulo + ' ' + (h.impuesto || '')).includes(q));
    v.innerHTML = aviso + `<input id="q" type="search" placeholder="Buscar en el histórico…" value="${esc(busqueda)}">` +
      (lista.length ? lista.map(h => tarjetaTema(h, `En la lista del ${fecha(h.alta)} al ${fecha(h.baja)}${h.impuesto ? ' · ' + esc(h.impuesto) : ''}`, 'hist')).join('') : '<p class="vacio">No hay temas que coincidan</p>');
    const q2 = $('q');
    q2.addEventListener('input', () => { busqueda = q2.value; const p = q2.selectionStart; pintar(); const n = $('q'); n.focus(); n.setSelectionRange(p, p); });
  }
  marcarActivo();
}

function tarjetaTema(t, meta, origen = 'tema') {
  const badges = (origen === 'tema' && esNuevo(t) ? '<span class="badge nuevo">Nuevo</span>' : '') +
                 (origen === 'tema' && esActualizado(t) ? '<span class="badge nuevo">Actualizado</span>' : '') +
                 (estado.oidos[t.id] ? '<span class="badge oido">Escuchado</span>' : '');
  const fuentes = (t.fuentes || []).length ? `<details class="fuentes"><summary>Fuentes (${t.fuentes.length})</summary><ul>${t.fuentes.map(f =>
    `<li><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titulo || f.url)}</a></li>`).join('')}</ul></details>` : '';
  return `<div class="item"><h3>${esc(t.titulo)}${badges}</h3><div class="meta">${meta}</div>
    <div class="pair"><button data-play="${origen}:${esc(t.id)}:corto">Corto${dur(t.audios.corto) || ' · 5′'}</button><button data-play="${origen}:${esc(t.id)}:largo">Largo${dur(t.audios.largo) || ' · 15′'}</button></div>${fuentes}</div>`;
}

function pintarAjustes(v) {
  v.innerHTML = `<div class="item"><h3>Conexión con GitHub</h3>
    <p class="meta">Sirve para que la app anote en tu repositorio qué temas has escuchado. Así, la actualización diaria los pasa al histórico y prepara temas nuevos.</p>
    <input id="tok" type="password" autocomplete="off" placeholder="Pega aquí tu token de GitHub" value="${esc(estado.token)}">
    <div class="pair"><button id="tokSave">Guardar</button><button id="tokTest">Probar</button></div>
    <p class="meta" id="tokMsg">${estado.sync ? 'Última sincronización: ' + esc(estado.sync) : ''}${estado.pendientes.length ? ' · ' + estado.pendientes.length + ' pendientes de enviar' : ''}</p></div>`;
  $('tokSave').onclick = () => { estado.token = $('tok').value.trim(); guardar(); $('tokMsg').textContent = estado.token ? 'Guardado. Probando…' : 'Token borrado'; if (estado.token) sincronizar(true); };
  $('tokTest').onclick = () => { estado.token = $('tok').value.trim(); guardar(); $('tokMsg').textContent = 'Probando…'; sincronizar(true); };
}

// ---------- Sincronizar "escuchados" con GitHub ----------
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g, '')), c => c.charCodeAt(0)));
let sincronizando = false;

async function sincronizar(manual = false) {
  const msg = t => { const m = $('tokMsg'); if (m) m.textContent = t; };
  if (!estado.token || sincronizando) return;
  if (!manual && !estado.pendientes.length) return;
  sincronizando = true;
  const api = `https://api.github.com/repos/${REPO}/contents/escuchados.json`;
  const cab = { Authorization: 'Bearer ' + estado.token, Accept: 'application/vnd.github+json' };
  try {
    for (let intento = 0; intento < 2; intento++) {
      const r = await fetch(api + '?t=' + Date.now(), { headers: cab, cache: 'no-store' });
      if (r.status === 401 || r.status === 403) throw new Error('el token no es válido o no tiene permiso de escritura');
      if (!r.ok) throw new Error('GitHub respondió ' + r.status);
      const f = await r.json();
      let remoto = {};
      try { remoto = JSON.parse(deb64(f.content || '') || '{}'); } catch (e) {}
      let cambios = 0;
      for (const id of estado.pendientes) if (estado.oidos[id] && !remoto[id]) { remoto[id] = estado.oidos[id]; cambios++; }
      // También aprende lo escuchado desde otro dispositivo
      for (const [id, d] of Object.entries(remoto)) if (!estado.oidos[id]) estado.oidos[id] = d;
      if (!cambios) { estado.pendientes = []; break; }
      const put = await fetch(api, { method: 'PUT', headers: { ...cab, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Escuchados ' + hoyLocal(), content: b64(JSON.stringify(remoto, null, 1) + '\n'), sha: f.sha }) });
      if (put.status === 409 || put.status === 422) continue;      // alguien lo cambió a la vez: reintenta
      if (!put.ok) throw new Error('no se pudo guardar (' + put.status + ')');
      estado.pendientes = [];
      break;
    }
    estado.sync = new Date().toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    guardar();
    msg('✓ Conectado. Última sincronización: ' + estado.sync);
  } catch (e) {
    msg('✗ ' + (e.message || 'sin conexión') + (estado.pendientes.length ? ' · se reintentará más tarde' : ''));
  } finally { sincronizando = false; }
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
    const p = x && pista(x, tipo, origen);
    if (p) reproducirCola([p]);
    return;
  }
  const acc = b.dataset.acc;
  if (acc === 'todos-corto' || acc === 'todos-largo') {
    const tipo = acc.endsWith('corto') ? 'corto' : 'largo';
    const orden = [...datos.temas.filter(t => !estado.oidos[t.id]), ...datos.temas.filter(t => estado.oidos[t.id])];
    reproducirCola(orden.map(t => pista(t, tipo, 'tema')).filter(Boolean));
  }
  if (acc === 'aeat-todas') reproducirCola(datos.aeat.map(n => pista(n, 'resumen', 'aeat')).filter(Boolean));
});

const NOMBRE_TIPO = { corto: 'audio corto', largo: 'audio largo', resumen: 'resumen', literal: 'literal' };
function pista(x, tipo, origen) {
  const url = urlDe(x.audios && x.audios[tipo]);
  if (!url) return null;
  return { id: x.id, titulo: x.titulo, tipo, url, marca: origen === 'tema' || origen === 'aeat', clave: `${origen}:${x.id}:${tipo}` };
}

// ---------- Reproductor con cola ----------
let cola = [], pos = -1, marcado = false;

function reproducirCola(lista, inicio = 0) { if (!lista.length) return; cola = lista; cargar(inicio); }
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
// Avanzar: en una lista pasa al siguiente audio; con un audio suelto adelanta 30 s
const avanzar = () => { if (pos < 0) return; if (cola.length > 1 && pos < cola.length - 1) siguiente(); else salto(30); };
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
    const id = cola[pos].id;
    if (!estado.oidos[id]) { estado.oidos[id] = hoyLocal(); estado.pendientes.push(id); guardar(); sincronizar(); }
    if (vista !== 'historico' && vista !== 'ajustes') pintar();
  }
  if ('mediaSession' in navigator && navigator.mediaSession.setPositionState) {
    try { navigator.mediaSession.setPositionState({ duration: audio.duration, position: audio.currentTime, playbackRate: 1 }); } catch (e) {}
  }
});

$('bPlay').addEventListener('click', playPausa);
$('bBack').addEventListener('click', () => salto(-30));
$('bFwd').addEventListener('click', () => salto(30));
$('bNext').addEventListener('click', siguiente);

function marcarActivo() {
  const clave = pos >= 0 ? cola[pos].clave : '';
  document.querySelectorAll('[data-play]').forEach(b => b.classList.toggle('on', b.dataset.play === clave));
}

// ---------- Controles del coche y de la pantalla de bloqueo ----------
function sesionMedia(p) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: p.titulo, artist: 'Actualidad Tributaria · ' + NOMBRE_TIPO[p.tipo],
    artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }]
  });
  const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (e) {} };
  h('play', () => audio.play().catch(() => {}));
  h('pause', () => audio.pause());
  h('nexttrack', avanzar);
  h('previoustrack', () => salto(-30));
  h('seekforward', () => salto(30));
  h('seekbackward', () => salto(-30));
}
function actualizarEstadoMedia() {
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = audio.paused ? 'paused' : 'playing';
}

// ---------- Mantener la pantalla encendida mientras está abierta ----------
async function pantalla() { try { if ('wakeLock' in navigator && !document.hidden) await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { pantalla(); if (!document.hidden) sincronizar(); });
pantalla();

// ---------- Arranque ----------
pintar();
fetch('data.json?t=' + Date.now(), { cache: 'no-store' })
  .then(r => r.json())
  .then(d => {
    datos = { temas: [], aeat: [], historico: [], ...d };
    datos.aeat.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
    pintar();
  })
  .catch(() => { datos = { temas: [], aeat: [], historico: [], generado: null, error: true }; pintar(); });
sincronizar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
