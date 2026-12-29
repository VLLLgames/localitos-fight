'use strict';
// =====================================================================
//  FINALES DE LA CARRERA: al ganarla, la historia del luchador, como en las recreativas de los 90.
//  Cada final son 3 escenas dibujadas con IA (herramientas/finales_guion.py): cada escena es una
//  lámina de 4 fotogramas (finales/<id>_<n>.webp, 960x640) que se van animando mientras sale el texto.
//  Después: FIN y el desfile de todos los luchadores.
// =====================================================================

const Epilogo = (() => {
  const FW = 480, FH = 320, VH = 204;   // tamaño de cada fotograma y alto de la ventana de la viñeta
  const imgs = {};
  let E = null;

  function carga(id) {
    for (let n = 1; n <= 3; n++) {
      if (imgs[id + n]) continue;
      const im = new Image();
      im.src = (typeof RUTA_FINALES !== 'undefined' ? RUTA_FINALES : 'finales/') + id + '_' + n + '.webp';
      imgs[id + n] = im;
    }
  }
  const lista = im => im && im.complete && im.naturalWidth > 0;
  const escenas = () => (typeof FINALES_DATOS !== 'undefined' && FINALES_DATOS[E.id]) || [];

  function empieza(id) {
    carga(id);
    E = { id, p: PERSONAJES.find(q => q.id === id && !q.monstruo) || PERSONAJES[0], fase: 'intro', n: 0, t: 0, sale: 0, texto: false, temblor: 0, flash: 0 };
    Musica.toca('final');
  }

  // ---- tiempos de una escena ----
  const INI_TEXTO = 26, VEL = 1.25;
  const letras = s => (E.texto ? 9999 : Math.max(0, Math.floor((E.t - INI_TEXTO) / VEL)));
  const finTexto = s => INI_TEXTO + s.txt.length * VEL;
  const duracion = s => Math.max(430, finTexto(s) + 170);
  const inicioFotograma = (s, k) => Math.round(k * duracion(s) * 0.21);
  function fotogramaEn(s, t) { let k = 0; while (k < 3 && t >= inicioFotograma(s, k + 1)) k++; return k; }

  function pasa(fase) { E.fase = fase; E.t = 0; E.texto = false; }
  function siguiente() {   // con un fundido a negro
    if (E.sale) return;
    E.sale = 18;
  }
  function trasFundido() {
    if (E.fase === 'intro') { pasa('escena'); E.n = 0; if (!escenas().length) pasa('fin'); }
    else if (E.fase === 'escena') { if (++E.n >= escenas().length) pasa('fin'); else pasa('escena'); }
    else if (E.fase === 'fin') pasa('reparto');
    else if (E.fase === 'reparto') { E = null; return true; }
    return false;
  }

  // devuelve true cuando se ha terminado todo (vuelta al título)
  function paso(ok, salir) {
    if (!E) return true;
    if (salir) { E = null; return true; }
    if (E.sale) { if (--E.sale === 0) return trasFundido(); return false; }
    E.t++;
    if (E.temblor > 0) E.temblor--;
    if (E.flash > 0) E.flash--;
    switch (E.fase) {
      case 'intro':
        if (E.t === 20) SONIDO.campana();
        if (E.t > 200 || (ok && E.t > 30)) siguiente();
        break;
      case 'escena': {
        const s = escenas()[E.n];
        // sonido y efecto al entrar cada fotograma
        for (let k = 0; k < 4; k++) if (E.t === inicioFotograma(s, k) + 1) {
          const son = (s.son || [])[k];
          if (son && SONIDO[son]) SONIDO[son]();
          if (son === 'boom' || son === 'fuerte') { E.temblor = son === 'boom' ? 18 : 9; E.flash = son === 'boom' ? 8 : 0; }
        }
        // el texto se escribe letra a letra con un pitido
        const c = letras(s);
        if (!E.texto && c > 0 && c <= s.txt.length && E.t % 3 === 0 && s.txt[c - 1] !== ' ') tono(1100 + (c % 3) * 90, 1000, 0.025, 'square', 0.025);
        if (ok) { if (c < s.txt.length) E.texto = true; else siguiente(); }
        if (E.t >= duracion(s)) siguiente();
        break;
      }
      case 'fin':
        if (E.t === 30) SONIDO.boom();
        if (E.t === 30) E.temblor = 14;
        if (E.t > 330 || (ok && E.t > 50)) siguiente();
        break;
      case 'reparto':
        if (E.t > desfile().length * ESPACIO + 420 || (ok && E.t > 40)) siguiente();
        break;
    }
    return false;
  }

  // ---------------------------------------------------------------
  //  Dibujo
  // ---------------------------------------------------------------
  function rayos(g, cx, cy, t, c1, c2, n = 16) {
    rect(g, 0, 0, ANCHO, ALTO, c1);
    g.fillStyle = c2;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + t * 0.004;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 700, cy + Math.sin(a) * 700); g.lineTo(cx + Math.cos(a + Math.PI / n) * 700, cy + Math.sin(a + Math.PI / n) * 700); g.closePath(); g.fill();
    }
  }
  const color = (tema, k) => (DEGRADADO[tema] || DEGRADADO.oro)[k];

  function dibujaIntro(g) {
    const t = E.t, p = E.p;
    rayos(g, ANCHO / 2, ALTO / 2 + 20, t, '#0c0c1c', 'rgba(255,255,255,.05)', 20);
    // franja con el color del luchador
    const k = Math.min(1, t / 22);
    rect(g, 0, 150, ANCHO * k, 64, color(p.tema, 5)); rect(g, 0, 150, ANCHO * k, 3, color(p.tema, 1)); rect(g, 0, 211, ANCHO * k, 3, color(p.tema, 1));
    const r = retrato(p, 'grande');
    const x = Math.round(-r.width + (40 + r.width) * Math.min(1, t / 26));
    g.drawImage(r, x, 214 - r.height);
    if (t > 26) {
      escribe(g, 'EL FINAL DE', 300, 40, { esc: 2, col: '#ffffff', alinea: 'centro', sombra: true });
      const e = Math.max(4, 12 - Math.floor((t - 26) / 2)), tam = Math.min(e, Math.floor(280 / anchoTexto(p.nombre, 1)));
      escribe(g, p.nombre, 300, 100 - tam * 2, { esc: tam, col: DEGRADADO[p.tema] || DEGRADADO.oro, alinea: 'centro', sombra: true });
      escribe(g, p.apodo, 300, 172, { esc: 2, col: '#ffffff', alinea: 'centro', sombra: true });
    }
    if (t > 60 && t % 60 < 40) escribe(g, PULSA(), ANCHO / 2, 252, { col: '#9be564', alinea: 'centro' });
  }

  function dibujaFotograma(g, im, k, tf, alfa) {
    // pequeño zoom y desplazamiento lento dentro de cada fotograma (como una cámara)
    const z = 1 + Math.min(1, tf / 240) * 0.05, sw = FW / z, sh = VH / z;
    const sx = (FW - sw) / 2 + (k % 2 ? -1 : 1) * Math.min(1, tf / 240) * 6, sy = (FH - sh) / 2 - 6 + Math.min(1, tf / 240) * 8;
    g.globalAlpha = alfa;
    g.drawImage(im, (k % 2) * FW + sx, Math.floor(k / 2) * FH + sy, sw, sh, 0, 0, ANCHO, VH);
    g.globalAlpha = 1;
  }

  function dibujaEscena(g) {
    const s = escenas()[E.n], im = imgs[E.id + (E.n + 1)], t = E.t;
    rect(g, 0, 0, ANCHO, ALTO, '#000000');
    g.save();
    g.beginPath(); g.rect(0, 0, ANCHO, VH); g.clip();
    if (E.temblor > 0) g.translate(Math.round((Math.random() - 0.5) * E.temblor * 0.7), Math.round((Math.random() - 0.5) * E.temblor * 0.5));
    if (lista(im)) {
      g.imageSmoothingEnabled = true;
      const k = fotogramaEn(s, t), t0 = inicioFotograma(s, k);
      if (k > 0 && t - t0 < 8) dibujaFotograma(g, im, k - 1, t - inicioFotograma(s, k - 1), 1);   // fundido corto entre fotogramas
      dibujaFotograma(g, im, k, t - t0, k > 0 && t - t0 < 8 ? (t - t0) / 8 : 1);
      g.imageSmoothingEnabled = false;
    } else {   // si falta la lámina, el retrato del luchador
      rayos(g, ANCHO / 2, VH / 2, t, '#141428', 'rgba(255,255,255,.06)');
      const r = retrato(E.p, 'grande'); g.drawImage(r, Math.round(ANCHO / 2 - r.width / 2), VH - r.height);
    }
    if (E.flash > 0) { g.fillStyle = `rgba(255,255,255,${E.flash / 8})`; g.fillRect(0, 0, ANCHO, VH); }
    g.restore();
    // marco y caja del texto
    rect(g, 0, VH, ANCHO, 2, color(E.p.tema, 2)); rect(g, 0, VH + 2, ANCHO, 1, color(E.p.tema, 5));
    const lineas = parte(s.txt, 456);
    let quedan = letras(s);
    lineas.forEach((l, i) => {
      if (quedan <= 0) return;
      escribe(g, l.slice(0, quedan), 12, VH + 11 + i * 13, { col: '#ffffff' });
      quedan -= l.length + 1;
    });
    if (letras(s) >= s.txt.length && t % 40 < 26) escribe(g, '▶', ANCHO - 14, ALTO - 12, { col: color(E.p.tema, 2) });
    for (let i = 0; i < escenas().length; i++) rect(g, 10 + i * 8, ALTO - 8, 5, 3, i <= E.n ? color(E.p.tema, 2) : '#3a3a5a');
    if (t < 16) { g.fillStyle = `rgba(0,0,0,${1 - t / 16})`; g.fillRect(0, 0, ANCHO, ALTO); }
  }

  function dibujaFin(g) {
    const t = E.t, p = E.p;
    rayos(g, ANCHO / 2, 200, t * 2, color(p.tema, 6), color(p.tema, 5), 18);
    g.save();
    if (E.temblor > 0) g.translate(Math.round((Math.random() - 0.5) * E.temblor), 0);
    // el ganador, grande, celebrando
    const spr = sprite(p, 'gana', Math.floor(t / 14) % 2), k = 1.5;
    g.save(); g.translate(ANCHO / 2, 262); g.scale(k, k); g.drawImage(spr, -SPR_OX, -SPR_OY); g.restore();
    if (t >= 30) {
      const e = Math.max(7, 20 - (t - 30));
      escribe(g, 'FIN', ANCHO / 2, 16 - (e - 7), { esc: e, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
    }
    g.restore();
    if (t > 50) {
      rect(g, 0, 226, ANCHO, 22, 'rgba(10,8,30,.8)');
      escribe(g, `¡${p.nombre} HA COMPLETADO LA HISTORIA!`, ANCHO / 2, 232, { col: '#ffffff', alinea: 'centro', sombra: true });
    }
    if (t > 70 && t % 60 < 40) escribe(g, PULSA(), ANCHO / 2, 256, { col: '#9be564', alinea: 'centro' });
    for (let i = 0; i < 40; i++) {   // confeti
      const x = (i * 97 + Math.sin(t * 0.03 + i) * 14 + 480) % 480, y = (i * 53 + t * (1 + i % 3 * 0.5)) % 290 - 20;
      rect(g, x, y, 3, 2, ['#ffd23f', '#ff5aa8', '#4ad0ff', '#8fe36a', '#ffffff'][i % 5]);
    }
    if (t < 16) { g.fillStyle = `rgba(0,0,0,${1 - t / 16})`; g.fillRect(0, 0, ANCHO, ALTO); }
  }

  // desfile final: todos los luchadores cruzan la pantalla con su nombre
  const ESPACIO = 46;
  const desfile = () => PERSONAJES.filter(q => !q.oculto && !q.monstruo);
  function dibujaReparto(g) {
    const t = E.t, lista = desfile();
    rect(g, 0, 0, ANCHO, ALTO, '#07071a');
    for (let i = 0; i < 70; i++) {   // estrellas
      const x = (i * 131) % ANCHO, y = (i * 71) % 190;
      rect(g, x, y, 1, 1, (t + i * 13) % 50 < 38 ? '#ffffff' : '#5a5a8a');
    }
    rect(g, 0, 236, ANCHO, 34, '#1a1a36'); rect(g, 0, 236, ANCHO, 2, '#3a3a6a');
    escribe(g, 'LOS LUCHADORES', ANCHO / 2, 14, { esc: 2, col: DEGRADADO.oro, alinea: 'centro', sombra: true });
    lista.forEach((q, i) => {
      const x = ANCHO + 60 - (t - i * ESPACIO) * 1.7;
      if (x < -80 || x > ANCHO + 80) return;
      const spr = sprite(q, 'anda', Math.floor((t + i * 3) / 5) % 8), k = 0.8;
      g.save(); g.translate(Math.round(x), 238); g.scale(-k, k); g.drawImage(spr, -SPR_OX, -SPR_OY); g.restore();
      escribe(g, q.nombre, Math.round(x), 104 + (i % 2) * 12, { col: DEGRADADO[q.tema] || DEGRADADO.oro, alinea: 'centro', sombra: true });
    });
    const tf = t - lista.length * ESPACIO - 90;
    if (tf > 0) {
      const a = Math.min(1, tf / 40);
      g.globalAlpha = a;
      escribe(g, 'GRACIAS POR JUGAR', ANCHO / 2, 70, { esc: 3, col: DEGRADADO.fuego, alinea: 'centro', sombra: true });
      escribe(g, 'LOCALITO\'S FIGHT · VLLLGAMES', ANCHO / 2, 110, { col: '#ffffff', alinea: 'centro', sombra: true });
      g.globalAlpha = 1;
    }
    if (t < 16) { g.fillStyle = `rgba(0,0,0,${1 - t / 16})`; g.fillRect(0, 0, ANCHO, ALTO); }
  }

  function dibuja(g) {
    if (!E) return;
    g.imageSmoothingEnabled = false;
    if (E.fase === 'intro') dibujaIntro(g);
    else if (E.fase === 'escena') dibujaEscena(g);
    else if (E.fase === 'fin') dibujaFin(g);
    else dibujaReparto(g);
    if (E.sale) { g.fillStyle = `rgba(0,0,0,${1 - E.sale / 18})`; g.fillRect(0, 0, ANCHO, ALTO); }
  }

  return { empieza, paso, dibuja, carga, get activo() { return !!E; } };
})();
