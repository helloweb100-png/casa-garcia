/* ==========================================================
   Casa García — "Barniz vivo"
   Un solo número de WhatsApp (constante). Si queda vacío, los botones
   y el envío del formulario se ocultan solos.
   ========================================================== */
const WHATSAPP = "529212356104";

(() => {
  "use strict";
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const safe = (fn) => { try { fn(); } catch (e) { console.warn("[casa-garcia]", e); } };
  const waUrl = (msg) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

  root.classList.add("js-ok");

  /* ---------- WhatsApp: enlaces con la constante ---------- */
  safe(() => {
    if (!WHATSAPP) {
      $$("[data-wa]").forEach((a) => a.classList.add("sin-wa"));
      const b = $("#form-enviar"); if (b) b.classList.add("sin-wa");
      return;
    }
    $$("a[data-wa]").forEach((a) => {
      a.href = waUrl(a.dataset.wa);
      a.target = "_blank";
      a.rel = "noopener";
    });
    $$("[data-tel]").forEach((a) => { a.href = "tel:+" + WHATSAPP; });
  });

  /* ---------- Cargador ---------- */
  safe(() => {
    const c = $("#cargador");
    if (!c) { root.classList.add("listo"); return; }
    const num = $("#carga-num");
    const dur = reduce ? 400 : 1600;
    const t0 = performance.now();
    let abierto = false;
    const abrir = () => {
      if (abierto) return; abierto = true;
      c.classList.add("abierto");
      heroEntrada();
      setTimeout(() => c.remove(), reduce ? 100 : 750);
    };
    const paso = (now) => {
      const p = clamp((now - t0) / dur);
      num.textContent = String(Math.round(p * 100)).padStart(3, "0");
      if (p < 1) requestAnimationFrame(paso); else abrir();
    };
    requestAnimationFrame(paso);
    setTimeout(abrir, 2000);
  });

  function heroEntrada() {
    const h1 = $(".hero h1");
    if (window.anime && h1 && !reduce) {
      try {
        h1.classList.add("con-anime");
        window.anime({ targets: ".hero h1 .w > span", translateY: ["112%", "0%"], duration: 1100, easing: "easeOutExpo", delay: window.anime.stagger(70, { start: 150 }) });
      } catch (e) { h1.classList.remove("con-anime"); }
    }
    root.classList.add("listo");
  }

  /* ---------- Revelado (IO + respaldo por geometría) ---------- */
  const pendientes = new Set();
  function contar(el) {
    const n = parseInt(el.dataset.count, 10); if (isNaN(n)) return;
    if (reduce) { el.textContent = n; return; }
    const t0 = performance.now(), d = 1200;
    const f = (now) => { const p = clamp((now - t0) / d); el.textContent = Math.round(ease(p) * n); if (p < 1) requestAnimationFrame(f); };
    el.textContent = "0"; requestAnimationFrame(f);
  }
  function revelar(el) {
    if (!pendientes.has(el)) return;
    pendientes.delete(el);
    el.classList.add("visto");
    $$("[data-count]", el).forEach(contar);
    if (el.matches && el.matches("[data-count]")) contar(el);
  }
  function revelarGeometria() {
    pendientes.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * 0.94 && r.bottom > 0) revelar(el);
    });
  }
  safe(() => {
    $$("[data-reveal]").forEach((el) => pendientes.add(el));
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { revelar(e.target); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      pendientes.forEach((el) => io.observe(el));
    }
    setTimeout(revelarGeometria, 2000);
    setTimeout(revelarGeometria, 4500);
  });

  /* ---------- Menú móvil ---------- */
  safe(() => {
    const b = $("#burger"), m = $("#menu");
    const cerrar = () => { m.classList.remove("abierto"); b.setAttribute("aria-expanded", "false"); m.setAttribute("aria-hidden", "true"); root.style.overflow = ""; };
    b.addEventListener("click", () => {
      const abre = !m.classList.contains("abierto");
      m.classList.toggle("abierto", abre);
      b.setAttribute("aria-expanded", String(abre));
      m.setAttribute("aria-hidden", String(!abre));
      root.style.overflow = abre ? "hidden" : "";
      if (abre) $("#hdr").classList.remove("oculto");
    });
    $$("a", m).forEach((a) => a.addEventListener("click", cerrar));
    addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(); });
    addEventListener("resize", () => { if (innerWidth >= 1024) cerrar(); });
  });

  /* ---------- Botones magnéticos ---------- */
  safe(() => {
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches || reduce) return;
    $$(".magn").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty("--tx", ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px");
        b.style.setProperty("--ty", ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + "px");
      });
      b.addEventListener("pointerleave", () => { b.style.setProperty("--tx", "0px"); b.style.setProperty("--ty", "0px"); });
    });
  });

  /* ---------- Canvas de veta ---------- */
  function crearVeta(canvas, opt) {
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const N = opt.lineas, M = opt.motas, sigue = !!opt.sigue, alfa = opt.alfa || 1;
    let W = 0, H = 0, dpr = 1, visible = true, raf = 0;
    const amp = [], fase = [];
    for (let i = 0; i < N; i++) { amp.push(8 + 12 * (0.5 + 0.5 * Math.sin(i * 1.7))); fase.push(i * 0.15); }
    const knots = [{ ph: 0, sg: 0.16 }, { ph: 2.4, sg: 0.2 }];
    const ptr = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const motas = [];
    for (let i = 0; i < M; i++) motas.push({ x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 1.6, v: 0.00003 + Math.random() * 0.00006, ph: Math.random() * 6.28 });
    const colores = ["217,119,43", "155,44,22", "244,185,40"];
    const alfas = [0.06 * alfa, 0.16 * alfa];

    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce || !visible) dibujar(2.5);
    }
    function dibujar(ts) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
      ctx.lineWidth = 1;
      const kp = knots.map((k) => ({ x: (0.5 + 0.34 * Math.sin(ts * 0.11 + k.ph)) * W, y: (0.5 + 0.3 * Math.cos(ts * 0.08 + k.ph * 1.3)) * H, s: k.sg * Math.max(W * 0.5, H) }));
      if (sigue) kp.push({ x: ptr.x * W, y: ptr.y * H, s: 0.13 * Math.max(W * 0.5, H) });
      const step = Math.max(10, W / 70);
      for (let g = 0; g < 6; g++) {
        ctx.beginPath();
        for (let i = g; i < N; i += 6) {
          const y0 = H * (i + 0.5) / N;
          for (let x = -10; x <= W + 10; x += step) {
            let y = y0 + amp[i] * Math.sin(x * 0.006 + ts * 0.5 + fase[i]) + 7 * Math.sin(x * 0.013 - ts * 0.6);
            for (let k = 0; k < kp.length; k++) {
              const dx = x - kp[k].x, dy = kp[k].y - y0, s2 = 2 * kp[k].s * kp[k].s;
              y += dy * 0.38 * Math.exp(-(dx * dx) / s2) * Math.exp(-(dy * dy) / s2);
            }
            if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = `rgba(${colores[g % 3]},${alfas[g < 3 ? 0 : 1].toFixed(3)})`;
        ctx.stroke();
      }
      if (M) {
        ctx.globalCompositeOperation = "lighter";
        for (const m of motas) {
          m.y -= m.v * 16; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
          const px = (m.x + 0.02 * Math.sin(ts * 0.8 + m.ph)) * W, py = m.y * H;
          ctx.fillStyle = "rgba(244,185,40,.5)";
          ctx.beginPath(); ctx.arc(px, py, m.r, 0, 6.283); ctx.fill();
        }
      }
    }
    function bucle(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      ptr.x = lerp(ptr.x, ptr.tx, 0.08); ptr.y = lerp(ptr.y, ptr.ty, 0.08);
      dibujar(now / 1000);
      raf = requestAnimationFrame(bucle);
    }
    function arrancar() { if (!reduce && !raf && visible && !document.hidden) raf = requestAnimationFrame(bucle); }
    medir();
    if ("ResizeObserver" in window) new ResizeObserver(medir).observe(canvas); else addEventListener("resize", medir);
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) { if (reduce) dibujar(2.5); arrancar(); } }, { threshold: 0 }).observe(canvas);
    document.addEventListener("visibilitychange", arrancar);
    if (sigue) addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      ptr.tx = clamp((e.clientX - r.left) / r.width); ptr.ty = clamp((e.clientY - r.top) / r.height);
    }, { passive: true });
    if (reduce) dibujar(2.5); else arrancar();
  }
  safe(() => crearVeta($("#veta"), { lineas: 110, motas: innerWidth < 640 ? 16 : 40, sigue: true }));
  safe(() => crearVeta($("#veta2"), { lineas: 46, motas: 0, alfa: 0.7 }));

  /* ---------- Escaparate 3D del hero ---------- */
  safe(() => {
    const vit = $("#vitrina"), esc = $("#v-esc");
    if (!vit || !esc) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, ultimo = 0, vis = true;
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; ultimo = performance.now();
    }, { passive: true });
    addEventListener("deviceorientation", (e) => {
      if (e.gamma == null) return;
      tx = clamp(e.gamma / 30, -1, 1); ty = clamp(((e.beta || 45) - 45) / 30, -1, 1); ultimo = performance.now();
    }, { passive: true });
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: 0 }).observe(vit);
    const f = (now) => {
      requestAnimationFrame(f);
      if (!vis || document.hidden) return;
      if (now - ultimo > 3500) { tx = Math.sin(now / 2600); ty = Math.cos(now / 3400) * 0.5; }
      cx = lerp(cx, tx, 0.06); cy = lerp(cy, ty, 0.06);
      esc.style.setProperty("--ry", (cx * 8).toFixed(2) + "deg");
      esc.style.setProperty("--rx", (-cy * 8).toFixed(2) + "deg");
      esc.style.setProperty("--mx", cx.toFixed(3));
      esc.style.setProperty("--my", cy.toFixed(3));
    };
    if (!reduce) requestAnimationFrame(f);
  });

  /* ---------- Manifiesto: palabras ---------- */
  let palabras = [];
  safe(() => {
    const p = $("#manif"); if (!p) return;
    const out = [];
    const trocear = (nodo, padre) => {
      const txt = nodo.textContent;
      const frag = document.createDocumentFragment();
      txt.split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(t)); return; }
        const s = document.createElement("span"); s.className = "mw"; s.textContent = t; frag.appendChild(s); out.push(s);
      });
      padre.replaceChild(frag, nodo);
    };
    Array.from(p.childNodes).forEach((n) => {
      if (n.nodeType === 3) trocear(n, p);
      else if (n.classList && n.classList.contains("pildora")) { n.classList.add("mw"); out.push(n); }
      else if (n.nodeType === 1) Array.from(n.childNodes).forEach((c) => { if (c.nodeType === 3) trocear(c, n); });
    });
    palabras = out;
  });

  /* ---------- Oficio, recorrido, mapa, pedir, galería, pie ---------- */
  const hdr = $("#hdr"), prog = $("#prog");
  const oficio = $("#oficio"), zoomCaja = $("#zoom-caja");
  const rec = $("#recorrido"), pista = $("#pista"), recFill = $("#rec-fill"), recCont = $("#rec-cont");
  const mapa = $("#mapa");
  const rutas = $$(".ruta-activa");
  const largos = rutas.map((r) => { try { return r.getTotalLength(); } catch (e) { return 0; } });
  const paso = $$("#ped-pasos .paso");
  const gal = $("#gal"), galCols = $$(".gal-col");
  const pieGig = $("#pie-gig");
  let modoH = false, recDist = 0, lastY = scrollY;

  function medirRec() {
    if (!rec || !pista) return;
    const quiere = innerWidth >= 1024;
    if (quiere) {
      rec.classList.add("modo-h");
      recDist = Math.max(0, pista.scrollWidth - innerWidth);
      rec.style.height = (recDist + innerHeight) + "px";
    } else {
      rec.classList.remove("modo-h"); rec.style.height = ""; pista.style.removeProperty("--tx");
      $$(".panel", pista).forEach((p) => p.style.removeProperty("--px"));
    }
    modoH = quiere;
  }
  function actualizarContRec(ratio) {
    if (!recFill) return;
    recFill.style.setProperty("--rp", clamp(ratio).toFixed(4));
    const i = Math.min(3, Math.floor(clamp(ratio) * 5));
    recCont.textContent = "0" + (i + 1) + " / 04";
  }
  safe(() => {
    if (pista) pista.addEventListener("scroll", () => {
      if (modoH) return;
      const m = pista.scrollWidth - pista.clientWidth;
      actualizarContRec(m > 0 ? pista.scrollLeft / m : 0);
    }, { passive: true });
  });

  function tick() {
    const vh = innerHeight, y = scrollY;
    safe(() => {
      const max = document.documentElement.scrollHeight - vh;
      prog.style.setProperty("--sp", (max > 0 ? clamp(y / max) : 0).toFixed(4));
      hdr.classList.toggle("vidrio", y > 40);
      const menuAbierto = $("#menu").classList.contains("abierto");
      if (!menuAbierto) {
        if (y > lastY + 4 && y > 300) hdr.classList.add("oculto");
        else if (y < lastY - 4 || y < 300) hdr.classList.remove("oculto");
      }
      lastY = y;
    });
    safe(() => {
      if (!palabras.length) return;
      const r = $("#manif").getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) { if (r.top > vh) return; }
      const p = clamp((vh * 0.85 - r.top) / (vh * 0.5 + r.height));
      const n = palabras.length;
      palabras.forEach((w, i) => { w.style.opacity = reduce ? 1 : (0.16 + 0.84 * clamp((p * (n + 3) - i) / 3)).toFixed(3); });
    });
    safe(() => {
      if (!oficio) return;
      const r = oficio.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const total = r.height - vh;
      const p = clamp(-r.top / total);
      const pz = reduce ? 1 : ease(clamp(p / 0.75));
      zoomCaja.style.setProperty("--p", pz.toFixed(4));
      oficio.classList.toggle("puntos-on", pz > 0.7);
    });
    safe(() => {
      if (!rec) return;
      const r = rec.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      if (modoH) {
        const p = clamp(-r.top / Math.max(1, r.height - vh));
        pista.style.setProperty("--tx", (-p * recDist).toFixed(1) + "px");
        $$(".panel", pista).forEach((pn) => {
          const b = pn.getBoundingClientRect();
          const c = (b.left + b.width / 2 - innerWidth / 2) / innerWidth;
          pn.style.setProperty("--px", reduce ? "0px" : (c * -70).toFixed(1) + "px");
        });
        actualizarContRec(p);
      }
    });
    safe(() => {
      if (!mapa || !largos.length) return;
      const r = mapa.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const p = clamp((vh - r.top) / (vh * 0.75));
      rutas.forEach((ru, i) => {
        const L = largos[i]; if (!L) return;
        const pr = reduce ? 1 : clamp(p * 1.6 - i * 0.3);
        ru.style.strokeDasharray = L;
        ru.style.strokeDashoffset = (L * (1 - pr)).toFixed(1);
      });
    });
    safe(() => {
      if (paso.length < 2) return;
      for (let i = 0; i < paso.length - 1; i++) {
        const next = paso[i + 1];
        const stuck = parseFloat(getComputedStyle(next).top) || 0;
        const d = next.getBoundingClientRect().top - stuck;
        const p = reduce ? 0 : clamp(1 - d / (vh * 0.5));
        paso[i].style.transform = p ? `scale(${(1 - 0.06 * p).toFixed(4)})` : "";
        paso[i].style.opacity = p ? (1 - 0.35 * p).toFixed(3) : "";
      }
    });
    safe(() => {
      if (!gal) return;
      const r = gal.getBoundingClientRect();
      if (r.bottom < -300 || r.top > vh + 300) return;
      const off = r.top + r.height / 2 - vh / 2;
      const on = innerWidth >= 1024 && !reduce;
      galCols.forEach((c) => c.style.setProperty("--py", on ? (off * parseFloat(c.dataset.vel)).toFixed(1) + "px" : "0px"));
    });
    safe(() => {
      if (!pieGig) return;
      const r = pieGig.getBoundingClientRect();
      if (r.top > vh + 100) return;
      const p = reduce ? 1 : clamp((vh - r.top) / (vh * 0.7));
      pieGig.style.setProperty("--f", (p * 100).toFixed(1));
    });
    revelarGeometria();
  }
  let pend = false;
  const pedirTick = () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; tick(); }); } };
  addEventListener("scroll", pedirTick, { passive: true });
  addEventListener("resize", () => { medirRec(); pedirTick(); });
  addEventListener("load", () => { medirRec(); pedirTick(); });
  medirRec(); pedirTick();
  setTimeout(() => { medirRec(); pedirTick(); }, 2000);

  /* ---------- Puntos del oficio (táctil) ---------- */
  safe(() => {
    $$(".punto").forEach((b) => b.addEventListener("click", () => {
      const on = b.classList.contains("on");
      $$(".punto").forEach((x) => x.classList.remove("on"));
      if (!on) b.classList.add("on");
    }));
  });

  /* ---------- Camión del mapa ---------- */
  safe(() => {
    if (!mapa || !largos.length || reduce) return;
    const cab = $("#camion .cab"), est = $$("#camion .est");
    const dests = $$("#dests .dest");
    let vis = true, activo = -1;
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: 0 }).observe(mapa);
    const f = (now) => {
      requestAnimationFrame(f);
      if (!vis || document.hidden) return;
      const ciclo = 2400, idx = Math.floor(now / ciclo) % rutas.length;
      const t = ease((now % ciclo) / ciclo);
      if (idx !== activo) { activo = idx; dests.forEach((d, i) => d.classList.toggle("on", i === idx)); }
      const L = largos[idx], ru = rutas[idx];
      const pt = ru.getPointAtLength(L * t);
      cab.setAttribute("cx", pt.x); cab.setAttribute("cy", pt.y);
      est.forEach((e, k) => {
        const q = ru.getPointAtLength(L * clamp(t - (est.length - k) * 0.035));
        e.setAttribute("cx", q.x); e.setAttribute("cy", q.y);
        e.setAttribute("opacity", (0.12 + k * 0.1).toFixed(2));
      });
    };
    requestAnimationFrame(f);
  });

  /* ---------- Catálogo ---------- */
  safe(() => {
    const items = $$(".cat-item"), prev = $("#cat-prev");
    if (!items.length) return;
    const desk = matchMedia("(min-width:1024px) and (hover:hover)");
    const img = $("img", prev), use = $("use", prev);
    let px = 0, py = 0, tx = 0, ty = 0, on = false, raf = 0;
    const mover = () => {
      px = lerp(px, tx, 0.16); py = lerp(py, ty, 0.16);
      prev.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
      raf = on ? requestAnimationFrame(mover) : 0;
    };
    items.forEach((li) => {
      const b = $(".cat-fila", li);
      b.addEventListener("pointerenter", (e) => {
        if (!desk.matches || e.pointerType === "touch") return;
        if (b.dataset.img) { prev.classList.remove("ico"); img.src = b.dataset.img; prev.classList.toggle("fix", !!b.dataset.fix); }
        else { prev.classList.add("ico"); use.setAttribute("href", "#" + b.dataset.icon); }
        prev.classList.add("on"); on = true;
        if (!raf) raf = requestAnimationFrame(mover);
      });
      b.addEventListener("pointermove", (e) => {
        if (!desk.matches) return;
        tx = e.clientX + 32 + 320 > innerWidth ? e.clientX - 352 : e.clientX + 32;
        ty = clamp(e.clientY - 200, 10, innerHeight - 410);
        if (!prev.classList.contains("on")) { px = tx; py = ty; }
      });
      b.addEventListener("pointerleave", () => { prev.classList.remove("on"); on = false; });
      b.addEventListener("click", () => {
        if (desk.matches) {
          if (WHATSAPP) window.open(waUrl(b.dataset.wamsg), "_blank", "noopener");
          else document.getElementById("contacto").scrollIntoView({ behavior: "smooth" });
          return;
        }
        const abre = !li.classList.contains("abierto");
        items.forEach((o) => { o.classList.remove("abierto"); $(".cat-fila", o).setAttribute("aria-expanded", "false"); });
        li.classList.toggle("abierto", abre);
        b.setAttribute("aria-expanded", String(abre));
      });
    });
  });

  /* ---------- Lupa del acabado ---------- */
  safe(() => {
    const caja = $("#lupa-caja"), lupa = $("#lupa"); if (!caja || !lupa) return;
    const img = $("img", caja);
    const Z = 2.6;
    let ultimo = -9999, vis = false;
    const pos = (nx, ny) => {
      const w = caja.clientWidth, h = caja.clientHeight, r = lupa.offsetWidth / 2;
      const x = nx * w, y = ny * h;
      lupa.style.left = (x - r) + "px"; lupa.style.top = (y - r) + "px";
      lupa.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
      lupa.style.backgroundSize = `${w * Z}px ${h * Z}px`;
      lupa.style.backgroundPosition = `${-(x * Z - r)}px ${-(y * Z - r)}px`;
    };
    caja.addEventListener("pointermove", (e) => {
      const r = caja.getBoundingClientRect();
      ultimo = performance.now();
      pos(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height));
    });
    caja.addEventListener("pointerdown", () => { ultimo = performance.now(); });
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }, { threshold: 0 }).observe(caja);
    pos(0.5, 0.45);
    const f = (now) => {
      requestAnimationFrame(f);
      if (!vis || document.hidden || reduce) return;
      if (now - ultimo > 3000) {
        const t = now / 1000;
        pos(0.5 + 0.3 * Math.sin(t * 0.7), 0.5 + 0.3 * Math.sin(t * 0.53 + 1));
      }
    };
    requestAnimationFrame(f);
  });

  /* ---------- Dudas animadas ---------- */
  safe(() => {
    $$(".dud-lista details").forEach((d) => {
      const s = $("summary", d);
      s.addEventListener("click", (e) => {
        e.preventDefault();
        if (d.open) {
          d.classList.remove("abierto");
          setTimeout(() => { if (!d.classList.contains("abierto")) d.open = false; }, 460);
        } else {
          d.open = true;
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("abierto")));
        }
      });
    });
  });

  /* ---------- Visor de fotos ---------- */
  safe(() => {
    const v = $("#visor"); if (!v || typeof v.showModal !== "function") return;
    const botones = $$(".gal-b");
    const img = $("#v-img"), cont = $("#v-cont");
    let i = 0;
    const mostrar = (n) => {
      i = (n + botones.length) % botones.length;
      const src = $("img", botones[i]);
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      cont.textContent = String(i + 1).padStart(2, "0") + " / " + String(botones.length).padStart(2, "0");
    };
    botones.forEach((b, n) => b.addEventListener("click", () => { mostrar(n); v.showModal(); }));
    $("#v-cerrar").addEventListener("click", () => v.close());
    $("#v-prev").addEventListener("click", () => mostrar(i - 1));
    $("#v-next").addEventListener("click", () => mostrar(i + 1));
    v.addEventListener("click", (e) => { if (e.target === v) v.close(); });
    v.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") mostrar(i - 1);
      if (e.key === "ArrowRight") mostrar(i + 1);
    });
    let x0 = null;
    v.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    v.addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) mostrar(dx < 0 ? i + 1 : i - 1);
      x0 = null;
    });
  });

  /* ---------- Formulario → WhatsApp ---------- */
  safe(() => {
    const f = $("#form"); if (!f) return;
    const msg = $("#form-msg"), nombre = $("#f-nombre");
    nombre.addEventListener("input", () => { nombre.removeAttribute("aria-invalid"); msg.textContent = ""; });
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const n = nombre.value.trim();
      if (!n) {
        nombre.setAttribute("aria-invalid", "true");
        msg.textContent = "Escribe tu nombre para poder avisarle a Juan Carlos quién eres.";
        nombre.focus(); return;
      }
      if (!WHATSAPP) { msg.textContent = "El envío por WhatsApp no está disponible por ahora."; return; }
      const chips = $$('input[name="busca"]:checked', f).map((c) => c.value).join(", ");
      const ciudad = $("#f-ciudad").value;
      const extra = $("#f-msg").value.trim();
      let texto = `Hola Juan Carlos, soy ${n}. Me interesa: ${chips || "ver opciones de muebles"}.`;
      if (ciudad) texto += ` Mi ciudad: ${ciudad}.`;
      if (extra) texto += ` ${extra}`;
      msg.textContent = "";
      window.open(waUrl(texto), "_blank", "noopener");
    });
  });

  /* ---------- Burbuja del botón flotante ---------- */
  safe(() => {
    const b = $("#burbuja"); if (!b) return;
    setTimeout(() => { b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 7000); }, 6000);
  });
})();
