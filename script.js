const CONFIG_STORAGE_KEY = "otaviofigueiro_site_config";

const isPlainObject = (v) => v && typeof v === "object" && !Array.isArray(v);
const deepMerge = (base, override) => {
  if (!isPlainObject(base)) return override !== undefined ? override : base;
  const out = { ...base };
  if (!isPlainObject(override)) return out;
  Object.keys(override).forEach((k) => {
    if (Array.isArray(override[k])) {
      out[k] = override[k];
    } else if (isPlainObject(override[k]) && isPlainObject(base[k])) {
      out[k] = deepMerge(base[k], override[k]);
    } else if (override[k] !== undefined) {
      out[k] = override[k];
    }
  });
  return out;
};

const loadSiteConfig = () => {
  const defaults = window.DEFAULT_SITE_CONFIG || {};
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return defaults;
    return deepMerge(defaults, JSON.parse(raw));
  } catch {
    return defaults;
  }
};

let siteConfig = loadSiteConfig();

const syncFromSupabase = async () => {
  const sb = window.SUPABASE_CONFIG;
  if (!sb?.url || !sb?.key) return;
  try {
    const res = await fetch(`${sb.url}/rest/v1/${sb.configTable}?id=eq.main&select=config`, {
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`
      }
    });
    if (!res.ok) return;
    const rows = await res.json();
    if (Array.isArray(rows) && rows[0]?.config && Object.keys(rows[0].config).length) {
      const merged = deepMerge(window.DEFAULT_SITE_CONFIG || {}, rows[0].config);
      try {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // Ignora limite de localStorage se houver muitas imagens
      }
      siteConfig = merged;
      applyPressLogos(siteConfig);
    }
  } catch {
    // Fallback silencioso para localStorage/padrão
  }
};

const escapeHtml = (str) =>
  String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// 1. Aplicar cores/fundos de categorias e seções
if (siteConfig.theme) {
  const rootStyle = document.documentElement.style;
  if (siteConfig.theme.atuacaoBg) rootStyle.setProperty("--bg-atuacao", siteConfig.theme.atuacaoBg);
  if (siteConfig.theme.atuacaoActiveBg) rootStyle.setProperty("--bg-atuacao-active", siteConfig.theme.atuacaoActiveBg);
  if (siteConfig.theme.atuacaoActiveText) rootStyle.setProperty("--color-atuacao-active", siteConfig.theme.atuacaoActiveText);
  if (siteConfig.theme.drOtavioBg) rootStyle.setProperty("--bg-dr-otavio", siteConfig.theme.drOtavioBg);
  if (siteConfig.theme.imprensaBg) rootStyle.setProperty("--bg-imprensa", siteConfig.theme.imprensaBg);
  if (siteConfig.theme.atendimentoBg) rootStyle.setProperty("--bg-atendimento", siteConfig.theme.atendimentoBg);
  if (siteConfig.theme.contatoBg) rootStyle.setProperty("--bg-contato", siteConfig.theme.contatoBg);
}

// 2. Identidade & Logos
if (siteConfig.brand) {
  const { monogram, name, sub, oab, logoUrl } = siteConfig.brand;
  document.querySelectorAll(".brand").forEach((brandEl) => {
    const mark = brandEl.querySelector(".brand-mark");
    if (mark) {
      if (logoUrl) {
        mark.innerHTML = `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(name)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;" />`;
      } else if (monogram) {
        mark.innerHTML = `<span>${escapeHtml(monogram)}</span>`;
      }
    }
    const nameEl = brandEl.querySelector(".brand-name");
    const subEl = brandEl.querySelector(".brand-sub");
    if (nameEl && name) nameEl.textContent = name;
    if (subEl && sub) subEl.textContent = sub;
  });

  const footerBrandBlock = document.querySelector(".footer-brand-block");
  if (footerBrandBlock) {
    const fName = footerBrandBlock.querySelector(".brand-name");
    const fSub = footerBrandBlock.querySelector(".brand-sub");
    if (fName && name) fName.textContent = name;
    if (fSub && sub) fSub.textContent = sub;
  }
  const fLegal = document.getElementById("footerBrandLegal");
  const fOab = document.getElementById("footerOabLegal");
  if (fLegal && name) fLegal.textContent = `${name} ${sub || ""}`.trim();
  if (fOab && oab) fOab.textContent = oab;
}

// 3. Banner Inicial (Hero)
if (siteConfig.hero) {
  const h = siteConfig.hero;
  const mobileSource = document.querySelector(".hero-picture source");
  const desktopImg = document.querySelector(".hero-img");
  if (mobileSource && h.mobileImage) mobileSource.setAttribute("srcset", h.mobileImage);
  if (desktopImg && h.desktopImage) desktopImg.setAttribute("src", h.desktopImage);

  const kickerText = document.querySelector(".hero-anim-kicker span:last-child");
  if (kickerText && h.kicker) kickerText.textContent = h.kicker;

  const l1 = document.querySelector(".hero-line-1");
  const l2 = document.querySelector(".hero-line-2");
  const l3 = document.querySelector(".hero-line-3 em");
  if (l1 && h.line1) l1.textContent = h.line1;
  if (l2 && h.line2) l2.textContent = h.line2;
  if (l3 && h.line3) l3.textContent = h.line3;

  const leadEl = document.querySelector(".hero-lead");
  if (leadEl && h.lead) leadEl.textContent = h.lead;

  const ctaBtn = document.querySelector(".btn-whatsapp-hero");
  if (ctaBtn) {
    const span = ctaBtn.querySelector("span:first-child");
    if (span && h.ctaText) span.textContent = h.ctaText;
    if (siteConfig.whatsappFloat?.number) {
      const waMsg = encodeURIComponent(siteConfig.whatsappFloat.message || "Olá, gostaria de orientação jurídica.");
      ctaBtn.setAttribute("href", `https://wa.me/${siteConfig.whatsappFloat.number.replace(/\D/g, "")}?text=${waMsg}`);
      ctaBtn.setAttribute("target", "_blank");
      ctaBtn.setAttribute("rel", "noopener noreferrer");
    }
  }

  const secLink = document.querySelector(".hero-actions .link-underlined");
  if (secLink && h.secondaryText) secLink.textContent = h.secondaryText;

  const metaEl = document.querySelector(".hero-meta");
  if (metaEl && h.footerMeta) metaEl.textContent = h.footerMeta;
}

// 4. Faixa Marquee Imprensa
const MARQUEE_SVG_ICONS = {
  "record-news": `<svg viewBox="0 0 185 44" height="30" fill="currentColor" aria-hidden="true"><circle cx="22" cy="22" r="17" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 17c7-6 18-7 27-2-6-1-16 1-24 8z"/><path d="M7 25c8-6 20-7 29-1-8-1-18 2-26 9z" opacity="0.7"/><rect x="46" y="13" width="17" height="17" rx="1.5"/><rect x="66" y="13" width="17" height="17" rx="1.5"/><rect x="86" y="13" width="17" height="17" rx="1.5"/><rect x="106" y="13" width="17" height="17" rx="1.5"/><text x="54.5" y="25.5" text-anchor="middle" font-family="Exo 2, sans-serif" font-size="11" font-weight="700" fill="#070707">N</text><text x="74.5" y="25.5" text-anchor="middle" font-family="Exo 2, sans-serif" font-size="11" font-weight="700" fill="#070707">E</text><text x="94.5" y="25.5" text-anchor="middle" font-family="Exo 2, sans-serif" font-size="11" font-weight="700" fill="#070707">W</text><text x="114.5" y="25.5" text-anchor="middle" font-family="Exo 2, sans-serif" font-size="11" font-weight="700" fill="#070707">S</text></svg>`,
  band: `<svg viewBox="0 0 88 44" height="30" fill="currentColor" aria-hidden="true"><path d="M6 22C16 9 30 6 44 6s28 3 38 16c-10 13-24 16-38 16S16 35 6 22zm38 10a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" fill-rule="evenodd"/><circle cx="44" cy="22" r="5.5"/></svg>`,
  cbn: `<svg viewBox="0 0 120 44" height="30" fill="currentColor" aria-hidden="true"><text x="60" y="33" text-anchor="middle" font-family="Exo 2, Arial, sans-serif" font-size="31" font-weight="800" font-style="italic" letter-spacing="1">CBN</text></svg>`,
  r7: `<svg viewBox="0 0 56 48" height="32" fill="currentColor" aria-hidden="true"><path d="M12 6h32a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8H20l-10 7v-7a8 8 0 0 1-6-7.7V14a8 8 0 0 1 8-8z"/><text x="28" y="30" text-anchor="middle" font-family="Exo 2, Arial, sans-serif" font-size="20" font-weight="800" fill="#070707">R7</text></svg>`,
  metropoles: `<svg viewBox="0 0 218 44" height="28" fill="currentColor" aria-hidden="true"><rect x="4" y="8" width="6" height="28"/><rect x="15" y="8" width="6" height="28"/><rect x="26" y="8" width="6" height="28"/><rect x="4" y="8" width="28" height="5.5"/><text x="41" y="32" font-family="Exo 2, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="2.2">ETRÓPOLES</text></svg>`,
  globo: `<svg viewBox="0 0 48 48" height="32" fill="currentColor" aria-hidden="true"><circle cx="24" cy="24" r="20"/><rect x="11" y="14" width="26" height="20" rx="5" fill="#070707"/><circle cx="24" cy="24" r="6.2" fill="currentColor"/></svg>`
};

const applyPressLogos = (cfg) => {
  const track = document.querySelector(".marquee-track");
  const customFloats = Array.isArray(cfg?.imprensa?.floatingLogos)
    ? cfg.imprensa.floatingLogos.filter((fl) => fl.image)
    : [];
  const hasCustomMarquee =
    Array.isArray(cfg?.marquee?.logos) && cfg.marquee.logos.some((l) => l.image);

  const marqueeSource =
    !hasCustomMarquee && customFloats.length
      ? customFloats.map((fl, i) => ({
          id: fl.id || `auto-mq-${i}`,
          name: fl.label || `Imprensa ${i + 1}`,
          iconType: fl.iconType || "wordmark",
          image: fl.image
        }))
      : cfg?.marquee?.logos || [];

  if (track && marqueeSource.length) {
    const groupHtml = marqueeSource
      .map((l) => {
        const inner = l.image
          ? `<img src="${escapeHtml(l.image)}" alt="${escapeHtml(l.name)}" class="press-logo-img" />`
          : MARQUEE_SVG_ICONS[l.iconType] || `<span class="float-wordmark">${escapeHtml(l.name)}</span>`;
        return `<div class="press-logo" aria-label="${escapeHtml(l.name)}">${inner}</div>`;
      })
      .join("");
    track.innerHTML = `<div class="marquee-group">${groupHtml}</div><div class="marquee-group" aria-hidden="true">${groupHtml}</div>`;
  }

  const floatLayer = document.querySelector("#imprensa .press-floating-layer");
  if (floatLayer && Array.isArray(cfg?.imprensa?.floatingLogos)) {
    const visibleFloats = customFloats.length ? customFloats : cfg.imprensa.floatingLogos;
    floatLayer.innerHTML = visibleFloats
      .map((fl, idx) => {
        const posClass = `float-pos-${(idx % 8) + 1}`;
        if (fl.image) {
          return `<div class="float-badge ${posClass}"><img src="${escapeHtml(fl.image)}" alt="${escapeHtml(fl.label)}" class="float-badge-img" />${fl.label ? `<span>${escapeHtml(fl.label)}</span>` : ""}</div>`;
        }
        const icon = FLOAT_SVG_ICONS[fl.iconType] || "";
        const labelHtml =
          fl.iconType === "wordmark" || !icon
            ? `<span class="float-wordmark">${escapeHtml(fl.label)}</span>`
            : `<span>${escapeHtml(fl.label)}</span>`;
        return `<div class="float-badge ${posClass}">${icon}${labelHtml}</div>`;
      })
      .join("");
  }
};

if (siteConfig.marquee) {
  const pressTitle = document.querySelector(".press-title");
  if (pressTitle && siteConfig.marquee.title) pressTitle.textContent = siteConfig.marquee.title;
}

applyPressLogos(siteConfig);
syncFromSupabase();

// 5. Demandas Especializadas (#atuacao)
const assuntoSelect = document.getElementById("assunto");
let activeAreasMap = {};

if (siteConfig.atuacao) {
  const at = siteConfig.atuacao;
  const atSection = document.getElementById("atuacao");
  if (atSection) {
    const kEl = atSection.querySelector(".kicker span:last-child");
    const hEl = atSection.querySelector(".display-title");
    const introEl = atSection.querySelector(".dossier-intro");
    if (kEl && at.kicker) kEl.textContent = at.kicker;
    if (hEl) hEl.innerHTML = `${escapeHtml(at.titleBefore)}<em>${escapeHtml(at.titleAccent)}</em>`;
    if (introEl && at.intro) introEl.textContent = at.intro;

    const tabsWrap = atSection.querySelector(".dossier-tabs");
    if (tabsWrap && Array.isArray(at.items) && at.items.length) {
      tabsWrap.innerHTML = at.items
        .map(
          (item, i) => `
            <button
              type="button"
              class="dossier-tab${i === 0 ? " is-active" : ""}"
              role="tab"
              aria-selected="${i === 0 ? "true" : "false"}"
              data-area="${escapeHtml(item.id)}"
            >
              <span class="tab-roman">${escapeHtml(item.roman)}</span>
              <span class="tab-name">${escapeHtml(item.title)}</span>
              <span class="tab-arrow" aria-hidden="true">→</span>
            </button>
          `
        )
        .join("");

      at.items.forEach((item) => {
        activeAreasMap[item.id] = item;
      });

      if (assuntoSelect) {
        const opts = at.items
          .map((item) => `<option value="${escapeHtml(item.title)}">${escapeHtml(item.title)}</option>`)
          .join("");
        assuntoSelect.innerHTML = `<option value="">Selecione...</option>${opts}<option value="Outro assunto de Família">Outro assunto de Família</option>`;
      }
    }
  }
}

// 6. Conheça o Dr. Otávio Figueiró (#dr-otavio)
if (siteConfig.drOtavio) {
  const dr = siteConfig.drOtavio;
  const drSection = document.getElementById("dr-otavio");
  if (drSection) {
    const kEl = drSection.querySelector(".kicker span:last-child");
    const tEl = drSection.querySelector(".bio-title");
    const slot = drSection.querySelector(".bio-media-slot");
    const pWrap = drSection.querySelector(".bio-paragraphs");
    const cWrap = drSection.querySelector(".bio-credentials");

    if (kEl && dr.kicker) kEl.textContent = dr.kicker;
    if (tEl && dr.title) tEl.textContent = dr.title;

    if (slot && dr.photo) {
      slot.style.padding = "0";
      slot.innerHTML = `<img src="${escapeHtml(dr.photo)}" alt="${escapeHtml(dr.title)}" class="bio-media-img" />`;
    }

    if (pWrap && Array.isArray(dr.paragraphs)) {
      pWrap.innerHTML = dr.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    }

    if (cWrap && Array.isArray(dr.credentials)) {
      cWrap.innerHTML = dr.credentials
        .map((c, idx) => {
          const isLastOdd = idx === dr.credentials.length - 1 && dr.credentials.length % 2 === 1;
          return `
            <div class="credential-item${isLastOdd ? " credential-item-wide" : ""}">
              <span class="credential-dot" aria-hidden="true"></span>
              <span><strong>${escapeHtml(c.label)}</strong> ${escapeHtml(c.value)}</span>
            </div>
          `;
        })
        .join("");
    }
  }
}

// 7. Imprensa & Matérias (#imprensa)
const FLOAT_SVG_ICONS = {
  globo: `<svg viewBox="0 0 48 48" width="22" height="22" fill="currentColor"><circle cx="24" cy="24" r="20"/><rect x="11" y="14" width="26" height="20" rx="5" fill="#050505"/><circle cx="24" cy="24" r="6.2" fill="currentColor"/></svg>`,
  record: `<svg viewBox="0 0 44 44" width="22" height="22" fill="currentColor"><circle cx="22" cy="22" r="17" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M9 17c7-6 18-7 27-2-6-1-16 1-24 8z"/><path d="M7 25c8-6 20-7 29-1-8-1-18 2-26 9z" opacity="0.72"/></svg>`,
  band: `<svg viewBox="0 0 88 44" width="32" height="16" fill="currentColor"><path d="M6 22C16 9 30 6 44 6s28 3 38 16c-10 13-24 16-38 16S16 35 6 22zm38 10a10 10 0 1 0 0-20 10 10 0 0 0 0 20z" fill-rule="evenodd"/><circle cx="44" cy="22" r="5.5"/></svg>`
};

if (siteConfig.imprensa) {
  const imp = siteConfig.imprensa;
  const impSection = document.getElementById("imprensa");
  if (impSection) {
    const floatLayer = impSection.querySelector(".press-floating-layer");
    if (floatLayer && Array.isArray(imp.floatingLogos)) {
      floatLayer.innerHTML = imp.floatingLogos
        .map((fl, idx) => {
          const posClass = `float-pos-${(idx % 8) + 1}`;
          if (fl.image) {
            return `<div class="float-badge ${posClass}"><img src="${escapeHtml(fl.image)}" alt="${escapeHtml(fl.label)}" class="float-badge-img" />${fl.label ? `<span>${escapeHtml(fl.label)}</span>` : ""}</div>`;
          }
          const icon = FLOAT_SVG_ICONS[fl.iconType] || "";
          const labelHtml =
            fl.iconType === "wordmark" || !icon
              ? `<span class="float-wordmark">${escapeHtml(fl.label)}</span>`
              : `<span>${escapeHtml(fl.label)}</span>`;
          return `<div class="float-badge ${posClass}">${icon}${labelHtml}</div>`;
        })
        .join("");
    }

    const kEl = impSection.querySelector(".kicker span:last-child");
    const hEl = impSection.querySelector(".display-title");
    const hintEl = impSection.querySelector(".press-archive-hint");
    const gridEl = impSection.querySelector(".clipping-grid");

    if (kEl && imp.kicker) kEl.textContent = imp.kicker;
    if (hEl) hEl.innerHTML = `${escapeHtml(imp.titleBefore)}<em>${escapeHtml(imp.titleAccent)}</em>`;
    if (hintEl && imp.hint) hintEl.textContent = imp.hint;

    if (gridEl && Array.isArray(imp.items)) {
      gridEl.innerHTML = imp.items
        .map(
          (item, i) => `
            <article
              class="clipping-card${i === 0 ? " clipping-featured" : ""}"
              data-category="${escapeHtml(item.category)}"
              data-press-id="${escapeHtml(item.id)}"
              tabindex="0"
              role="button"
              aria-label="Ampliar registro: ${escapeHtml(item.outlet)}"
            >
              <div class="clipping-media">
                ${
                  item.image
                    ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" />`
                    : `<div class="clipping-placeholder">
                        <span class="clipping-num">${escapeHtml(item.num || String(i + 1).padStart(2, "0"))}</span>
                        <span class="clipping-ph-label">${escapeHtml(item.placeholderLabel || "Foto / Matéria")}</span>
                        <span class="clipping-ph-size">Ideal 4:5 (ex.: 1080 × 1350 px)</span>
                      </div>`
                }
                <span class="clipping-zoom">Ampliar registro ↗</span>
              </div>
              <div class="clipping-body">
                <div class="clipping-meta">
                  <span class="clipping-outlet">${escapeHtml(item.outlet)}</span>
                  <span class="clipping-type">${escapeHtml(item.type)}</span>
                </div>
                <h3 class="clipping-title">${escapeHtml(item.title)}</h3>
                <p class="clipping-excerpt">${escapeHtml(item.excerpt)}</p>
              </div>
            </article>
          `
        )
        .join("");
    }
  }
}

// 8. Atendimento (Trajeto 01–04)
if (siteConfig.atendimento) {
  const atd = siteConfig.atendimento;
  const atdSection = document.getElementById("atendimento");
  if (atdSection) {
    const kEl = atdSection.querySelector(".kicker span:last-child");
    const hEl = atdSection.querySelector(".display-title");
    const subEl = atdSection.querySelector(".journey-subtitle");
    const stepsWrap = atdSection.querySelector(".journey-steps");

    if (kEl && atd.kicker) kEl.textContent = atd.kicker;
    if (hEl) hEl.innerHTML = `${escapeHtml(atd.titleBefore)}<em>${escapeHtml(atd.titleAccent)}</em>`;
    if (subEl && atd.subtitle) subEl.textContent = atd.subtitle;

    if (stepsWrap && Array.isArray(atd.steps)) {
      stepsWrap.innerHTML = atd.steps
        .map(
          (step, idx) => `
            <article class="journey-step${idx % 2 === 1 ? " journey-step-offset" : ""}">
              <div class="journey-node-wrap">
                <span class="journey-node">${escapeHtml(step.num || String(idx + 1).padStart(2, "0"))}</span>
              </div>
              <div class="journey-card">
                <h3>${escapeHtml(step.title)}</h3>
                <p>${escapeHtml(step.desc)}</p>
              </div>
            </article>
          `
        )
        .join("");
    }
  }
}

// 9. Contato
if (siteConfig.contato) {
  const ct = siteConfig.contato;
  const ctSection = document.getElementById("contato");
  if (ctSection) {
    const kEl = ctSection.querySelector(".kicker span:last-child");
    const hEl = ctSection.querySelector(".display-title");
    const leadEl = ctSection.querySelector(".contact-lead");
    const values = ctSection.querySelectorAll(".contact-meta-row .meta-value");

    if (kEl && ct.kicker) kEl.textContent = ct.kicker;
    if (hEl) hEl.innerHTML = `${escapeHtml(ct.titleBefore)}<em>${escapeHtml(ct.titleAccent)}</em>`;
    if (leadEl && ct.lead) leadEl.textContent = ct.lead;
    if (values[0] && ct.modalidade) values[0].textContent = ct.modalidade;
    if (values[1] && ct.whatsappDisplay) values[1].textContent = ct.whatsappDisplay;
    if (values[2] && ct.email) values[2].textContent = ct.email;
  }
}

// 10. Botão Flutuante de WhatsApp
const waContainer = document.getElementById("whatsappFloatContainer");
if (waContainer && siteConfig.whatsappFloat?.enabled) {
  const wa = siteConfig.whatsappFloat;
  const cleanNum = (wa.number || "").replace(/\D/g, "");
  const encodedMsg = encodeURIComponent(wa.message || "");
  waContainer.innerHTML = `
    <a
      href="https://wa.me/${cleanNum}?text=${encodedMsg}"
      target="_blank"
      rel="noopener noreferrer"
      class="whatsapp-float"
      aria-label="${escapeHtml(wa.label || "Falar no WhatsApp")}"
    >
      <span class="whatsapp-float-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.14c-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 4.54 0 8.24 3.7 8.24 8.24 0 4.55-3.7 8.24-8.24 8.24zm4.52-6.17c-.25-.12-1.47-.73-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.98-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.35-.76-1.85-.2-.48-.41-.41-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.12.17 1.75 2.67 4.24 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29z" />
        </svg>
      </span>
      <span class="whatsapp-float-text">${escapeHtml(wa.label || "Falar no WhatsApp")}</span>
    </a>
  `;
}

// ===========================
// INTERATIVIDADE PADRÃO
// ===========================
const header = document.getElementById("siteHeader");
const scrollProgress = document.getElementById("scrollProgress");
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
const contactForm = document.getElementById("contactForm");
const formFeedback = document.getElementById("formFeedback");
const currentYear = document.getElementById("currentYear");

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

const onScroll = () => {
  if (header) {
    header.classList.toggle("scrolled", window.scrollY > 36);
  }
  if (scrollProgress) {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
    scrollProgress.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  }
};

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  mainNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Dossiê interativo de Demandas Especializadas
const tabs = document.querySelectorAll(".dossier-tab");
const panel = document.querySelector(".dossier-panel");
const panelRoman = document.getElementById("panelRoman");
const panelTag = document.getElementById("panelTag");
const panelTitle = document.getElementById("panelTitle");
const panelSummary = document.getElementById("panelSummary");
const panelList = document.getElementById("panelList");
const panelCta = document.getElementById("panelCta");

const renderArea = (key) => {
  const data = activeAreasMap[key];
  if (!data || !panel) return;

  panel.classList.add("is-switching");
  window.setTimeout(() => {
    panelRoman.textContent = data.roman;
    panelTag.textContent = data.tag;
    panelTitle.textContent = data.title;
    panelSummary.textContent = data.summary;
    panelList.innerHTML = (data.bullets || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    panelCta.querySelector("span").textContent = data.ctaLabel || "Consultar sobre este caso";
    panelCta.setAttribute("data-select-assunto", data.title);
    panel.classList.remove("is-switching");
  }, 150);
};

// Renderiza primeiro item caso customizado
if (tabs.length && Object.keys(activeAreasMap).length) {
  const firstKey = tabs[0].getAttribute("data-area");
  if (firstKey && activeAreasMap[firstKey]) {
    const d = activeAreasMap[firstKey];
    panelRoman.textContent = d.roman;
    panelTag.textContent = d.tag;
    panelTitle.textContent = d.title;
    panelSummary.textContent = d.summary;
    panelList.innerHTML = (d.bullets || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
    panelCta.querySelector("span").textContent = d.ctaLabel || "Consultar sobre este caso";
    panelCta.setAttribute("data-select-assunto", d.title);
  }
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
    renderArea(tab.getAttribute("data-area"));
  });
});

if (panelCta && assuntoSelect) {
  panelCta.addEventListener("click", () => {
    const val = panelCta.getAttribute("data-select-assunto");
    if (val) assuntoSelect.value = val;
  });
}

// Reveal suave ao rolar
const revealElements = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );
  revealElements.forEach((el) => observer.observe(el));
} else {
  revealElements.forEach((el) => el.classList.add("visible"));
}

// Arquivo de Imprensa: filtros e lightbox editorial
const pressFilters = document.querySelectorAll(".press-filter");
const clippingCards = Array.from(document.querySelectorAll(".clipping-card"));
const pressLightbox = document.getElementById("pressLightbox");
const lightboxBackdrop = document.getElementById("lightboxBackdrop");
const lightboxClose = document.getElementById("lightboxClose");
const lightboxMedia = document.getElementById("lightboxMedia");
const lightboxOutlet = document.getElementById("lightboxOutlet");
const lightboxTitle = document.getElementById("lightboxTitle");
const lightboxDesc = document.getElementById("lightboxDesc");
const lightboxPrev = document.getElementById("lightboxPrev");
const lightboxNext = document.getElementById("lightboxNext");

let currentCardIndex = 0;

pressFilters.forEach((btn) => {
  btn.addEventListener("click", () => {
    pressFilters.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");
    const filter = btn.getAttribute("data-filter");
    clippingCards.forEach((card) => {
      const cat = card.getAttribute("data-category");
      card.classList.toggle("is-hidden", filter !== "all" && cat !== filter);
    });
  });
});

const openLightbox = (index) => {
  if (!pressLightbox || !clippingCards[index]) return;
  currentCardIndex = index;
  const card = clippingCards[index];
  const outlet = card.querySelector(".clipping-outlet")?.textContent || "";
  const title = card.querySelector(".clipping-title")?.textContent || "";
  const excerpt = card.querySelector(".clipping-excerpt")?.textContent || "";
  const img = card.querySelector(".clipping-media img");
  const placeholder = card.querySelector(".clipping-placeholder");

  lightboxOutlet.textContent = outlet;
  lightboxTitle.textContent = title;
  lightboxDesc.textContent = excerpt;

  if (img) {
    lightboxMedia.innerHTML = `<img src="${escapeHtml(img.getAttribute("src"))}" alt="${escapeHtml(title)}" />`;
  } else if (placeholder) {
    lightboxMedia.innerHTML = placeholder.outerHTML;
  }

  pressLightbox.classList.add("is-open");
  pressLightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
};

const closeLightbox = () => {
  if (!pressLightbox) return;
  pressLightbox.classList.remove("is-open");
  pressLightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
};

clippingCards.forEach((card, idx) => {
  card.addEventListener("click", () => openLightbox(idx));
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openLightbox(idx);
    }
  });
});

lightboxClose?.addEventListener("click", closeLightbox);
lightboxBackdrop?.addEventListener("click", closeLightbox);
lightboxPrev?.addEventListener("click", () => {
  openLightbox((currentCardIndex - 1 + clippingCards.length) % clippingCards.length);
});
lightboxNext?.addEventListener("click", () => {
  openLightbox((currentCardIndex + 1) % clippingCards.length);
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && pressLightbox?.classList.contains("is-open")) {
    closeLightbox();
  }
});

// Feedback do formulário -> salva no Supabase e envia para WhatsApp se configurado
if (contactForm && formFeedback) {
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const nome = document.getElementById("nome").value.trim();
    const telefone = document.getElementById("telefone").value.trim();
    const assunto = document.getElementById("assunto").value;
    const mensagem = document.getElementById("mensagem").value.trim();

    const sb = window.SUPABASE_CONFIG;
    if (sb?.url && sb?.key) {
      try {
        await fetch(`${sb.url}/rest/v1/${sb.leadsTable}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: sb.key,
            Authorization: `Bearer ${sb.key}`
          },
          body: JSON.stringify({ nome, telefone, assunto, mensagem })
        });
      } catch {
        // Segue fluxo mesmo se offline
      }
    }

    const waNum = (siteConfig.whatsappFloat?.number || "").replace(/\D/g, "");
    if (waNum && waNum !== "5567999999999") {
      const text = encodeURIComponent(
        `Olá Dr. Otávio Figueiró, meu nome é ${nome} (${telefone}). Assunto: ${assunto}.${mensagem ? ` Resumo: ${mensagem}` : ""}`
      );
      window.open(`https://wa.me/${waNum}?text=${text}`, "_blank", "noopener,noreferrer");
    }

    formFeedback.textContent =
      `Obrigado, ${nome || "cliente"}. Sua solicitação sobre "${assunto || "Direito de Família"}" foi registrada com sigilo.`;

    contactForm.reset();
  });
}
