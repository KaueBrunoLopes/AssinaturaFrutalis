// Frutas 3D flutuando no topo do site (three.js r128)
{
const cv = document.getElementById('fx');
if (window.THREE && cv) {
  const T = THREE;
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.outputEncoding = T.sRGBEncoding;
  R.toneMapping = T.ACESFilmicToneMapping;
  R.toneMappingExposure = 0.95;
  const S = new T.Scene();
  const C = new T.PerspectiveCamera(35, 1, 0.1, 100);
  C.position.z = 16;
  if (T.RoomEnvironment) { // reflexos realistas de estúdio
    const pm = new T.PMREMGenerator(R);
    S.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
  }
  S.add(new T.HemisphereLight(0xffffff, 0xcfe8c0, 0.6));
  const key = new T.DirectionalLight(0xfff4e0, 1.3); key.position.set(5, 7, 9); S.add(key);
  const rim = new T.DirectionalLight(0xb6ff8a, 0.8); rim.position.set(-6, -3, -4); S.add(rim);

  const tex = (draw, w = 256, h = 256) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  };
  // material físico com verniz: dá o brilho de fruta suculenta
  const mat = o => new T.MeshPhysicalMaterial(Object.assign({ roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.45 }, o));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const dots = (g, n, r, col, cx, cy, maxR, minR = 0) => {
    g.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, d = minR + Math.sqrt(Math.random()) * (maxR - minR);
      g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, r * 0.65, a, 0, 6.283); g.fill();
    }
  };

  // texturas
  const tStraw = tex((g, w, h) => { // ponta mais clara, corpo vermelho profundo, ombro mais claro
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d2402a'); gr.addColorStop(0.25, '#b80d16'); gr.addColorStop(0.85, '#9e0a12'); gr.addColorStop(1, '#d9573a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,90,70' : '90,0,10'},0.08)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
  });
  const pitFace = (flesh) => tex((g, w) => {
    const c = w / 2;
    g.fillStyle = '#e0157c'; g.fillRect(0, 0, w, w);
    g.fillStyle = flesh; g.beginPath(); g.arc(c, c, c * 0.9, 0, 6.283); g.fill();
    dots(g, 260, 2.4, '#111', c, c, c * 0.84);
  });
  const tPitW = pitFace('#f8f3ee'), tPitR = pitFace('#c2105f');
  const tMelon = tex((g, w) => { g.fillStyle = '#ff4b55'; g.fillRect(0, 0, w, w); dots(g, 5, 7, '#2a1010', w / 2, w / 2, w * 0.35); });
  const tPine = tex((g, w) => {
    g.fillStyle = '#f9e27a'; g.fillRect(0, 0, w, w); g.strokeStyle = '#f2cc3f'; g.lineWidth = 3;
    for (let x = 0; x < w; x += 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 10, w); g.stroke(); }
  });
  const tOrange = tex((g, w) => {
    const c = w / 2; g.fillStyle = '#f08a12'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(c, c, c * 0.92, 0, 6.283); g.fill();
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * 6.283; g.fillStyle = i % 2 ? '#ffa21f' : '#ff9a14';
      g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.84, a + 0.04, a + 6.283 / 10 - 0.04); g.closePath(); g.fill();
    }
    g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(c, c, 10, 0, 6.283); g.fill();
  });
  const tKiwi = tex((g, w) => {
    const c = w / 2; g.fillStyle = '#7a5a2a'; g.fillRect(0, 0, w, w);
    const gr = g.createRadialGradient(c, c, 4, c, c, c * 0.9); gr.addColorStop(0, '#f6f8d8'); gr.addColorStop(0.28, '#b9dd4a'); gr.addColorStop(1, '#6fae1e');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.9, 0, 6.283); g.fill();
    dots(g, 70, 3, '#1d1a0c', c, c, c * 0.42, c * 0.3);
  });
  const tMango = tex((g, w) => { const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#ffc02e'); gr.addColorStop(1, '#ff8a1c'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });

  const green = mat({ color: 0x3e9a2b, roughness: 0.6, side: T.DoubleSide });
  const leafShape = new T.Shape();
  leafShape.moveTo(0, 0); leafShape.quadraticCurveTo(0.55, 0.35, 0, 1.4); leafShape.quadraticCurveTo(-0.55, 0.35, 0, 0);
  const leafGeo = new T.ShapeGeometry(leafShape, 12);

  const B = {
    morango() {
      const g = new T.Group();
      const prof = [[0.02, -1.12], [0.22, -0.98], [0.42, -0.68], [0.6, -0.3], [0.72, 0.08], [0.74, 0.4], [0.6, 0.66], [0.3, 0.8], [0, 0.82]];
      const geo = new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), 48);
      const pos = geo.attributes.position, v3 = new T.Vector3();
      for (let i = 0; i < pos.count; i++) { // superfície levemente irregular
        v3.fromBufferAttribute(pos, i); const a = Math.atan2(v3.z, v3.x), k = 1 + 0.05 * Math.sin(a * 3 + v3.y * 2) + 0.025 * Math.sin(a * 7 - v3.y * 5);
        pos.setXYZ(i, v3.x * k, v3.y, v3.z * k);
      }
      geo.computeVertexNormals();
      g.add(new T.Mesh(geo, mat({ map: tStraw, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 })));
      // aquênios (as "sementes") de verdade, em fileiras desencontradas
      const rAt = y => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const [x0, y0] = prof[i - 1], [x1, y1] = prof[i]; return x0 + (x1 - x0) * (y - y0) / (y1 - y0); } return 0; };
      const sg = new T.SphereGeometry(0.024, 6, 5), sm = mat({ color: 0xc99a2e, roughness: 0.6, clearcoat: 0 });
      for (let row = 0; row < 13; row++) {
        const y = -0.95 + row * 0.13, r = rAt(y), n = Math.max(5, Math.round(r * 22));
        for (let j = 0; j < n; j++) {
          const a = (j + (row % 2) * 0.5) / n * 6.283, k = 1 + 0.05 * Math.sin(a * 3 + y * 2) + 0.025 * Math.sin(a * 7 - y * 5);
          const sd = new T.Mesh(sg, sm); sd.scale.set(1, 1.6, 1); sd.position.set(Math.cos(a) * r * k * 0.99, y, Math.sin(a) * r * k * 0.99); g.add(sd);
        }
      }
      const sep = mat({ color: 0x2f7d1e, roughness: 0.7, clearcoat: 0, side: T.DoubleSide });
      for (let i = 0; i < 9; i++) {
        const l = new T.Mesh(leafGeo, sep); l.scale.set(0.3, 0.48, 0.3);
        l.position.y = 0.76; l.rotation.set(-1.35 + (i % 2) * 0.2, i / 9 * 6.283, 0, 'YXZ'); g.add(l);
      }
      const st = new T.Mesh(new T.CylinderGeometry(0.035, 0.05, 0.3, 8), sep); st.position.y = 0.95; g.add(st);
      return g;
    },
    pitaya(red) {
      const top = mat({ map: red ? tPitR : tPitW, roughness: 0.55 });
      const m = new T.Mesh(new T.CylinderGeometry(1, 1, 0.34, 56), [mat({ color: 0xc0105a, roughness: 0.45 }), top, top]);
      const g = new T.Group(); g.add(m);
      for (let i = 0; i < 8; i++) { // escamas da casca
        const a = i / 8 * 6.283, s = new T.Mesh(leafGeo, mat({ color: i % 2 ? 0x8fd14f : 0xe0157c, side: T.DoubleSide }));
        s.scale.set(0.3, 0.32, 0.3); s.position.set(Math.cos(a) * 0.98, 0, Math.sin(a) * 0.98);
        s.rotation.set(0, -a + Math.PI / 2, -Math.PI / 2 + 0.5); g.add(s);
      }
      return g;
    },
    melancia() { return new T.Mesh(new T.BoxGeometry(1.15, 1, 1.05), mat({ map: tMelon, roughness: 0.5 })); },
    abacaxi() {
      const geo = new T.CylinderGeometry(0.9, 0.9, 0.85, 3); return new T.Mesh(geo, mat({ map: tPine, roughness: 0.55 }));
    },
    manga() { return new T.Mesh(new T.BoxGeometry(0.95, 0.95, 0.95), mat({ map: tMango, roughness: 0.4 })); },
    laranja() {
      const t = mat({ map: tOrange, roughness: 0.5 });
      return new T.Mesh(new T.CylinderGeometry(1, 1, 0.24, 56), [mat({ color: 0xf07c0c }), t, t]);
    },
    kiwi() {
      const t = mat({ map: tKiwi, roughness: 0.55 });
      return new T.Mesh(new T.CylinderGeometry(0.85, 0.85, 0.24, 48), [mat({ color: 0x7a5a2a, roughness: 0.9 }), t, t]);
    },
    cereja() { // a cereja da marca
      const g = new T.Group();
      g.add(new T.Mesh(new T.SphereGeometry(0.55, 40, 30), mat({ color: 0xd4141e, roughness: 0.18 })));
      const curve = new T.CatmullRomCurve3([new T.Vector3(0, 0.45, 0), new T.Vector3(0.1, 0.9, 0), new T.Vector3(0.35, 1.25, 0)]);
      g.add(new T.Mesh(new T.TubeGeometry(curve, 12, 0.035, 6), mat({ color: 0x4a7a1c })));
      const l = new T.Mesh(leafGeo, mat({ color: 0x5fbf2f, roughness: 0.4, side: T.DoubleSide }));
      l.scale.set(0.55, 0.55, 0.55); l.position.set(0.35, 1.22, 0); l.rotation.z = -1.0; g.add(l);
      return g;
    },
    framboesa() {
      const g = new T.Group(), dm = [mat({ color: 0x8f0b27, roughness: 0.35, clearcoat: 0.4, envMapIntensity: 0.25 }), mat({ color: 0x6e071d, roughness: 0.35, clearcoat: 0.4, envMapIntensity: 0.25 }), mat({ color: 0xa8122f, roughness: 0.35, clearcoat: 0.4, envMapIntensity: 0.25 })];
      const sg = new T.SphereGeometry(0.2, 14, 10);
      for (let i = 0; i < 46; i++) { // drupelas sobre uma cúpula alongada
        const v = i / 46, a = i * 2.4, y = -0.75 + v * 1.35, r = Math.sin(Math.min(1, (v * 1.05 + 0.12)) * Math.PI) * 0.62 + 0.08;
        const d = new T.Mesh(sg, dm[i % 3]); d.scale.setScalar(0.9 + Math.random() * 0.2); d.position.set(Math.cos(a) * r, y, Math.sin(a) * r); g.add(d);
      }
      for (let i = 0; i < 5; i++) { const l = new T.Mesh(leafGeo, green); l.scale.setScalar(0.32); l.position.y = 0.62; l.rotation.set(-1.2, i / 5 * 6.283, 0, 'YXZ'); g.add(l); }
      return g;
    },
    folha() { const l = new T.Mesh(leafGeo, mat({ color: 0x6ccf34, roughness: 0.4, side: T.DoubleSide })); const g = new T.Group(); l.position.y = -0.7; g.add(l); return g; }
  };

  // posição em fração da tela (x -1..1, y -1..1), profundidade e escala
  // modelos escaneados de frutas reais (Poly Haven, CC0), carregados do próprio site
  const SCAN = { kiwi: 'food_kiwi_01', limao: 'food_lime_01', siciliano: 'lemon', lichia: 'food_lychee_01', roma: 'food_pomegranate_01', maca: 'food_apple_01', abacate: 'food_avocado_01', pera: 'food_pears_asian_01', gengibre: 'food_ginger_01', batata: 'sweet_potato', cebola: 'yellow_onion' };
  const loader = T.GLTFLoader ? new T.GLTFLoader() : null;
  // folhas reais: recortes de folhas escaneadas, numa superfície levemente curvada
  const tl = new T.TextureLoader(), leafTex = {};
  function folhaReal(n) {
    const t = leafTex[n] || (leafTex[n] = tl.load(`img/${n}.webp`, () => ready && frame(0)));
    t.encoding = T.sRGBEncoding;
    const ratio = n === 'leaf_pachira' ? 2.2 : 1.05;
    const geo = new T.PlaneGeometry(1.5, 1.5 * ratio, 12, 12), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); pos.setZ(i, -0.35 * x * x + 0.12 * Math.sin(y * 2)); }
    geo.computeVertexNormals();
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: t, alphaTest: 0.45, transparent: false, side: T.DoubleSide, roughness: 0.55 }));
    const g = new T.Group(); g.add(m); return g;
  }
  function scan(k) {
    const g = new T.Group();
    if (loader) loader.load(`models/${SCAN[k]}.json`, gl => {
      const m = gl.scene, box = new T.Box3().setFromObject(m), size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
      m.position.sub(c); const w = new T.Group(); w.add(m); w.scale.setScalar(1.9 / Math.max(size.x, size.y, size.z)); g.add(w);
      if (ready) frame(0);
    });
    return g;
  }
  // só frutas reais escaneadas: nada modelado à mão no topo
  // frutas, legumes e folhas reais (scans), nada modelado à mão
  const layout = [
    ['roma', 0.62, 0.3, 1, 1.45], ['maca', 0.36, -0.45, 2.5, 1.1], ['leaf_calathea', 0.88, -0.2, 3, 1.2],
    ['siciliano', 0.82, 0.78, -1, 1.15], ['leaf_pachira', 0.15, 0.82, -3, 1.0], ['batata', 0.95, -0.82, 0, 1.25],
    ['pera', 0.5, -0.9, -1, 1.15], ['gengibre', 0.12, -0.95, -3, 1.1], ['limao', 1.05, 0.25, -2, 1.0],
    ['lichia', 0.7, -0.55, 1, 0.75], ['leaf_calathea2', -0.92, 0.92, -7, 1.1], ['cebola', -1.0, -0.95, -6, 1.0],
    ['kiwi', 0.3, 0.5, -1, 0.95], ['leaf_calathea', 0.98, 0.95, -4, 1.0], ['abacate', -0.55, -1.05, -6, 0.9], ['leaf_pachira', 0.45, 0.98, -5, 0.9], ['cebola', 0.72, 0.02, -3, 0.8]
  ];
  const items = layout.map(([k, x, y, z, s]) => {
    const o = k.startsWith('leaf_') ? folhaReal(k) : SCAN[k] ? scan(k) : k === 'pitayaR' ? B.pitaya(true) : B[k]();
    o.scale.setScalar(s);
    o.rotation.set(rnd(0, 6), rnd(0, 6), rnd(0, 6));
    S.add(o);
    return { o, x, y, z, s, sp: [rnd(-0.4, 0.4), rnd(-0.5, 0.5), rnd(-0.3, 0.3)], ph: rnd(0, 6), amp: rnd(0.15, 0.35) };
  });

  let W = 1, H = 1, vw = 1, vh = 1, mx = 0, my = 0, tx = 0, ty = 0, scrollF = 0;
  const hero = cv.parentElement;
  function size() {
    W = hero.clientWidth; H = hero.clientHeight;
    if (!W || !H) return;
    R.setSize(W, H, false); C.aspect = W / H; C.updateProjectionMatrix();
    vh = 2 * Math.tan(C.fov * Math.PI / 360) * C.position.z; vw = vh * C.aspect;
    const narrow = W < 700;
    items.forEach(it => {
      // em telas estreitas as frutas vão para as bordas, longe do texto
      const x = narrow ? Math.sign(it.x || 1) * (0.55 + Math.abs(it.x) * 0.45) : it.x;
      it.bx = x * vw / 2; it.by = it.y * vh / 2;
      it.o.scale.setScalar(it.s * (narrow ? 0.62 : 1));
    });
    if (ready) frame(0);
  }
  let ready = false;
  const ro = new ResizeObserver(size); ro.observe(hero);
  addEventListener('pointermove', e => { tx = (e.clientX / innerWidth - 0.5); ty = (e.clientY / innerHeight - 0.5); }, { passive: true });
  addEventListener('scroll', () => { scrollF = Math.min(1.5, scrollY / Math.max(1, H)); }, { passive: true });

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let vis = false, last = performance.now(), t = 0;
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; });
  io.observe(hero);
  function frame(dt) {
    t += dt;
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    items.forEach(it => {
      const d = (C.position.z - it.z) / C.position.z;
      it.o.position.set(it.bx * d + mx * (1.2 + it.z * 0.25), it.by * d + Math.sin(t * 0.8 + it.ph) * it.amp - my * (1 + it.z * 0.2) + scrollF * (4 + it.z), it.z);
      it.o.rotation.x += it.sp[0] * dt * (1 + scrollF * 3);
      it.o.rotation.y += it.sp[1] * dt * (1 + scrollF * 3);
      it.o.rotation.z += it.sp[2] * dt;
    });
    R.render(S, C);
  }
  ready = true; size();
  function loop() {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (vis && W > 1 && items[0].bx !== undefined) frame(still ? 0 : dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
}
