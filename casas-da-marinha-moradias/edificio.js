/* edificio.js — o edifício por fora, a rodar, com todas as frações clicáveis (landing).
   Precisa de window.PREDIO (predio.js: n, w, h, ids {fração: índice}, best {índice: fotograma}),
   das imagens f/predio/NNN.webp (fotografia) e f/predio_ids/NNN.png (máscara: valor = índice da fração).
   Liga-se à lista (window.__fr: FR, selB/selP, desenha, abrirFracao). */
(function () {
  const P = window.PREDIO; if (!P) return;
  const box = document.getElementById('ved'), cv = document.getElementById('vc'), g = cv.getContext('2d');
  const tip = document.getElementById('vtip'), N = P.n, W = P.w, H = P.h;
  const LEVE = window.LEVE, base = 'f/';
  const idx2id = {}; Object.entries(P.ids).forEach(([id, k]) => (idx2id[k] = id));
  const FRm = {}; (window.FRACOES || []).forEach((f) => (FRm[f.id] = f));
  const foto = [], masc = [], dados = [];   // Image, Image, Uint8Array (índice por píxel)
  const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const og = ov.getContext('2d');
  const mc = document.createElement('canvas'); mc.width = W; mc.height = H; const mg = mc.getContext('2d', { willReadFrequently: true });
  const nome = (i) => String(i).padStart(3, '0');
  function carregaFoto(i) { if (foto[i]) return; const im = new Image(); im.decoding = 'async'; im.onload = () => pedir(); im.src = `${base}predio/${LEVE ? 'm_' : ''}${nome(i)}.webp`; foto[i] = im; }
  function carregaMasc(i) { if (masc[i]) return; const im = new Image(); im.onload = () => { mg.clearRect(0, 0, W, H); mg.drawImage(im, 0, 0, W, H); const d = mg.getImageData(0, 0, W, H).data, u = new Uint8Array(W * H); for (let p = 0; p < u.length; p++) u[p] = d[p * 4 + 3] > 127 ? d[p * 4] : 0; dados[i] = u; cacheOv = {}; pedir(); }; im.src = `${base}predio_ids/${nome(i)}.png`; masc[i] = im; }
  // primeiro um em cada 4 fotogramas (roda logo), depois o resto
  const ordem = [...Array(N).keys()].sort((a, b) => (a % 4) - (b % 4) || a - b);
  ordem.forEach(carregaFoto); setTimeout(() => ordem.forEach(carregaMasc), 400);

  let pos = 0, alvo = null, vel = 0, arrastar = null, ultimoToque = 0, hover = 0, sel = 0, auto = true, pend = false;
  const DISP = Object.values(FRm).filter((f) => f.v).map((f) => P.ids[f.id]).filter(Boolean);
  let T = { s: 1, ox: 0, oy: 0 };
  function size() { const r = box.getBoundingClientRect(), d = Math.min(LEVE ? 1.5 : 2, devicePixelRatio || 1); cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); pedir(); }
  addEventListener('resize', size);
  function transf() {   // cobre a caixa; no computador o edifício fica centrado na zona livre à esquerda do painel
    const cw = cv.width, ch = cv.height, s = Math.max(cw / W, ch / H) * (box.dataset.zoom ? +box.dataset.zoom : 1);
    const painel = document.getElementById('sel'), d = cv.width / box.getBoundingClientRect().width;
    let cx = cw / 2;
    if (getComputedStyle(box).position === 'absolute' && painel) { const pr = painel.getBoundingClientRect(), br = box.getBoundingClientRect(); cx = Math.max(cw * 0.36, ((pr.left - br.left) / 2) * d); }
    let ox = cx - W * s / 2; ox = Math.min(0, Math.max(cw - W * s, ox)); const oy = (ch - H * s) / 2;
    T = { s, ox, oy };
  }
  function realce(i, k) {   // máscara colorida do fotograma i: k = fração em destaque; frações disponíveis com contorno discreto
    const key = i + ':' + k; if (cacheOv[key]) return cacheOv[key];
    const u = dados[i]; if (!u) return null;
    const img = og.createImageData(W, H), d = img.data;
    for (let p = 0; p < u.length; p++) {
      const v = u[p]; if (!v) continue;
      if (v === k) { const borda = (p % W > 0 && u[p - 1] !== v) || (p % W < W - 1 && u[p + 1] !== v) || u[p - W] !== v || u[p + W] !== v;
        d[p * 4] = 240; d[p * 4 + 1] = 186; d[p * 4 + 2] = 120; d[p * 4 + 3] = borda ? 255 : 150; }
      else if (DISP.includes(v)) { const borda = (p % W > 0 && u[p - 1] !== v) || (p % W < W - 1 && u[p + 1] !== v) || u[p - W] !== v || u[p + W] !== v;
        if (borda) { d[p * 4] = 201; d[p * 4 + 1] = 138; d[p * 4 + 2] = 91; d[p * 4 + 3] = 200; } else { d[p * 4] = 201; d[p * 4 + 1] = 138; d[p * 4 + 2] = 91; d[p * 4 + 3] = 46; } }
    }
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(img, 0, 0);
    if (Object.keys(cacheOv).length > 8) cacheOv = {};
    return (cacheOv[key] = c);
  }
  let cacheOv = {};
  const proximo = (i) => { for (let k = 0; k < N; k++) for (const s of [1, -1]) { const j = ((i + s * k) % N + N) % N; if (foto[j] && foto[j].naturalWidth) return j; } return -1; };
  function desenha() {
    pend = false; transf();
    const p = ((pos % N) + N) % N, a = Math.floor(p), b = (a + 1) % N, t = p - a;
    g.fillStyle = '#0d0c0b'; g.fillRect(0, 0, cv.width, cv.height);
    const ia = foto[a] && foto[a].naturalWidth ? a : proximo(a), ib = foto[b] && foto[b].naturalWidth ? b : ia;
    if (ia < 0) return;
    const dw = W * T.s, dh = H * T.s;
    g.globalAlpha = 1; g.drawImage(foto[ia], T.ox, T.oy, dw, dh);
    if (ib !== ia && t > 0.02) { g.globalAlpha = t; g.drawImage(foto[ib], T.ox, T.oy, dw, dh); }
    const k = hover || sel, ra = realce(ia, k), rb = ib !== ia ? realce(ib, k) : null;
    if (ra) { g.globalAlpha = rb ? 1 - t : 1; g.drawImage(ra, T.ox, T.oy, dw, dh); }
    if (rb && t > 0.02) { g.globalAlpha = t; g.drawImage(rb, T.ox, T.oy, dw, dh); }
    g.globalAlpha = 1;
  }
  function pedir() { if (!pend) { pend = true; requestAnimationFrame(desenha); } }
  let tAnt = performance.now();
  function ciclo(now) {
    const dt = Math.min(0.1, (now - tAnt) / 1000); tAnt = now;
    const visivel = box.getBoundingClientRect().bottom > 0 && !document.getElementById('filme').classList.contains('on') && !document.hidden;
    if (visivel && !arrastar) {
      if (alvo !== null) { let d = ((alvo - pos) % N + N * 1.5) % N - N / 2; const st = Math.sign(d) * Math.min(Math.abs(d), dt * Math.max(3, Math.abs(d) * 4)); pos += st; if (Math.abs(d) < 0.01) { pos = alvo; alvo = null; } pedir(); }
      else if (Math.abs(vel) > 0.05) { pos += vel * dt; vel *= Math.pow(0.04, dt); pedir(); }
      else if (auto && now - ultimoToque > 7000) { pos += dt * 0.45; pedir(); }
    }
    requestAnimationFrame(ciclo);
  }
  requestAnimationFrame(ciclo);
  // rato / toque
  function noPixel(cx, cy) {
    const r = cv.getBoundingClientRect(), d = cv.width / r.width, x = ((cx - r.left) * d - T.ox) / T.s, y = ((cy - r.top) * d - T.oy) / T.s;
    if (x < 0 || y < 0 || x >= W || y >= H) return 0;
    const i = Math.round(((pos % N) + N) % N) % N, u = dados[i]; if (!u) return 0;
    const px = Math.floor(x), py = Math.floor(y);
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const v = u[(py + dy) * W + px + dx]; if (v) return v; }   // tolera 2 px (dedos)
    return 0;
  }
  function mostraTip(k, cx, cy) {
    const id = idx2id[k], f = FRm[id];
    if (!k || !f) { tip.classList.remove('on'); box.style.cursor = arrastar ? 'grabbing' : 'grab'; return; }
    const S = (typeof SITE !== 'undefined' && SITE) || {}, un = S.unidade || 'Fração', fa = (v) => String(v).replace('.', ',');
    tip.innerHTML = `<div class="k">${f.sub || `Edifício ${f.b} · Piso ${f.p}`}</div><b class="serif">${un} ${f.c}</b><span>${f.t} · ${fa(f.a)} m²${f.e ? ' + ' + fa(f.e) + ' m² ' + (S.extLabel || 'ext.') : ''}</span><em>${f.v ? (S.ver || 'Ver fração →') : (f.estado || 'Em preparação')}</em>`;
    const r = box.getBoundingClientRect(); tip.style.left = Math.min(r.width - 230, Math.max(10, cx - r.left + 16)) + 'px'; tip.style.top = Math.max(10, cy - r.top - 90) + 'px';
    tip.classList.toggle('ok', !!f.v); tip.classList.add('on'); box.style.cursor = 'pointer';
  }
  box.addEventListener('pointerdown', (e) => { arrastar = { x: e.clientX, p: pos, t: performance.now(), mov: 0, lx: e.clientX, lt: performance.now() }; alvo = null; vel = 0; ultimoToque = performance.now(); auto = false; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', (e) => {
    if (arrastar) {
      const dx = e.clientX - arrastar.x; arrastar.mov = Math.max(arrastar.mov, Math.abs(dx));
      pos = arrastar.p - dx / box.getBoundingClientRect().width * N * 0.6;
      const now = performance.now(); if (now - arrastar.lt > 16) { vel = -(e.clientX - arrastar.lx) / box.getBoundingClientRect().width * N * 0.6 / ((now - arrastar.lt) / 1000); arrastar.lx = e.clientX; arrastar.lt = now; }
      tip.classList.remove('on'); pedir(); return;
    }
    if (e.pointerType === 'mouse') { const k = noPixel(e.clientX, e.clientY); if (k !== hover) { hover = k; pedir(); } mostraTip(k, e.clientX, e.clientY); }
  });
  box.addEventListener('pointerleave', () => { if (!arrastar) { hover = 0; tip.classList.remove('on'); pedir(); } });
  box.addEventListener('pointerup', (e) => {
    const a = arrastar; arrastar = null; ultimoToque = performance.now(); if (!a) return;
    if (a.mov > 6) return;   // foi um arrasto
    vel = 0; const k = noPixel(e.clientX, e.clientY);
    if (!k) { sel = 0; hover = 0; tip.classList.remove('on'); pedir(); return; }
    const id = idx2id[k], f = FRm[id];
    if (e.pointerType !== 'mouse' && sel !== k) { sel = k; hover = 0; mostraTip(k, e.clientX, e.clientY); pedir(); window.__fr && window.__fr.mostrar(id, false); return; }   // toque: 1.º mostra, 2.º abre
    sel = k; pedir();
    if (f && f.v) window.__fr && window.__fr.abrir(id); else window.__fr && window.__fr.mostrar(id, true);
  });
  // a lista manda destacar (passar por cima / escolher): roda para onde a fração se vê melhor
  window.__edificio = {
    destacar(id, rodar) {
      const k = P.ids[id] || 0; hover = k; if (!k) { pedir(); return; }
      const u = dados[Math.round(((pos % N) + N) % N) % N];
      let vis = 0; if (u) for (let p = 0; p < u.length; p += 3) if (u[p] === k) vis++;
      if (rodar && P.best[k] !== undefined && vis < (P.bestPx[k] || 0) * 0.35 / 3) { alvo = P.best[k]; auto = false; ultimoToque = performance.now(); }
      pedir();
    },
    limpar() { hover = 0; pedir(); },
  };
  size();
})();
