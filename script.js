/* =========================================================
   CONTEÚDO DO SITE: edite aqui
   ---------------------------------------------------------
   youtubeId = o código depois de "v=" ou de "/shorts/" no link
   ex.: https://www.youtube.com/watch?v=TXuPwBtt7E4  ->  TXuPwBtt7E4
   formato   = "horizontal" (16:9) ou "vertical" (9:16).
               Se deixar em branco, o site tenta descobrir sozinho.
   ========================================================= */
// Cole aqui sua chave da YouTube Data API v3 (vazio = usa o número fixo)
const YOUTUBE_API_KEY = "AIzaSyAmVKRcUtmFUQmvx7H0AMvpflNgmG0mDeg";

const SITE = {
  // Cole aqui o ID do showreel quando subir no YouTube (ex.: "AbC123xYz")
  showreel: { youtubeId: "", formato: "horizontal" },

  trabalhos: [
    {
      youtubeId: "TXuPwBtt7E4",
      formato: "horizontal",
      categoria: "YouTube",
      titulo: "Joguei no Grupo",
      descricao: "Edição de vídeo e construção narrativa.",
      selo: "395 mil views",
    },
    {
      youtubeId: "-RnI60GfhFY",
      formato: "vertical",
      categoria: "Motion · Comercial",
      titulo: "Coffee Aurora",
      descricao: "Comercial de 15s para uma cafeteria fictícia. Animação e motion design autoral.",
    },
    {
      youtubeId: "yq2JzwTzXFk",
      formato: "horizontal",
      categoria: "Motion design",
      titulo: "Experimentos de movimento",
      descricao: "Estudos de ritmo, formas, timing e HUD.",
    },
    {
      youtubeId: "sILHcpatyIY",
      formato: "vertical",
      categoria: "Captação · Edição",
      titulo: "Quadradinhos de chocolate",
      descricao: "Projeto de comida: captação, edição e design.",
    },
  ],

  destaque: {
    youtubeId: "TXuPwBtt7E4",
    formato: "horizontal",
    canal: "Joguei no Grupo",
    titulo: "Casa Joke: a Casa do Y",
    visualizacoes: 395000,
    // Coloque os prints na pasta assets/comentarios e liste os arquivos aqui:
    // ex.: ["assets/comentarios/1.jpg", "assets/comentarios/2.jpg"]
    comentarios: ["assets/comentarios/1.jpg", "assets/comentarios/2.jpg", "assets/comentarios/3.jpg", "assets/comentarios/4.jpg", "assets/comentarios/5.jpg", "assets/comentarios/6.jpg", "assets/comentarios/7.jpg", "assets/comentarios/8.jpg", "assets/comentarios/9.jpg", "assets/comentarios/10.jpg", "assets/comentarios/11.jpg", "assets/comentarios/12.jpg"],
  },
};

/* =========================================================
   Daqui pra baixo é o funcionamento do site
   ========================================================= */
const $ = (s, el = document) => el.querySelector(s);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const thumbFor = (id, formato) =>
  formato === "vertical"
    ? `https://i.ytimg.com/vi/${id}/oardefault.jpg` // thumb vertical em alta (Shorts)
    : `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
const fallbackThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
const playIcon = `<span class="play-btn"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>`;

function withFallback(img, id) {
  img.addEventListener("load", () => {
    // o YouTube devolve uma imagem cinza de 120x90 quando a thumb não existe
    if (img.naturalWidth <= 120 && !img.dataset.fb) { img.dataset.fb = 1; img.src = fallbackThumb(id); }
  });
  img.addEventListener("error", () => { if (!img.dataset.fb) { img.dataset.fb = 1; img.src = fallbackThumb(id); } });
}

// Descobre se o vídeo é vertical (Short) quando "formato" estiver vazio
function detectFormat(id) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.naturalWidth > 120 && img.naturalHeight > img.naturalWidth ? "vertical" : "horizontal");
    img.onerror = () => resolve("horizontal");
    img.src = `https://i.ytimg.com/vi/${id}/oardefault.jpg`;
  });
}

/* ---------- Carrossel ---------- */
async function buildCarousel() {
  const wrap = $("#carousel");
  for (const t of SITE.trabalhos) {
    const formato = t.formato || (await detectFormat(t.youtubeId));
    const card = document.createElement("button");
    card.className = "work";
    card.dataset.format = formato;
    card.dataset.play = "";
    card.dataset.id = t.youtubeId;
    card.dataset.caption = t.titulo;
    card.setAttribute("aria-label", `Assistir: ${t.titulo}`);
    card.innerHTML = `
      <div class="work-thumb">
        <img alt="" loading="lazy" />
        <span class="chip chip-light">${t.categoria || ""}</span>
        ${t.selo ? `<span class="work-badge">${t.selo}</span>` : ""}
        ${playIcon}
      </div>
      <div class="work-meta">
        <h3>${t.titulo}</h3>
        ${t.descricao ? `<p>${t.descricao}</p>` : ""}
      </div>`;
    const img = $("img", card);
    withFallback(img, t.youtubeId);
    img.src = thumbFor(t.youtubeId, formato);
    if (!t.categoria) $(".chip", card).remove();
    wrap.appendChild(card);
  }

  // setas
  const step = () => Math.max(wrap.clientWidth * 0.7, 260);
  const [prev, next] = document.querySelectorAll(".carousel-ctrl .round-btn");
  const update = () => {
    prev.disabled = wrap.scrollLeft < 8;
    next.disabled = wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 8;
  };
  prev.onclick = () => wrap.scrollBy({ left: -step() });
  next.onclick = () => wrap.scrollBy({ left: step() });
  wrap.addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();

  // arrastar com o mouse
  let down = false, startX = 0, startScroll = 0, moved = false;
  wrap.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse") return;
    down = true; moved = false; startX = e.clientX; startScroll = wrap.scrollLeft;
  });
  addEventListener("pointermove", (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 5) { moved = true; wrap.classList.add("is-dragging"); }
    if (moved) wrap.scrollLeft = startScroll - dx;
  });
  addEventListener("pointerup", () => {
    if (!down) return;
    down = false;
    wrap.classList.remove("is-dragging");
    if (moved) wrap.addEventListener("click", (e) => e.stopPropagation(), { capture: true, once: true });
  });
}

/* ---------- Showreel ---------- */
function buildShowreel() {
  const sr = SITE.showreel;
  const btn = $("#showreel");
  if (!sr.youtubeId) { btn.dataset.soon = ""; return; }
  btn.classList.add("has-video");
  btn.dataset.id = sr.youtubeId;
  btn.dataset.format = sr.formato || "horizontal";
  btn.dataset.caption = "Showreel";
  const img = new Image();
  img.alt = "";
  withFallback(img, sr.youtubeId);
  img.src = thumbFor(sr.youtubeId, "horizontal");
  $("#showreelMedia").replaceChildren(img);
}

/* ---------- Destaque ---------- */
function buildFeature() {
  const d = SITE.destaque;
  const btn = $("#featureVideo");
  btn.dataset.id = d.youtubeId;
  btn.dataset.format = d.formato || "horizontal";
  btn.dataset.caption = `${d.titulo} · ${d.canal}`;
  const img = $("#featureThumb");
  withFallback(img, d.youtubeId);
  img.src = thumbFor(d.youtubeId, "horizontal");
  $("#featureTitle").textContent = d.titulo;
  $("#featureChannel").textContent = d.canal;
  $("#featureChannel2").textContent = d.canal;
  const v = $("#featureViews");
  v.dataset.count = Math.round(d.visualizacoes / 1000);
  v.dataset.suffix = " mil";

  // prints de comentários (se vazio, mostra espaços reservados)
  const items = d.comentarios.length
    ? d.comentarios.map((src) => `<button class="comment" data-img="${src}" aria-label="Ampliar comentário"><img src="${src}" alt="Print de comentário do público" loading="lazy"/></button>`)
    : Array.from({ length: 5 }, (_, i) => `<div class="comment placeholder"><span><strong>Print do comentário ${i + 1}</strong>Coloque a imagem em assets/comentarios</span></div>`);
  // duplica a lista para o loop infinito ficar contínuo
  const html = items.join("");
  $("#comments").innerHTML = `<div class="comments-track">${html}${html.replaceAll('class="comment', 'aria-hidden="true" tabindex="-1" class="comment')}</div>`;
}

/* ---------- Modal ---------- */
const modal = $("#modal");
const box = $("#modalBox");
const frame = $("#modalFrame");
let lastFocus = null;

function openModal({ id, format, caption, image }) {
  lastFocus = document.activeElement;
  box.classList.toggle("is-image", !!image);
  box.dataset.format = format || "horizontal";
  if (image) {
    frame.innerHTML = `<img src="${image}" alt="Print de comentário ampliado" />`;
  } else {
    const params = "autoplay=1&rel=0&modestbranding=1&playsinline=1";
    frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?${params}" title="${caption || "Vídeo"}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
  }
  $("#modalCaption").textContent = caption || "";
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
  $(".modal-close").focus();
}
function closeModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  setTimeout(() => (frame.innerHTML = ""), 350); // para o vídeo
  lastFocus?.focus();
}
document.addEventListener("click", (e) => {
  const play = e.target.closest("[data-play]");
  if (play) {
    if (play.dataset.soon !== undefined) {
      play.classList.remove("nudge"); void play.offsetWidth; play.classList.add("nudge");
      return;
    }
    openModal({ id: play.dataset.id, format: play.dataset.format, caption: play.dataset.caption });
    return;
  }
  const shot = e.target.closest("[data-img]");
  if (shot) return openModal({ image: shot.dataset.img, caption: "Comentário do público" });
  if (e.target.closest("[data-close]")) closeModal();
});
addEventListener("keydown", (e) => { if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal(); });

/* ---------- Revelar ao rolar + contadores ---------- */
function countUp(el) {
  const target = +el.dataset.count, suffix = el.dataset.suffix || "";
  if (reduceMotion) { el.textContent = target + suffix; return; }
  const t0 = performance.now(), dur = 1600;
  const tick = (t) => {
    const p = Math.min((t - t0) / dur, 1), eased = 1 - Math.pow(1 - p, 4);
    el.textContent = Math.round(target * eased) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const io = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    const el = en.target;
    el.classList.add("is-visible");
    el.querySelectorAll("[data-count]").forEach(countUp);
    io.unobserve(el);
  });
}, { threshold: 0.15 });

/* ---------- Fundo que reage ao mouse e à rolagem ---------- */
function parallax() {
  if (reduceMotion) return;
  const items = [...document.querySelectorAll(".bg [data-depth]")];
  let mx = 0, my = 0, sy = 0, raf = 0;
  const apply = () => {
    raf = 0;
    items.forEach((el) => {
      const d = +el.dataset.depth;
      el.style.setProperty("--px", `${mx * d}px`);
      el.style.setProperty("--py", `${my * d - sy * d * 0.012}px`);
    });
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(apply); };
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; queue(); }, { passive: true });
  addEventListener("scroll", () => { sy = scrollY; queue(); }, { passive: true });
}

/* ---------- Views do YouTube ---------- */
async function updateViews() {
  if (!YOUTUBE_API_KEY) return;
  const d = SITE.destaque;
  try {
    const url = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${d.youtubeId}&key=${YOUTUBE_API_KEY}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) return;
    const views = Number((await res.json()).items?.[0]?.statistics?.viewCount);
    if (!views) return;
    const mil = Math.floor(views / 1000);
    d.visualizacoes = mil * 1000;
    $(".hero .stat-num[data-count]").dataset.count = mil;
    SITE.trabalhos.filter((t) => t.youtubeId === d.youtubeId && t.selo)
      .forEach((t) => (t.selo = `${mil} mil views`));
  } catch {
    // se a consulta falhar, fica o número fixo
  }
}

/* ---------- Início ---------- */
buildShowreel();
updateViews().then(() => {
  buildFeature();
  buildCarousel();
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
});
parallax();
$("#year").textContent = new Date().getFullYear();
