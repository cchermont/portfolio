import * as React from "react"
import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { addPropertyControls, ControlType, RenderTarget } from "framer"

/**
 * Portfólio Carlos Chermont: componente de página inteira para o Framer.
 * Arraste para uma página vazia, coloque largura "Fill" (100%) e altura "Fit".
 * Tudo que muda (showreel, vídeos, prints, contatos) fica no painel da direita.
 *
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 1280
 */

type Formato = "horizontal" | "vertical"
type Trabalho = {
    youtubeId: string
    formato: Formato
    categoria?: string
    titulo: string
    descricao?: string
    selo?: string
}
type ImageValue = string | { src?: string; alt?: string } | undefined
type Props = {
    showreelId: string
    anos: number
    trabalhos: Trabalho[]
    destaqueId: string
    destaqueCanal: string
    destaqueTitulo: string
    visualizacoes: number
    comentarios: ImageValue[]
    email: string
    whatsapp: string
    instagram: string
}
type ModalState =
    | { kind: "video"; id: string; format: Formato; caption: string }
    | { kind: "image"; src: string; caption: string }
    | null

const thumbFor = (id: string, formato: Formato) =>
    formato === "vertical"
        ? `https://i.ytimg.com/vi/${id}/oardefault.jpg`
        : `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
const fallbackThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
const fmtViews = (v: number) =>
    v >= 1_000_000
        ? { n: Math.round(v / 100_000) / 10, s: " mi" }
        : { n: Math.round(v / 1000), s: " mil" }
const imgSrc = (c: ImageValue) => (typeof c === "string" ? c : c?.src || "")

/* Thumb do YouTube com troca automática quando a versão em alta não existe */
function Thumb({ id, formato }: { id: string; formato: Formato }) {
    const [src, setSrc] = useState(thumbFor(id, formato))
    useEffect(() => setSrc(thumbFor(id, formato)), [id, formato])
    const fb = () => {
        const f = fallbackThumb(id)
        if (src !== f) setSrc(f)
    }
    return (
        <img
            src={src}
            alt=""
            loading="lazy"
            onError={fb}
            onLoad={(e) => {
                // o YouTube devolve uma imagem cinza 120x90 quando não há thumb
                if ((e.currentTarget as HTMLImageElement).naturalWidth <= 120) fb()
            }}
        />
    )
}

const PlayIcon = ({ big }: { big?: boolean }) => (
    <span className={"cc-play" + (big ? " cc-play-big" : "")}>
        <svg viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
        </svg>
    </span>
)

export default function PortfolioChermont(incoming: Partial<Props>) {
    const props = { ...DEFAULTS, ...incoming } as Props
    const {
        showreelId,
        anos,
        trabalhos,
        destaqueId,
        destaqueCanal,
        destaqueTitulo,
        visualizacoes,
        comentarios,
        email,
        whatsapp,
        instagram,
    } = props

    const isCanvas = RenderTarget.current() === RenderTarget.canvas
    const rootRef = useRef<HTMLDivElement>(null)
    const carRef = useRef<HTMLDivElement>(null)
    const [mounted, setMounted] = useState(false)
    const [modal, setModal] = useState<ModalState>(null)
    const [open, setOpen] = useState(false)
    const [nudge, setNudge] = useState(0)
    const [canPrev, setCanPrev] = useState(false)
    const [canNext, setCanNext] = useState(true)
    const views = fmtViews(visualizacoes)

    useEffect(() => setMounted(true), [])

    /* ---------- Revelar ao rolar + contadores ---------- */
    useEffect(() => {
        const root = rootRef.current
        if (!root) return
        const els = Array.from(root.querySelectorAll<HTMLElement>(".cc-reveal"))
        if (isCanvas || typeof IntersectionObserver === "undefined") {
            els.forEach((el) => el.classList.add("cc-visible"))
            return
        }
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches
        const countUp = (el: HTMLElement) => {
            const target = Number(el.dataset.count)
            const suffix = el.dataset.suffix || ""
            if (reduce || !target) return
            const t0 = performance.now()
            const dur = 1600
            const tick = (t: number) => {
                const p = Math.min((t - t0) / dur, 1)
                const eased = 1 - Math.pow(1 - p, 4)
                const val = target * eased
                el.textContent =
                    (Number.isInteger(target)
                        ? Math.round(val)
                        : val.toFixed(1).replace(".", ",")) + suffix
                if (p < 1) requestAnimationFrame(tick)
            }
            requestAnimationFrame(tick)
        }
        const io = new IntersectionObserver(
            (entries) =>
                entries.forEach((en) => {
                    if (!en.isIntersecting) return
                    const el = en.target as HTMLElement
                    el.classList.add("cc-visible")
                    el.querySelectorAll<HTMLElement>("[data-count]").forEach(countUp)
                    io.unobserve(el)
                }),
            { threshold: 0.15 }
        )
        els.forEach((el) => io.observe(el))
        return () => io.disconnect()
    }, [isCanvas, trabalhos.length])

    /* ---------- Fundo que reage ao mouse e à rolagem ---------- */
    useEffect(() => {
        const root = rootRef.current
        if (!root || isCanvas) return
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const items = Array.from(root.querySelectorAll<HTMLElement>(".cc-bg [data-depth]"))
        let mx = 0, my = 0, sy = 0, raf = 0
        const apply = () => {
            raf = 0
            items.forEach((el) => {
                const d = Number(el.dataset.depth)
                el.style.setProperty("--px", `${mx * d}px`)
                el.style.setProperty("--py", `${my * d - sy * d * 0.012}px`)
            })
        }
        const queue = () => {
            if (!raf) raf = requestAnimationFrame(apply)
        }
        const onMove = (e: PointerEvent) => {
            mx = e.clientX / innerWidth - 0.5
            my = e.clientY / innerHeight - 0.5
            queue()
        }
        const onScroll = () => {
            sy = scrollY
            queue()
        }
        addEventListener("pointermove", onMove, { passive: true })
        addEventListener("scroll", onScroll, { passive: true })
        return () => {
            removeEventListener("pointermove", onMove)
            removeEventListener("scroll", onScroll)
            if (raf) cancelAnimationFrame(raf)
        }
    }, [isCanvas])

    /* ---------- Carrossel: setas + arrastar ---------- */
    const updateArrows = () => {
        const w = carRef.current
        if (!w) return
        setCanPrev(w.scrollLeft > 8)
        setCanNext(w.scrollLeft + w.clientWidth < w.scrollWidth - 8)
    }
    useEffect(() => {
        updateArrows()
        addEventListener("resize", updateArrows)
        return () => removeEventListener("resize", updateArrows)
    }, [trabalhos.length])

    const scrollCar = (dir: number) => {
        const w = carRef.current
        if (w) w.scrollBy({ left: dir * Math.max(w.clientWidth * 0.7, 260), behavior: "smooth" })
    }

    useEffect(() => {
        const wrap = carRef.current
        if (!wrap) return
        let down = false, moved = false, startX = 0, startScroll = 0
        const onDown = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return
            down = true
            moved = false
            startX = e.clientX
            startScroll = wrap.scrollLeft
        }
        const onMove = (e: PointerEvent) => {
            if (!down) return
            const dx = e.clientX - startX
            if (Math.abs(dx) > 5) {
                moved = true
                wrap.classList.add("cc-dragging")
            }
            if (moved) wrap.scrollLeft = startScroll - dx
        }
        const onUp = () => {
            if (!down) return
            down = false
            wrap.classList.remove("cc-dragging")
            if (moved)
                wrap.addEventListener("click", (e) => e.stopPropagation(), {
                    capture: true,
                    once: true,
                })
        }
        wrap.addEventListener("pointerdown", onDown)
        addEventListener("pointermove", onMove)
        addEventListener("pointerup", onUp)
        return () => {
            wrap.removeEventListener("pointerdown", onDown)
            removeEventListener("pointermove", onMove)
            removeEventListener("pointerup", onUp)
        }
    }, [])

    /* ---------- Modal ---------- */
    const openModal = (m: ModalState) => {
        setModal(m)
        requestAnimationFrame(() => setOpen(true))
    }
    const closeModal = () => {
        setOpen(false)
        setTimeout(() => setModal(null), 350) // para o vídeo
    }
    useEffect(() => {
        if (!modal) return
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal()
        addEventListener("keydown", onKey)
        const prev = document.body.style.overflow
        document.body.style.overflow = "hidden"
        return () => {
            removeEventListener("keydown", onKey)
            document.body.style.overflow = prev
        }
    }, [modal])

    const playVideo = (id: string, format: Formato, caption: string) =>
        openModal({ kind: "video", id, format, caption })

    const goTo = (sel: string) => {
        const el = rootRef.current?.querySelector(sel)
        if (!el) return
        const top = el.getBoundingClientRect().top + scrollY - 96
        scrollTo({ top, behavior: "smooth" })
    }

    const commentItems = (comentarios || []).map(imgSrc).filter(Boolean)
    const commentList = commentItems.length ? commentItems : [null, null, null, null, null]

    return (
        <div ref={rootRef} className={"cc-root" + (isCanvas ? " cc-canvas" : "")}>
            <style>{CSS}</style>

            {/* Fundo animado: círculos de contorno */}
            <div className="cc-bg" aria-hidden="true">
                <span className="cc-ring cc-r1" data-depth="18" />
                <span className="cc-ring cc-r2" data-depth="-26" />
                <span className="cc-ring cc-r3" data-depth="12" />
                <span className="cc-ring cc-r4" data-depth="-14" />
                <span className="cc-ring cc-r5" data-depth="30" />
                <span className="cc-ring cc-r6" data-depth="-20" />
                <span className="cc-ring cc-r7" data-depth="16" />
                <span className="cc-dot cc-d1" data-depth="-40" />
                <span className="cc-dot cc-d2" data-depth="36" />
                <span className="cc-dot cc-d3" data-depth="-22" />
                <span className="cc-dot cc-d4" data-depth="28" />
            </div>

            <header className="cc-nav">
                <button className="cc-logo" onClick={() => scrollTo({ top: 0, behavior: "smooth" })}>
                    <span className="cc-logo-mark" />
                    Carlos Chermont
                </button>
                <nav className="cc-nav-links">
                    <button onClick={() => goTo("#cc-trabalhos")}>Trabalhos</button>
                    <button onClick={() => goTo("#cc-destaque")}>Destaque</button>
                    <button onClick={() => goTo("#cc-sobre")}>Sobre</button>
                </nav>
                <button className="cc-btn cc-btn-dark" onClick={() => goTo("#cc-contato")}>
                    <b className="cc-hide-sm">Vamos conversar</b>
                    <b className="cc-show-sm">Contato</b>
                </button>
            </header>

            <main className="cc-main">
                {/* HERO + SHOWREEL */}
                <section className="cc-hero">
                    <div className="cc-hero-text cc-reveal">
                        <p className="cc-eyebrow">Editor de vídeo &amp; Motion Designer</p>
                        <h1>
                            Carlos
                            <br />
                            <span className="cc-accent">Chermont</span>
                        </h1>
                    </div>

                    <button className="cc-card cc-card-lime cc-hero-pitch cc-reveal" onClick={() => goTo("#cc-trabalhos")}>
                        <p className="cc-pitch-title">Edito vídeos que prendem do primeiro ao último frame</p>
                        <p className="cc-pitch-sub">
                            YouTube, marcas e eventos, e às vezes também estou atrás da câmera.
                        </p>
                        <svg className="cc-arrow" viewBox="0 0 40 40" aria-hidden="true">
                            <path d="M8 8 L32 32 M32 14 V32 H14" />
                        </svg>
                    </button>

                    <div className="cc-card cc-card-violet cc-stat cc-stat-a cc-reveal">
                        <span className="cc-stat-num" data-count={views.n} data-suffix={views.s}>
                            {String(views.n).replace(".", ",") + views.s}
                        </span>
                        <span className="cc-stat-label">visualizações no vídeo mais visto</span>
                    </div>
                    <div className="cc-card cc-card-dark cc-stat cc-stat-b cc-reveal">
                        <span className="cc-stat-num" data-count={anos} data-suffix={anos === 1 ? " ano" : " anos"}>
                            {anos + (anos === 1 ? " ano" : " anos")}
                        </span>
                        <span className="cc-stat-label">editando e animando</span>
                    </div>

                    <button
                        className={"cc-card cc-showreel cc-reveal" + (showreelId ? " cc-has-video" : "")}
                        aria-label="Assistir ao showreel"
                        onClick={() =>
                            showreelId
                                ? playVideo(showreelId, "horizontal", "Showreel")
                                : setNudge((n) => n + 1)
                        }
                    >
                        <div className="cc-showreel-media">
                            {showreelId ? (
                                <Thumb id={showreelId} formato="horizontal" />
                            ) : (
                                <div className="cc-showreel-placeholder">
                                    <span className="cc-blob cc-b1" />
                                    <span className="cc-blob cc-b2" />
                                    <span className="cc-blob cc-b3" />
                                </div>
                            )}
                        </div>
                        <div className="cc-showreel-ui">
                            <span className="cc-chip cc-chip-light">Showreel {new Date().getFullYear()}</span>
                            <span key={nudge} className={nudge ? "cc-nudge" : ""}>
                                <PlayIcon big />
                            </span>
                            {!showreelId && <span className="cc-soon">em breve</span>}
                        </div>
                    </button>
                </section>

                {/* faixa em movimento */}
                <div className="cc-marquee" aria-hidden="true">
                    <div className="cc-marquee-track">
                        {[0, 1].map((k) => (
                            <React.Fragment key={k}>
                                {["Motion design", "Edição para YouTube", "Animação 2D", "Comerciais", "Captação"].map(
                                    (t) => (
                                        <React.Fragment key={t}>
                                            <span>{t}</span>
                                            <i />
                                        </React.Fragment>
                                    )
                                )}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                {/* TRABALHOS */}
                <section className="cc-section" id="cc-trabalhos">
                    <div className="cc-section-head cc-reveal">
                        <h2>Trabalhos selecionados</h2>
                        <div className="cc-carousel-ctrl">
                            <button className="cc-round" disabled={!canPrev} onClick={() => scrollCar(-1)} aria-label="Anterior">
                                <svg viewBox="0 0 24 24"><path d="M15 5 8 12l7 7" /></svg>
                            </button>
                            <button className="cc-round" disabled={!canNext} onClick={() => scrollCar(1)} aria-label="Próximo">
                                <svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" /></svg>
                            </button>
                        </div>
                    </div>
                    <div className="cc-carousel cc-reveal" ref={carRef} onScroll={updateArrows}>
                        {trabalhos.map((t, i) => {
                            const f: Formato = t.formato === "vertical" ? "vertical" : "horizontal"
                            return (
                                <button
                                    key={t.youtubeId + i}
                                    className="cc-work"
                                    data-format={f}
                                    aria-label={`Assistir: ${t.titulo}`}
                                    onClick={() => t.youtubeId && playVideo(t.youtubeId, f, t.titulo)}
                                >
                                    <div className="cc-work-thumb">
                                        {t.youtubeId && <Thumb id={t.youtubeId} formato={f} />}
                                        {t.categoria && <span className="cc-chip cc-chip-light">{t.categoria}</span>}
                                        {t.selo && <span className="cc-badge">{t.selo}</span>}
                                        <PlayIcon />
                                    </div>
                                    <div className="cc-work-meta">
                                        <h3>{t.titulo}</h3>
                                        {t.descricao && <p>{t.descricao}</p>}
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </section>

                {/* DESTAQUE */}
                <section className="cc-section" id="cc-destaque">
                    <div className="cc-section-head cc-reveal">
                        <h2>Em destaque</h2>
                        <span className="cc-chip cc-chip-outline">O vídeo mais visto do canal</span>
                    </div>

                    <div className="cc-feature">
                        <button
                            className="cc-card cc-card-dark cc-feature-video cc-reveal"
                            aria-label="Assistir ao vídeo em destaque"
                            onClick={() => playVideo(destaqueId, "horizontal", `${destaqueTitulo} · ${destaqueCanal}`)}
                        >
                            <div className="cc-feature-thumb">
                                <Thumb id={destaqueId} formato="horizontal" />
                            </div>
                            <div className="cc-feature-info">
                                <div>
                                    <span className="cc-chip cc-chip-lime">{destaqueCanal}</span>
                                    <h3>{destaqueTitulo}</h3>
                                </div>
                                <PlayIcon />
                            </div>
                        </button>

                        <div className="cc-card cc-card-violet cc-feature-stat cc-reveal">
                            <span className="cc-stat-num cc-xl" data-count={views.n} data-suffix={views.s}>
                                {String(views.n).replace(".", ",") + views.s}
                            </span>
                            <span className="cc-stat-label">visualizações</span>
                            <div className="cc-bars" aria-hidden="true">
                                <i /><i /><i /><i /><i /><i /><i />
                            </div>
                        </div>

                        <div className="cc-card cc-card-lime cc-feature-note cc-reveal">
                            <p>
                                Edição e construção narrativa para o <strong>{destaqueCanal}</strong>. Foi muito bom
                                ver o público curtindo o resultado.
                            </p>
                        </div>

                        <div className="cc-card cc-feature-comments cc-reveal">
                            <div className="cc-comments-head">
                                <h3>O que o público disse</h3>
                                <span className="cc-muted">clique para ampliar</span>
                            </div>
                            <div className="cc-comments-marquee">
                                <div className="cc-comments-track">
                                    {[0, 1].map((dup) =>
                                        commentList.map((src, i) =>
                                            src ? (
                                                <button
                                                    key={`${dup}-${i}`}
                                                    className="cc-comment"
                                                    aria-hidden={dup === 1 || undefined}
                                                    tabIndex={dup === 1 ? -1 : undefined}
                                                    onClick={() =>
                                                        openModal({ kind: "image", src, caption: "Comentário do público" })
                                                    }
                                                >
                                                    <img src={src} alt="Print de comentário do público" loading="lazy" />
                                                </button>
                                            ) : (
                                                <div key={`${dup}-${i}`} className="cc-comment cc-placeholder" aria-hidden={dup === 1 || undefined}>
                                                    <span>
                                                        <strong>Print do comentário {i + 1}</strong>
                                                        Adicione em "Comentários" no painel
                                                    </span>
                                                </div>
                                            )
                                        )
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* SOBRE + CONTATO */}
                <section className="cc-section cc-about" id="cc-sobre">
                    <div className="cc-card cc-card-dark cc-about-card cc-reveal">
                        <p className="cc-eyebrow cc-lime">Sobre mim</p>
                        <p className="cc-about-text">
                            Faço edição e motion há {anos} {anos === 1 ? "ano" : "anos"}, e de vez em quando troco a
                            timeline pela câmera para gravar eventos. Um dos projetos de que mais me orgulho foi editar
                            o vídeo mais visto do canal {destaqueCanal}.
                        </p>
                        <div className="cc-skills">
                            {["Edição para YouTube", "Motion design", "Animação 2D", "After Effects", "Captação de eventos"].map(
                                (s) => (
                                    <span key={s} className="cc-chip cc-chip-ghost">{s}</span>
                                )
                            )}
                        </div>
                    </div>

                    <div className="cc-card cc-card-lime cc-contact-card cc-reveal" id="cc-contato">
                        <h2>Tem um projeto em mente?</h2>
                        <p>Vamos conversar. Estou disponível para novos projetos e parcerias recorrentes.</p>
                        <div className="cc-contact-links">
                            {email && (
                                <a className="cc-btn cc-btn-dark" href={`mailto:${email}`}>
                                    E-mail <span>↗</span>
                                </a>
                            )}
                            {whatsapp && (
                                <a className="cc-btn cc-btn-dark" href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener">
                                    WhatsApp <span>↗</span>
                                </a>
                            )}
                            {instagram && (
                                <a className="cc-btn cc-btn-dark" href={`https://www.instagram.com/${instagram.replace(/^@/, "")}`} target="_blank" rel="noopener">
                                    Instagram <span>↗</span>
                                </a>
                            )}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="cc-footer">
                Carlos Chermont · Editor de vídeo &amp; Motion Designer · {new Date().getFullYear()}
            </footer>

            {/* Modal do player (vai direto para o <body>) */}
            {mounted &&
                modal &&
                createPortal(
                    <div className={"cc-modal" + (open ? " cc-open" : "")}>
                        <style>{MODAL_CSS}</style>
                        <div className="cc-modal-backdrop" onClick={closeModal} />
                        <button className="cc-modal-close" onClick={closeModal} aria-label="Fechar">
                            <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
                        </button>
                        <div
                            className={"cc-modal-box" + (modal.kind === "image" ? " cc-is-image" : "")}
                            data-format={modal.kind === "video" ? modal.format : undefined}
                            role="dialog"
                            aria-modal="true"
                        >
                            <div className="cc-modal-frame">
                                {modal.kind === "video" ? (
                                    <iframe
                                        src={`https://www.youtube-nocookie.com/embed/${modal.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                                        title={modal.caption}
                                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                                        allowFullScreen
                                    />
                                ) : (
                                    <img src={modal.src} alt="Print de comentário ampliado" />
                                )}
                            </div>
                            <p className="cc-modal-caption">{modal.caption}</p>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    )
}

/* =========================================================
   Painel do Framer
   ========================================================= */
const DEFAULTS: Props = {
    showreelId: "",
    anos: 3,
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
            selo: "",
        },
        {
            youtubeId: "yq2JzwTzXFk",
            formato: "horizontal",
            categoria: "Motion design",
            titulo: "Experimentos de movimento",
            descricao: "Estudos de ritmo, formas, timing e HUD.",
            selo: "",
        },
        {
            youtubeId: "sILHcpatyIY",
            formato: "vertical",
            categoria: "Captação · Edição",
            titulo: "Quadradinhos de chocolate",
            descricao: "Projeto de comida: captação, edição e design.",
            selo: "",
        },
    ],
    destaqueId: "TXuPwBtt7E4",
    destaqueCanal: "Joguei no Grupo",
    destaqueTitulo: "Casa Joke: a Casa do Y",
    visualizacoes: 395000,
    comentarios: [],
    email: "carlos.chermont123@gmail.com",
    whatsapp: "5518996901172",
    instagram: "carlos_chermont",
}
PortfolioChermont.defaultProps = DEFAULTS

addPropertyControls(PortfolioChermont, {
    showreelId: {
        type: ControlType.String,
        title: "Showreel (ID)",
        placeholder: "ex.: AbC123xYz",
        description: "Código do vídeo no YouTube (o que vem depois de v= no link). Vazio = \"em breve\".",
    },
    anos: { type: ControlType.Number, title: "Anos de exp.", min: 0, max: 50, step: 1, displayStepper: true },
    trabalhos: {
        type: ControlType.Array,
        title: "Trabalhos",
        control: {
            type: ControlType.Object,
            controls: {
                youtubeId: { type: ControlType.String, title: "ID YouTube" },
                formato: {
                    type: ControlType.Enum,
                    title: "Formato",
                    options: ["horizontal", "vertical"],
                    optionTitles: ["Horizontal 16:9", "Vertical 9:16"],
                    defaultValue: "horizontal",
                },
                categoria: { type: ControlType.String, title: "Categoria" },
                titulo: { type: ControlType.String, title: "Título" },
                descricao: { type: ControlType.String, title: "Descrição", displayTextArea: true },
                selo: { type: ControlType.String, title: "Selo", placeholder: "ex.: 395 mil views" },
            },
        },
    },
    destaqueId: { type: ControlType.String, title: "Destaque: ID" },
    destaqueCanal: { type: ControlType.String, title: "Destaque: canal" },
    destaqueTitulo: { type: ControlType.String, title: "Destaque: título" },
    visualizacoes: { type: ControlType.Number, title: "Visualizações", min: 0, step: 1000, displayStepper: false },
    comentarios: {
        type: ControlType.Array,
        title: "Comentários",
        control: { type: ControlType.ResponsiveImage },
    },
    email: { type: ControlType.String, title: "E-mail" },
    whatsapp: { type: ControlType.String, title: "WhatsApp", placeholder: "5518999999999" },
    instagram: { type: ControlType.String, title: "Instagram", placeholder: "usuario" },
})

/* =========================================================
   Estilos
   ========================================================= */
const VARS = `
  --cc-bg: #f7f7f3; --cc-ink: #232326; --cc-muted: #6d6d72; --cc-dark: #2c2c30;
  --cc-lime: #d6f46b; --cc-violet: #6b3cf0; --cc-violet-soft: #8a66ff; --cc-white: #ffffff;
  --cc-line: rgba(35,35,38,0.16); --cc-r-lg: 32px; --cc-r: 24px; --cc-r-sm: 16px; --cc-gap: 16px;
  --cc-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --cc-display: "Comfortaa", system-ui, sans-serif; --cc-body: "Manrope", system-ui, sans-serif;
`

const CSS = `
@import url("https://fonts.googleapis.com/css2?family=Comfortaa:wght@500;600;700&family=Manrope:wght@400;500;600;700&display=swap");

.cc-root { ${VARS}
  position: relative; width: 100%; background: var(--cc-bg); color: var(--cc-ink);
  font-family: var(--cc-body); font-size: 16px; line-height: 1.5; -webkit-font-smoothing: antialiased;
  overflow: clip; container-type: inline-size; container-name: cc;
}
.cc-root *, .cc-root *::before, .cc-root *::after { box-sizing: border-box; }
/* resets com :where() para não vencer as classes dos cards */
:where(.cc-root) img { display: block; max-width: 100%; }
:where(.cc-root) button { font: inherit; color: inherit; border: 0; background: none; padding: 0; cursor: pointer; text-align: left; }
:where(.cc-root) a { color: inherit; text-decoration: none; }
:where(.cc-root) :is(h1, h2, h3) { font-family: var(--cc-display); font-weight: 700; margin: 0; letter-spacing: -0.02em; line-height: 1.08; }
:where(.cc-root) p { margin: 0; }
:where(.cc-root) svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }

.cc-main { position: relative; z-index: 1; max-width: 1240px; margin: 0 auto; padding: 0 24px; }

/* ---------- Fundo ---------- */
.cc-bg { position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; }
.cc-ring, .cc-dot { position: absolute; border-radius: 50%; will-change: transform; translate: var(--px, 0) var(--py, 0); transition: translate .9s var(--cc-ease); }
.cc-ring { border: 1.5px solid var(--cc-line); }
.cc-r1 { width: 420px; height: 420px; top: -120px; left: -140px; animation: cc-drift1 26s ease-in-out infinite; }
.cc-r2 { width: 260px; height: 260px; top: 14%; right: -60px; animation: cc-drift2 22s ease-in-out infinite; }
.cc-r3 { width: 180px; height: 180px; top: 34%; left: 18%; animation: cc-drift3 19s ease-in-out infinite; }
.cc-r4 { width: 560px; height: 560px; top: 46%; right: 8%; animation: cc-drift1 34s ease-in-out infinite reverse; }
.cc-r5 { width: 110px; height: 110px; top: 6%; left: 46%; animation: cc-drift2 16s ease-in-out infinite reverse; }
.cc-r6 { width: 320px; height: 320px; top: 70%; left: -90px; animation: cc-drift3 24s ease-in-out infinite; }
.cc-r7 { width: 200px; height: 200px; top: 86%; right: 14%; animation: cc-drift2 20s ease-in-out infinite; }
.cc-dot { width: 14px; height: 14px; }
.cc-d1 { background: var(--cc-violet); top: 12%; left: 6%; animation: cc-drift3 14s ease-in-out infinite; }
.cc-d2 { background: var(--cc-lime); top: 40%; right: 20%; width: 22px; height: 22px; box-shadow: 0 0 0 1.5px var(--cc-ink) inset; animation: cc-drift1 18s ease-in-out infinite; }
.cc-d3 { background: var(--cc-ink); top: 5%; right: 30%; width: 8px; height: 8px; animation: cc-drift2 12s ease-in-out infinite; }
.cc-d4 { background: var(--cc-violet); top: 78%; left: 40%; width: 10px; height: 10px; animation: cc-drift1 15s ease-in-out infinite; }
@keyframes cc-drift1 { 0%,100% { transform: translate(0,0) } 33% { transform: translate(40px,-30px) } 66% { transform: translate(-30px,24px) } }
@keyframes cc-drift2 { 0%,100% { transform: translate(0,0) } 50% { transform: translate(-50px,40px) } }
@keyframes cc-drift3 { 0%,100% { transform: translate(0,0) scale(1) } 50% { transform: translate(30px,-40px) scale(1.12) } }

/* ---------- Componentes ---------- */
.cc-card { position: relative; border-radius: var(--cc-r-lg); padding: 28px; background: var(--cc-white); overflow: hidden; transition: transform .5s var(--cc-ease), box-shadow .5s var(--cc-ease), opacity .8s var(--cc-ease); }
.cc-card-dark { background: var(--cc-dark); color: var(--cc-white); }
.cc-card-lime { background: var(--cc-lime); color: var(--cc-ink); }
.cc-card-violet { background: var(--cc-violet); color: var(--cc-white); }
.cc-root button.cc-card:hover { transform: translateY(-4px); box-shadow: 0 24px 50px -28px rgba(35,35,38,.5); }

.cc-btn { display: inline-flex; align-items: center; gap: 8px; height: 48px; padding: 0 22px; border-radius: 999px; font-weight: 600; font-size: 15px; white-space: nowrap; transition: transform .35s var(--cc-ease), background .3s; }
.cc-root .cc-btn-dark { background: var(--cc-ink); color: var(--cc-white); }
.cc-root .cc-btn-dark:hover { background: var(--cc-violet); transform: translateY(-2px); }
.cc-btn b { font-weight: inherit; }
.cc-btn span { transition: transform .35s var(--cc-ease); }
.cc-btn:hover span { transform: translate(2px,-2px); }
.cc-show-sm { display: none; }

.cc-chip { display: inline-flex; align-items: center; height: 32px; padding: 0 14px; border-radius: 999px; font-size: 13px; font-weight: 600; white-space: nowrap; }
.cc-chip-light { background: rgba(255,255,255,.9); color: var(--cc-ink); }
.cc-chip-lime { background: var(--cc-lime); color: var(--cc-ink); }
.cc-chip-outline { border: 1.5px solid var(--cc-ink); }
.cc-chip-ghost { border: 1.5px solid rgba(255,255,255,.25); color: var(--cc-white); }

.cc-eyebrow { margin: 0 0 14px !important; font-size: 13px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; color: var(--cc-muted); }
.cc-eyebrow.cc-lime { color: var(--cc-lime); }
.cc-accent { color: var(--cc-violet); }
.cc-muted { color: var(--cc-muted); font-size: 14px; }

.cc-play { display: grid; place-items: center; flex: none; width: 54px; height: 54px; border-radius: 50%; background: var(--cc-lime); color: var(--cc-ink); transition: transform .45s var(--cc-ease); }
.cc-root .cc-play svg { width: 22px; height: 22px; fill: currentColor; stroke: none; margin-left: 3px; }
.cc-play-big { width: 92px; height: 92px; }
.cc-root .cc-play-big svg { width: 34px; height: 34px; }
.cc-root button:hover .cc-play { transform: scale(1.12); }

.cc-round { width: 52px; height: 52px; border-radius: 50% !important; border: 1.5px solid var(--cc-ink) !important; display: grid !important; place-items: center; transition: background .3s, color .3s; }
.cc-root .cc-round svg { width: 22px; height: 22px; }
.cc-round:hover { background: var(--cc-ink) !important; color: var(--cc-white) !important; }
.cc-round:disabled { opacity: .3; pointer-events: none; }

/* ---------- Nav ---------- */
.cc-nav { position: sticky; top: 14px; z-index: 50; margin: 14px auto 0; max-width: 1192px; width: calc(100% - 48px);
  display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 8px 8px 22px; border-radius: 999px;
  background: rgba(247,247,243,.72); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid rgba(35,35,38,.08); }
.cc-logo { white-space: nowrap; display: flex !important; align-items: center; gap: 10px; font: 700 18px var(--cc-display) !important; }
.cc-logo-mark { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--cc-ink); position: relative; flex: none; }
.cc-logo-mark::after { content: ""; position: absolute; width: 8px; height: 8px; border-radius: 50%; background: var(--cc-violet); top: -4px; right: -4px; animation: cc-orbit 4s linear infinite; transform-origin: -3px 13px; }
@keyframes cc-orbit { to { transform: rotate(360deg); } }
.cc-nav-links { display: flex; gap: 28px; }
.cc-nav-links button { position: relative; font-weight: 600 !important; font-size: 15px !important; }
.cc-nav-links button::after { content: ""; position: absolute; left: 0; right: 0; bottom: -4px; height: 2px; border-radius: 2px; background: var(--cc-violet); transform: scaleX(0); transition: transform .35s var(--cc-ease); }
.cc-nav-links button:hover::after { transform: scaleX(1); }

/* ---------- Hero ---------- */
.cc-hero { display: grid; gap: var(--cc-gap); padding-top: 40px; grid-template-columns: repeat(10, 1fr);
  grid-template-areas: "t t t t s s s s s s" "p p p p s s s s s s" "a a b b s s s s s s"; }
.cc-hero-text { grid-area: t; align-self: end; padding: 8px 4px 10px; }
.cc-hero h1 { font-size: clamp(48px, 6.4cqw, 84px); }
.cc-hero-pitch { grid-area: p; display: flex !important; flex-direction: column; justify-content: space-between; min-height: 170px; padding-right: 80px !important; }
.cc-pitch-title { font: 700 22px/1.25 var(--cc-display); }
.cc-pitch-sub { margin-top: 10px !important; font-size: 15px; }
.cc-root .cc-arrow { position: absolute; right: 24px; bottom: 24px; width: 40px; height: 40px; stroke-width: 3; transition: transform .45s var(--cc-ease); }
.cc-hero-pitch:hover .cc-arrow { transform: translate(4px,4px); }
.cc-stat { display: flex; flex-direction: column; justify-content: space-between; min-height: 150px; gap: 10px; }
.cc-stat-a { grid-area: a; }
.cc-stat-b { grid-area: b; }
.cc-stat-num { font: 700 44px/1 var(--cc-display); letter-spacing: -0.03em; }
.cc-stat-num.cc-xl { font-size: clamp(54px, 6cqw, 84px); }
.cc-stat-label { font-size: 15px; opacity: .85; line-height: 1.3; }

.cc-showreel { grid-area: s; padding: 0 !important; min-height: 460px; background: var(--cc-dark) !important; color: var(--cc-white) !important; }
.cc-showreel-media, .cc-showreel-media img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.cc-root .cc-showreel-media img { max-width: none; transition: transform 1.2s var(--cc-ease); }
.cc-showreel:hover .cc-showreel-media img { transform: scale(1.04); }
.cc-showreel-ui { position: absolute; inset: 0; display: grid; place-items: center; padding: 22px; }
.cc-showreel-ui .cc-chip { position: absolute; top: 22px; left: 22px; }
.cc-soon { position: absolute; bottom: 24px; left: 0; right: 0; text-align: center; font: 600 14px var(--cc-display); letter-spacing: .2em; text-transform: uppercase; opacity: .8; }
.cc-has-video .cc-showreel-ui { background: linear-gradient(to top, rgba(0,0,0,.35), transparent 40%); }
.cc-nudge .cc-play { animation: cc-nudge .5s var(--cc-ease); }
@keyframes cc-nudge { 20% { transform: translateX(-8px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-5px); } 80% { transform: translateX(3px); } }
.cc-showreel-placeholder { position: absolute; inset: 0; background: var(--cc-dark); overflow: hidden; }
.cc-blob { position: absolute; border-radius: 50%; filter: blur(2px); }
.cc-b1 { width: 46%; aspect-ratio: 1; background: var(--cc-violet); left: 8%; top: 10%; animation: cc-blob1 9s var(--cc-ease) infinite; }
.cc-b2 { width: 30%; aspect-ratio: 1; background: var(--cc-lime); right: 10%; bottom: 8%; animation: cc-blob2 7s var(--cc-ease) infinite; }
.cc-b3 { width: 24%; aspect-ratio: 1; border: 2px solid rgba(255,255,255,.4); right: 26%; top: 14%; animation: cc-blob1 11s var(--cc-ease) infinite reverse; }
@keyframes cc-blob1 { 0%,100% { transform: translate(0,0) scale(1); border-radius: 50%; } 50% { transform: translate(18%,22%) scale(.8); border-radius: 38% 62% 55% 45%; } }
@keyframes cc-blob2 { 0%,100% { transform: translate(0,0) rotate(0); border-radius: 50%; } 50% { transform: translate(-40%,-30%) rotate(90deg); border-radius: 30%; } }

/* ---------- Marquee ---------- */
.cc-marquee { margin: 40px -24px 0; padding: 18px 0; overflow: hidden; background: var(--cc-ink); color: var(--cc-white); transform: rotate(-1.2deg); }
.cc-marquee-track { display: flex; align-items: center; gap: 28px; width: max-content; animation: cc-marquee 28s linear infinite; }
.cc-marquee span { font: 700 26px var(--cc-display); white-space: nowrap; }
.cc-marquee i { width: 14px; height: 14px; border-radius: 50%; background: var(--cc-lime); flex: none; }
.cc-marquee i:nth-of-type(even) { background: var(--cc-violet-soft); }
@keyframes cc-marquee { to { transform: translateX(-50%); } }

/* ---------- Seções ---------- */
.cc-section { padding-top: 72px; }
.cc-section-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
.cc-section-head h2 { font-size: clamp(32px, 4cqw, 48px); }
.cc-carousel-ctrl { display: flex; gap: 10px; }

.cc-carousel { --h: 400px; display: flex; gap: var(--cc-gap); overflow-x: auto; scroll-snap-type: x mandatory; padding: 4px 24px 18px; margin: 0 -24px; scrollbar-width: none; cursor: grab; }
.cc-carousel::-webkit-scrollbar { display: none; }
.cc-carousel.cc-dragging { cursor: grabbing; scroll-snap-type: none; }
.cc-carousel.cc-dragging .cc-work { pointer-events: none; }
.cc-work { flex: none; scroll-snap-align: start; display: flex !important; flex-direction: column; gap: 14px; }
.cc-work-thumb { position: relative; height: var(--h); border-radius: var(--cc-r-lg); overflow: hidden; background: var(--cc-dark); transition: transform .5s var(--cc-ease), box-shadow .5s var(--cc-ease); }
.cc-work[data-format="horizontal"] .cc-work-thumb { aspect-ratio: 16 / 9; }
.cc-work[data-format="vertical"] .cc-work-thumb { aspect-ratio: 9 / 16; }
.cc-root .cc-work-thumb img { width: 100%; height: 100%; max-width: none; object-fit: cover; transition: transform 1s var(--cc-ease); }
.cc-work:hover .cc-work-thumb { transform: translateY(-4px); box-shadow: 0 24px 50px -28px rgba(35,35,38,.6); }
.cc-work:hover .cc-work-thumb img { transform: scale(1.05); }
.cc-work-thumb .cc-play { position: absolute; right: 16px; bottom: 16px; }
.cc-work-thumb .cc-chip { position: absolute; top: 16px; left: 16px; }
.cc-badge { position: absolute; top: 16px; right: 16px; display: flex; align-items: center; height: 32px; padding: 0 12px; border-radius: 999px; background: var(--cc-violet); color: var(--cc-white); font-size: 13px; font-weight: 700; }
.cc-work-meta { padding: 0 6px; }
.cc-work-meta h3 { font-size: 20px; }
.cc-work-meta p { margin-top: 6px !important; font-size: 14px; color: var(--cc-muted); }
.cc-work[data-format="vertical"] .cc-work-meta { width: calc(var(--h) * 9 / 16); }
.cc-work[data-format="horizontal"] .cc-work-meta { width: calc(var(--h) * 16 / 9); }

/* ---------- Destaque ---------- */
.cc-feature { display: grid; gap: var(--cc-gap); grid-template-columns: repeat(12, 1fr);
  grid-template-areas: "v v v v v v v v s s s s" "v v v v v v v v n n n n" "c c c c c c c c c c c c"; }
.cc-feature-video { grid-area: v; padding: 14px !important; display: flex !important; flex-direction: column; gap: 14px; }
.cc-feature-thumb { border-radius: var(--cc-r); overflow: hidden; aspect-ratio: 16 / 9; background: #000; }
.cc-root .cc-feature-thumb img { width: 100%; height: 100%; max-width: none; object-fit: cover; transition: transform 1s var(--cc-ease); }
.cc-feature-video:hover .cc-feature-thumb img { transform: scale(1.04); }
.cc-feature-info { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 4px 10px 8px; }
.cc-feature-info h3 { font-size: 24px; margin-top: 10px; }
.cc-feature-stat { grid-area: s; display: flex; flex-direction: column; justify-content: flex-end; gap: 6px; min-height: 240px; }
.cc-feature-stat .cc-stat-label { font-size: 17px; }
.cc-bars { position: absolute; top: 28px; right: 28px; display: flex; align-items: flex-end; gap: 6px; height: 70px; }
.cc-bars i { width: 10px; border-radius: 6px; background: var(--cc-lime); height: 20%; transition: height 1.2s var(--cc-ease); }
.cc-visible .cc-bars i:nth-child(1) { height: 22%; transition-delay: .05s; }
.cc-visible .cc-bars i:nth-child(2) { height: 30%; transition-delay: .1s; }
.cc-visible .cc-bars i:nth-child(3) { height: 26%; transition-delay: .15s; }
.cc-visible .cc-bars i:nth-child(4) { height: 44%; transition-delay: .2s; }
.cc-visible .cc-bars i:nth-child(5) { height: 58%; transition-delay: .25s; }
.cc-visible .cc-bars i:nth-child(6) { height: 76%; transition-delay: .3s; }
.cc-visible .cc-bars i:nth-child(7) { height: 100%; transition-delay: .35s; }
.cc-feature-note { grid-area: n; display: flex; align-items: flex-end; }
.cc-feature-note p { font: 600 19px/1.4 var(--cc-display); }

.cc-feature-comments { grid-area: c; padding: 28px 0 24px !important; border: 1px solid rgba(35,35,38,.08); }
.cc-comments-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 0 28px 20px; flex-wrap: wrap; }
.cc-comments-head h3 { font-size: 24px; }
.cc-comments-marquee { overflow: hidden; -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
.cc-comments-track { display: flex; gap: 14px; width: max-content; animation: cc-marquee 40s linear infinite; padding: 4px 0; }
.cc-comments-marquee:hover .cc-comments-track { animation-play-state: paused; }
.cc-comment { flex: none; height: 150px; border-radius: var(--cc-r-sm); overflow: hidden; background: var(--cc-bg) !important; border: 1px solid rgba(35,35,38,.1) !important; transition: transform .4s var(--cc-ease); }
.cc-comment:hover { transform: translateY(-3px) rotate(-1deg); }
.cc-root .cc-comment img { height: 100%; width: auto; max-width: none; }
.cc-placeholder { width: 300px; display: grid; place-items: center; text-align: center; padding: 16px; border: 1.5px dashed rgba(35,35,38,.25) !important; color: var(--cc-muted); font-size: 14px; }
.cc-placeholder strong { display: block; color: var(--cc-ink); font-family: var(--cc-display); margin-bottom: 4px; }

/* ---------- Sobre + Contato ---------- */
.cc-about { display: grid; grid-template-columns: 1.1fr 1fr; gap: var(--cc-gap); }
.cc-about-card, .cc-contact-card { padding: 36px !important; }
.cc-about-text { font-size: 19px; line-height: 1.55; }
.cc-skills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 26px; }
.cc-contact-card h2 { font-size: clamp(30px, 3.4cqw, 42px); }
.cc-contact-card p { margin: 14px 0 26px !important; font-size: 17px; }
.cc-contact-links { display: flex; flex-wrap: wrap; gap: 10px; }
.cc-footer { position: relative; z-index: 1; text-align: center; padding: 48px 24px 36px; color: var(--cc-muted); font-size: 14px; }

/* ---------- Revelar ao rolar ---------- */
.cc-reveal { opacity: 0; transform: translateY(28px); transition: opacity .8s var(--cc-ease), transform .8s var(--cc-ease), box-shadow .5s var(--cc-ease); }
.cc-reveal.cc-visible { opacity: 1; transform: none; }
.cc-root button.cc-reveal.cc-visible:hover { transform: translateY(-4px); }
.cc-canvas .cc-reveal { opacity: 1; transform: none; }

/* ---------- Responsivo (pela largura do componente) ---------- */
@container cc (max-width: 1000px) {
  .cc-hero { grid-template-columns: 1fr 1fr; grid-template-areas: "t t" "s s" "p p" "a b"; }
  .cc-showreel { min-height: 0; aspect-ratio: 16 / 9; }
  .cc-feature { grid-template-columns: 1fr 1fr; grid-template-areas: "v v" "s n" "c c"; }
  .cc-about { grid-template-columns: 1fr; }
  .cc-nav-links { display: none; }
}
@container cc (max-width: 600px) {
  .cc-main { padding: 0 16px; }
  .cc-nav { width: calc(100% - 20px); margin: 10px auto 0; padding-left: 16px; }
  .cc-nav .cc-btn { height: 42px; padding: 0 16px; font-size: 14px; }
  .cc-logo { font-size: 16px !important; }
  .cc-hide-sm { display: none; }
  .cc-show-sm { display: inline; }
  .cc-ring { scale: .55; }
  .cc-hero { padding-top: 24px; }
  .cc-play-big { width: 68px; height: 68px; }
  .cc-stat-num { font-size: 34px; }
  .cc-card { padding: 22px; border-radius: 26px; }
  .cc-feature { grid-template-columns: 1fr; grid-template-areas: "v" "s" "n" "c"; }
  .cc-feature-stat { min-height: 200px; }
  .cc-bars { height: 44px; top: 22px; right: 22px; gap: 5px; }
  .cc-bars i { width: 8px; }
  .cc-feature-comments { padding: 22px 0 20px !important; }
  .cc-comments-head { padding: 0 22px 16px; }
  .cc-carousel { --h: 300px; padding: 4px 16px 18px; margin: 0 -16px; align-items: flex-start; }
  .cc-work[data-format="horizontal"] .cc-work-thumb { height: auto; width: calc(100cqw - 48px); }
  .cc-work[data-format="horizontal"] .cc-work-meta { width: calc(100cqw - 48px); }
  .cc-section { padding-top: 56px; }
  .cc-about-card, .cc-contact-card { padding: 26px !important; }
  .cc-marquee { margin: 32px -16px 0; }
  .cc-marquee span { font-size: 20px; }
}

@media (prefers-reduced-motion: reduce) {
  .cc-root *, .cc-root *::before, .cc-root *::after { animation: none !important; transition: none !important; }
  .cc-reveal { opacity: 1; transform: none; }
}
`

const MODAL_CSS = `
.cc-modal { ${VARS} position: fixed; inset: 0; z-index: 9999; display: grid; place-items: center; padding: 24px; font-family: var(--cc-body); }
.cc-modal *, .cc-modal *::before, .cc-modal *::after { box-sizing: border-box; }
.cc-modal-backdrop { position: absolute; inset: 0; background: rgba(20,20,22,.78); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); opacity: 0; transition: opacity .4s var(--cc-ease); }
.cc-modal-box { position: relative; opacity: 0; transform: translateY(30px) scale(.96); transition: opacity .45s var(--cc-ease), transform .55s var(--cc-ease); }
.cc-modal.cc-open .cc-modal-backdrop { opacity: 1; }
.cc-modal.cc-open .cc-modal-box { opacity: 1; transform: none; }
.cc-modal-frame { border-radius: var(--cc-r); overflow: hidden; background: #000; box-shadow: 0 40px 100px -30px rgba(0,0,0,.7); }
.cc-modal-box[data-format="horizontal"] .cc-modal-frame { aspect-ratio: 16 / 9; width: min(92vw, 1400px, calc((100vh - 140px) * 16 / 9)); }
.cc-modal-box[data-format="vertical"] .cc-modal-frame { aspect-ratio: 9 / 16; width: min(92vw, calc((100vh - 140px) * 9 / 16)); }
.cc-modal-box.cc-is-image .cc-modal-frame { background: #fff; }
.cc-modal-frame iframe { width: 100%; height: 100%; border: 0; display: block; }
.cc-modal-frame img { display: block; max-width: min(92vw, 1100px); max-height: calc(100vh - 140px); width: auto; height: auto; }
.cc-modal-caption { margin: 14px 4px 0; color: #fff; font: 600 16px var(--cc-display); text-align: center; }
.cc-modal-close { position: absolute; top: 20px; right: 20px; z-index: 2; width: 48px; height: 48px; border-radius: 50%; border: 0; padding: 0; cursor: pointer;
  background: var(--cc-lime); color: var(--cc-ink); display: grid; place-items: center; opacity: 0; transition: transform .35s var(--cc-ease), opacity .4s; }
.cc-modal.cc-open .cc-modal-close { opacity: 1; }
.cc-modal-close:hover { transform: rotate(90deg); }
.cc-modal-close svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2.8; stroke-linecap: round; }
@media (max-width: 600px) { .cc-modal-close { top: 14px; right: 14px; } }
`
