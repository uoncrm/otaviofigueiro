const STORAGE_KEY = "otaviofigueiro_site_config";

const clone = (obj) => JSON.parse(JSON.stringify(obj));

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

let config = (() => {
  const defaults = clone(window.DEFAULT_SITE_CONFIG || {});
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? deepMerge(defaults, JSON.parse(raw)) : defaults;
  } catch {
    return defaults;
  }
})();

const toastEl = document.getElementById("adminToast");
const showToast = (msg) => {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  window.clearTimeout(showToast._t);
  showToast._t = window.setTimeout(() => toastEl.classList.remove("show"), 3200);
};

// Navegação por abas
const navBtns = document.querySelectorAll(".admin-nav-btn");
const panels = document.querySelectorAll(".admin-panel");
const pageTitle = document.getElementById("adminPageTitle");

navBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.getAttribute("data-tab");
    navBtns.forEach((b) => b.classList.remove("is-active"));
    panels.forEach((p) => p.classList.remove("is-active"));
    btn.classList.add("is-active");
    document.getElementById(`tab-${target}`)?.classList.add("is-active");
    if (pageTitle) pageTitle.textContent = btn.textContent;
  });
});

// Helper para comprimir/converter imagem em DataURL
const fileToDataUrl = (file, maxWidth = 1600) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === "image/png" ? "image/png" : "image/webp";
        resolve(canvas.toDataURL(mime, 0.86));
      };
      img.onerror = () => resolve(reader.result);
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const setPreview = (el, src, fallbackText) => {
  if (!el) return;
  if (src) {
    el.innerHTML = `<img src="${src}" alt="Preview" />`;
  } else {
    el.innerHTML = `<span>${fallbackText}</span>`;
  }
};

// Sincronizar color picker + hex input
const bindColorPair = (pickerId, hexId, getter, setter) => {
  const picker = document.getElementById(pickerId);
  const hex = document.getElementById(hexId);
  if (!picker || !hex) return;
  const val = getter() || "#ffffff";
  picker.value = /^#[0-9a-fA-F]{6}$/.test(val) ? val : "#ffffff";
  hex.value = val;
  picker.addEventListener("input", () => {
    hex.value = picker.value;
    setter(picker.value);
  });
  hex.addEventListener("input", () => {
    setter(hex.value);
    if (/^#[0-9a-fA-F]{6}$/.test(hex.value)) picker.value = hex.value;
  });
};

// Renderizar campos dinâmicos
const renderAtuacaoItems = () => {
  const wrap = document.getElementById("atuacaoItemsContainer");
  if (!wrap) return;
  wrap.innerHTML = "";
  config.atuacao.items.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "admin-card";
    card.innerHTML = `
      <h3>Demanda ${item.roman} — ${item.title}</h3>
      <div class="field-row-3">
        <div class="field">
          <label>Número</label>
          <input type="text" data-k="roman" value="${item.roman || ""}" />
        </div>
        <div class="field">
          <label>Tag</label>
          <input type="text" data-k="tag" value="${item.tag || ""}" />
        </div>
        <div class="field">
          <label>Texto do Botão</label>
          <input type="text" data-k="ctaLabel" value="${item.ctaLabel || ""}" />
        </div>
      </div>
      <div class="field">
        <label>Título da Demanda</label>
        <input type="text" data-k="title" value="${item.title || ""}" />
      </div>
      <div class="field">
        <label>Descrição</label>
        <textarea rows="3" data-k="summary">${item.summary || ""}</textarea>
      </div>
      <div class="field">
        <label>Tópicos (um por linha)</label>
        <textarea rows="4" data-k="bullets">${(item.bullets || []).join("\n")}</textarea>
      </div>
    `;
    card.querySelectorAll("input, textarea").forEach((inp) => {
      inp.addEventListener("input", () => {
        const k = inp.getAttribute("data-k");
        if (k === "bullets") {
          config.atuacao.items[idx].bullets = inp.value
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean);
        } else {
          config.atuacao.items[idx][k] = inp.value;
        }
      });
    });
    wrap.appendChild(card);
  });
};

const renderDrCredentials = () => {
  const wrap = document.getElementById("drCredentialsContainer");
  if (!wrap) return;
  wrap.innerHTML = "";
  config.drOtavio.credentials.forEach((cred, idx) => {
    const row = document.createElement("div");
    row.className = "sub-item-card";
    row.innerHTML = `
      <div class="field-row-2">
        <div class="field">
          <label>Rótulo</label>
          <input type="text" data-k="label" value="${cred.label || ""}" />
        </div>
        <div class="field">
          <label>Valor</label>
          <input type="text" data-k="value" value="${cred.value || ""}" />
        </div>
      </div>
    `;
    row.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", () => {
        config.drOtavio.credentials[idx][inp.getAttribute("data-k")] = inp.value;
      });
    });
    wrap.appendChild(row);
  });
};

const renderImprensaItems = () => {
  const wrap = document.getElementById("imprensaItemsContainer");
  if (!wrap) return;
  wrap.innerHTML = "";
  config.imprensa.items.forEach((item, idx) => {
    const card = document.createElement("div");
    card.className = "admin-card";
    card.innerHTML = `
      <div class="card-header-row">
        <h3>Matéria ${item.num || idx + 1} — ${item.outlet || "Nova Matéria"}</h3>
        <button type="button" class="btn-ghost-danger btn-sm" data-remove="${idx}">Remover</button>
      </div>
      <div class="card-grid-2">
        <div class="image-upload-box">
          <div class="image-preview image-preview-tall" data-img-preview="${idx}"></div>
          <div class="upload-controls">
            <label class="btn-outline-gold btn-sm">
              Enviar Foto / Print
              <input type="file" accept="image/*" hidden data-upload="${idx}" />
            </label>
            <button type="button" class="btn-ghost-danger btn-sm" data-clear-img="${idx}">Remover Foto</button>
          </div>
        </div>
        <div class="stack-list">
          <div class="field-row-2">
            <div class="field">
              <label>Número</label>
              <input type="text" data-k="num" value="${item.num || ""}" />
            </div>
            <div class="field">
              <label>Categoria</label>
              <select data-k="category">
                <option value="tv" ${item.category === "tv" ? "selected" : ""}>TV & Rádio</option>
                <option value="jornais" ${item.category === "jornais" ? "selected" : ""}>Jornais & Revistas</option>
                <option value="obra" ${item.category === "obra" ? "selected" : ""}>Obras</option>
              </select>
            </div>
          </div>
          <div class="field-row-2">
            <div class="field">
              <label>Veículo (ex.: Record TV)</label>
              <input type="text" data-k="outlet" value="${item.outlet || ""}" />
            </div>
            <div class="field">
              <label>Tipo (ex.: Rede Nacional)</label>
              <input type="text" data-k="type" value="${item.type || ""}" />
            </div>
          </div>
          <div class="field">
            <label>Título da Matéria</label>
            <input type="text" data-k="title" value="${item.title || ""}" />
          </div>
          <div class="field">
            <label>Resumo</label>
            <textarea rows="3" data-k="excerpt">${item.excerpt || ""}</textarea>
          </div>
        </div>
      </div>
    `;

    const prev = card.querySelector(`[data-img-preview="${idx}"]`);
    setPreview(prev, item.image, "Sem foto enviada");

    card.querySelector(`[data-upload="${idx}"]`).addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await fileToDataUrl(f, 1200);
      config.imprensa.items[idx].image = url;
      setPreview(prev, url, "Sem foto enviada");
    });

    card.querySelector(`[data-clear-img="${idx}"]`).addEventListener("click", () => {
      config.imprensa.items[idx].image = "";
      setPreview(prev, "", "Sem foto enviada");
    });

    card.querySelector(`[data-remove="${idx}"]`).addEventListener("click", () => {
      config.imprensa.items.splice(idx, 1);
      renderImprensaItems();
    });

    card.querySelectorAll("input[data-k], select[data-k], textarea[data-k]").forEach((inp) => {
      inp.addEventListener("input", () => {
        config.imprensa.items[idx][inp.getAttribute("data-k")] = inp.value;
      });
    });

    wrap.appendChild(card);
  });
};

const renderFloatingLogos = () => {
  const wrap = document.getElementById("floatingLogosContainer");
  if (!wrap) return;
  if (!Array.isArray(config.imprensa.floatingLogos)) config.imprensa.floatingLogos = [];
  wrap.innerHTML = "";
  config.imprensa.floatingLogos.forEach((fl, idx) => {
    const row = document.createElement("div");
    row.className = "sub-item-card";
    row.innerHTML = `
      <div class="card-header-row">
        <h3>Logo Flutuante #${idx + 1} — ${fl.label || "Sem nome"}</h3>
        <button type="button" class="btn-ghost-danger btn-sm" data-rm-float="${idx}">Remover</button>
      </div>
      <div class="card-grid-2">
        <div class="image-upload-box">
          <div class="image-preview" style="height:96px;" data-fl-prev="${idx}"></div>
          <div class="upload-controls">
            <label class="btn-outline-gold btn-sm">
              Enviar Logo (PNG/WEBP)
              <input type="file" accept="image/*" hidden data-fl-up="${idx}" />
            </label>
            <button type="button" class="btn-ghost-danger btn-sm" data-fl-clr="${idx}">Usar Ícone Padrão</button>
          </div>
        </div>
        <div class="stack-list">
          <div class="field">
            <label>Nome / Texto da Logo</label>
            <input type="text" data-fl-k="label" value="${fl.label || ""}" />
          </div>
          <div class="field">
            <label>Ícone Padrão (quando sem imagem)</label>
            <select data-fl-k="iconType">
              <option value="globo" ${fl.iconType === "globo" ? "selected" : ""}>TV Globo</option>
              <option value="record" ${fl.iconType === "record" ? "selected" : ""}>Record</option>
              <option value="band" ${fl.iconType === "band" ? "selected" : ""}>Band</option>
              <option value="wordmark" ${fl.iconType === "wordmark" ? "selected" : ""}>Somente Texto (ex.: LEO DIAS)</option>
            </select>
          </div>
        </div>
      </div>
    `;
    const prev = row.querySelector(`[data-fl-prev="${idx}"]`);
    setPreview(prev, fl.image, `Usando padrão (${fl.iconType || fl.label})`);

    row.querySelector(`[data-fl-up="${idx}"]`).addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await fileToDataUrl(f, 512);
      config.imprensa.floatingLogos[idx].image = url;
      setPreview(prev, url, "");
    });
    row.querySelector(`[data-fl-clr="${idx}"]`).addEventListener("click", () => {
      config.imprensa.floatingLogos[idx].image = "";
      setPreview(prev, "", `Usando padrão (${config.imprensa.floatingLogos[idx].iconType || "texto"})`);
    });
    row.querySelector(`[data-rm-float="${idx}"]`).addEventListener("click", () => {
      config.imprensa.floatingLogos.splice(idx, 1);
      renderFloatingLogos();
    });
    row.querySelectorAll("[data-fl-k]").forEach((inp) => {
      inp.addEventListener("input", () => {
        config.imprensa.floatingLogos[idx][inp.getAttribute("data-fl-k")] = inp.value;
      });
    });
    wrap.appendChild(row);
  });
};

const renderMarqueeLogos = () => {
  const wrap = document.getElementById("marqueeLogosContainer");
  if (!wrap) return;
  if (!Array.isArray(config.marquee.logos)) config.marquee.logos = [];
  wrap.innerHTML = "";
  config.marquee.logos.forEach((ml, idx) => {
    const row = document.createElement("div");
    row.className = "sub-item-card";
    row.innerHTML = `
      <div class="card-header-row">
        <h3>Logo da Faixa #${idx + 1} — ${ml.name || "Nova Logo"}</h3>
        <button type="button" class="btn-ghost-danger btn-sm" data-rm-mq="${idx}">Remover</button>
      </div>
      <div class="card-grid-2">
        <div class="image-upload-box">
          <div class="image-preview" style="height:96px;" data-mq-prev="${idx}"></div>
          <div class="upload-controls">
            <label class="btn-outline-gold btn-sm">
              Enviar Logo (PNG/WEBP)
              <input type="file" accept="image/*" hidden data-mq-up="${idx}" />
            </label>
            <button type="button" class="btn-ghost-danger btn-sm" data-mq-clr="${idx}">Usar Padrão</button>
          </div>
        </div>
        <div class="stack-list">
          <div class="field">
            <label>Nome do Veículo</label>
            <input type="text" data-mq-k="name" value="${ml.name || ""}" />
          </div>
          <div class="field">
            <label>Ícone Padrão (quando sem imagem)</label>
            <select data-mq-k="iconType">
              <option value="record-news" ${ml.iconType === "record-news" ? "selected" : ""}>Record News</option>
              <option value="band" ${ml.iconType === "band" ? "selected" : ""}>Band</option>
              <option value="cbn" ${ml.iconType === "cbn" ? "selected" : ""}>CBN</option>
              <option value="r7" ${ml.iconType === "r7" ? "selected" : ""}>R7</option>
              <option value="metropoles" ${ml.iconType === "metropoles" ? "selected" : ""}>Metrópoles</option>
              <option value="globo" ${ml.iconType === "globo" ? "selected" : ""}>Globo</option>
              <option value="wordmark" ${ml.iconType === "wordmark" ? "selected" : ""}>Somente Texto</option>
            </select>
          </div>
        </div>
      </div>
    `;
    const prev = row.querySelector(`[data-mq-prev="${idx}"]`);
    setPreview(prev, ml.image, `Usando padrão (${ml.iconType || ml.name})`);

    row.querySelector(`[data-mq-up="${idx}"]`).addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const url = await fileToDataUrl(f, 512);
      config.marquee.logos[idx].image = url;
      setPreview(prev, url, "");
    });
    row.querySelector(`[data-mq-clr="${idx}"]`).addEventListener("click", () => {
      config.marquee.logos[idx].image = "";
      setPreview(prev, "", `Usando padrão (${config.marquee.logos[idx].iconType || "texto"})`);
    });
    row.querySelector(`[data-rm-mq="${idx}"]`).addEventListener("click", () => {
      config.marquee.logos.splice(idx, 1);
      renderMarqueeLogos();
    });
    row.querySelectorAll("[data-mq-k]").forEach((inp) => {
      inp.addEventListener("input", () => {
        config.marquee.logos[idx][inp.getAttribute("data-mq-k")] = inp.value;
      });
    });
    wrap.appendChild(row);
  });
};

const renderAtendimentoSteps = () => {
  const wrap = document.getElementById("atdStepsContainer");
  if (!wrap) return;
  wrap.innerHTML = "";
  config.atendimento.steps.forEach((step, idx) => {
    const row = document.createElement("div");
    row.className = "sub-item-card";
    row.innerHTML = `
      <div class="field-row-2">
        <div class="field">
          <label>Etapa</label>
          <input type="text" data-k="num" value="${step.num || ""}" />
        </div>
        <div class="field">
          <label>Título da Etapa</label>
          <input type="text" data-k="title" value="${step.title || ""}" />
        </div>
      </div>
      <div class="field">
        <label>Descrição</label>
        <textarea rows="2" data-k="desc">${step.desc || ""}</textarea>
      </div>
    `;
    row.querySelectorAll("input, textarea").forEach((inp) => {
      inp.addEventListener("input", () => {
        config.atendimento.steps[idx][inp.getAttribute("data-k")] = inp.value;
      });
    });
    wrap.appendChild(row);
  });
};

const populateForm = () => {
  // Identidade
  document.getElementById("brandName").value = config.brand.name || "";
  document.getElementById("brandSub").value = config.brand.sub || "";
  document.getElementById("brandMonogram").value = config.brand.monogram || "";
  document.getElementById("brandOab").value = config.brand.oab || "";
  setPreview(document.getElementById("previewBrandLogo"), config.brand.logoUrl, "Sem logo enviada (usando monograma)");

  // Hero
  setPreview(document.getElementById("previewHeroDesktop"), config.hero.desktopImage, "Sem banner");
  setPreview(document.getElementById("previewHeroMobile"), config.hero.mobileImage, "Sem banner mobile");
  document.getElementById("heroKicker").value = config.hero.kicker || "";
  document.getElementById("heroLine1").value = config.hero.line1 || "";
  document.getElementById("heroLine2").value = config.hero.line2 || "";
  document.getElementById("heroLine3").value = config.hero.line3 || "";
  document.getElementById("heroLead").value = config.hero.lead || "";
  document.getElementById("heroCtaText").value = config.hero.ctaText || "";
  document.getElementById("heroSecondaryText").value = config.hero.secondaryText || "";
  document.getElementById("heroFooterMeta").value = config.hero.footerMeta || "";
  document.getElementById("marqueeTitle").value = config.marquee.title || "";

  // WhatsApp
  document.getElementById("waEnabled").checked = Boolean(config.whatsappFloat.enabled);
  document.getElementById("waNumber").value = config.whatsappFloat.number || "";
  document.getElementById("waLabel").value = config.whatsappFloat.label || "";
  document.getElementById("waMessage").value = config.whatsappFloat.message || "";

  // Cores & Fundos
  bindColorPair("colorAtuacaoBg", "hexAtuacaoBg", () => config.theme.atuacaoBg, (v) => (config.theme.atuacaoBg = v));
  bindColorPair("colorAtuacaoActiveText", "hexAtuacaoActiveText", () => config.theme.atuacaoActiveText, (v) => (config.theme.atuacaoActiveText = v));
  bindColorPair("colorDrOtavioBg", "hexDrOtavioBg", () => config.theme.drOtavioBg, (v) => (config.theme.drOtavioBg = v));
  bindColorPair("colorImprensaBg", "hexImprensaBg", () => config.theme.imprensaBg, (v) => (config.theme.imprensaBg = v));
  bindColorPair("colorAtendimentoBg", "hexAtendimentoBg", () => config.theme.atendimentoBg, (v) => (config.theme.atendimentoBg = v));
  bindColorPair("colorContatoBg", "hexContatoBg", () => config.theme.contatoBg, (v) => (config.theme.contatoBg = v));
  document.getElementById("colorAtuacaoActiveBg").value = config.theme.atuacaoActiveBg || "";

  // Atuação
  document.getElementById("atuacaoKicker").value = config.atuacao.kicker || "";
  document.getElementById("atuacaoTitleBefore").value = config.atuacao.titleBefore || "";
  document.getElementById("atuacaoTitleAccent").value = config.atuacao.titleAccent || "";
  document.getElementById("atuacaoIntro").value = config.atuacao.intro || "";
  renderAtuacaoItems();

  // Dr Otávio
  setPreview(document.getElementById("previewDrPhoto"), config.drOtavio.photo, "Espaço 4:5 sem foto ainda");
  document.getElementById("drKicker").value = config.drOtavio.kicker || "";
  document.getElementById("drTitle").value = config.drOtavio.title || "";
  document.getElementById("drParagraphs").value = (config.drOtavio.paragraphs || []).join("\n");
  renderDrCredentials();

  // Imprensa
  document.getElementById("impKicker").value = config.imprensa.kicker || "";
  document.getElementById("impTitleBefore").value = config.imprensa.titleBefore || "";
  document.getElementById("impTitleAccent").value = config.imprensa.titleAccent || "";
  renderImprensaItems();
  renderFloatingLogos();
  renderMarqueeLogos();

  // Atendimento & Contato
  document.getElementById("atdKicker").value = config.atendimento.kicker || "";
  document.getElementById("atdTitleBefore").value = config.atendimento.titleBefore || "";
  document.getElementById("atdTitleAccent").value = config.atendimento.titleAccent || "";
  document.getElementById("atdSubtitle").value = config.atendimento.subtitle || "";
  renderAtendimentoSteps();

  document.getElementById("ctKicker").value = config.contato.kicker || "";
  document.getElementById("ctTitleBefore").value = config.contato.titleBefore || "";
  document.getElementById("ctTitleAccent").value = config.contato.titleAccent || "";
  document.getElementById("ctLead").value = config.contato.lead || "";
  document.getElementById("ctModalidade").value = config.contato.modalidade || "";
  document.getElementById("ctWhatsappDisplay").value = config.contato.whatsappDisplay || "";
  document.getElementById("ctEmail").value = config.contato.email || "";
};

// Bind uploads
document.getElementById("uploadBrandLogo")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const url = await fileToDataUrl(f, 512);
  config.brand.logoUrl = url;
  setPreview(document.getElementById("previewBrandLogo"), url, "Sem logo enviada (usando monograma)");
});

document.getElementById("clearBrandLogo")?.addEventListener("click", () => {
  config.brand.logoUrl = "";
  setPreview(document.getElementById("previewBrandLogo"), "", "Sem logo enviada (usando monograma)");
});

document.getElementById("uploadHeroDesktop")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const url = await fileToDataUrl(f, 1920);
  config.hero.desktopImage = url;
  setPreview(document.getElementById("previewHeroDesktop"), url, "Sem banner");
});

document.getElementById("uploadHeroMobile")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const url = await fileToDataUrl(f, 1600);
  config.hero.mobileImage = url;
  setPreview(document.getElementById("previewHeroMobile"), url, "Sem banner mobile");
});

document.getElementById("uploadDrPhoto")?.addEventListener("change", async (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const url = await fileToDataUrl(f, 1200);
  config.drOtavio.photo = url;
  setPreview(document.getElementById("previewDrPhoto"), url, "Espaço 4:5 sem foto ainda");
});

document.getElementById("clearDrPhoto")?.addEventListener("click", () => {
  config.drOtavio.photo = "";
  setPreview(document.getElementById("previewDrPhoto"), "", "Espaço 4:5 sem foto ainda");
});

document.querySelectorAll("#activeBgPresets .preset-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    const val = pill.getAttribute("data-val");
    document.getElementById("colorAtuacaoActiveBg").value = val;
    config.theme.atuacaoActiveBg = val;
  });
});

document.getElementById("btnAddPress")?.addEventListener("click", () => {
  const nextNum = String(config.imprensa.items.length + 1).padStart(2, "0");
  config.imprensa.items.push({
    id: `materia-${Date.now()}`,
    num: nextNum,
    category: "jornais",
    outlet: "Novo Veículo",
    type: "Matéria",
    title: "Nova matéria ou aparição na imprensa",
    excerpt: "Descreva brevemente o destaque jurídico desta matéria.",
    image: "",
    placeholderLabel: "Foto / Print"
  });
  renderImprensaItems();
});

document.getElementById("btnAddFloatingLogo")?.addEventListener("click", () => {
  if (!Array.isArray(config.imprensa.floatingLogos)) config.imprensa.floatingLogos = [];
  config.imprensa.floatingLogos.push({
    id: `float-${Date.now()}`,
    label: "Novo Veículo",
    iconType: "wordmark",
    image: ""
  });
  renderFloatingLogos();
});

document.getElementById("btnSyncFloatToMarquee")?.addEventListener("click", () => {
  if (!Array.isArray(config.imprensa.floatingLogos)) return;
  config.marquee.logos = config.imprensa.floatingLogos.map((fl, i) => ({
    id: `mq-sync-${i}-${Date.now()}`,
    name: fl.label || `Logo ${i + 1}`,
    iconType: fl.iconType || "wordmark",
    image: fl.image || ""
  }));
  renderMarqueeLogos();
  showToast("Logos flutuantes copiadas para a Faixa Deslizante! Clique em Salvar Alterações.");
});

document.getElementById("btnAddMarqueeLogo")?.addEventListener("click", () => {
  if (!Array.isArray(config.marquee.logos)) config.marquee.logos = [];
  config.marquee.logos.push({
    id: `mq-${Date.now()}`,
    name: "Novo Veículo",
    iconType: "wordmark",
    image: ""
  });
  renderMarqueeLogos();
});

const collectStaticFields = () => {
  config.brand.name = document.getElementById("brandName").value;
  config.brand.sub = document.getElementById("brandSub").value;
  config.brand.monogram = document.getElementById("brandMonogram").value;
  config.brand.oab = document.getElementById("brandOab").value;

  config.hero.kicker = document.getElementById("heroKicker").value;
  config.hero.line1 = document.getElementById("heroLine1").value;
  config.hero.line2 = document.getElementById("heroLine2").value;
  config.hero.line3 = document.getElementById("heroLine3").value;
  config.hero.lead = document.getElementById("heroLead").value;
  config.hero.ctaText = document.getElementById("heroCtaText").value;
  config.hero.secondaryText = document.getElementById("heroSecondaryText").value;
  config.hero.footerMeta = document.getElementById("heroFooterMeta").value;
  config.marquee.title = document.getElementById("marqueeTitle").value;

  config.whatsappFloat.enabled = document.getElementById("waEnabled").checked;
  config.whatsappFloat.number = document.getElementById("waNumber").value;
  config.whatsappFloat.label = document.getElementById("waLabel").value;
  config.whatsappFloat.message = document.getElementById("waMessage").value;

  config.theme.atuacaoActiveBg = document.getElementById("colorAtuacaoActiveBg").value;

  config.atuacao.kicker = document.getElementById("atuacaoKicker").value;
  config.atuacao.titleBefore = document.getElementById("atuacaoTitleBefore").value;
  config.atuacao.titleAccent = document.getElementById("atuacaoTitleAccent").value;
  config.atuacao.intro = document.getElementById("atuacaoIntro").value;

  config.drOtavio.kicker = document.getElementById("drKicker").value;
  config.drOtavio.title = document.getElementById("drTitle").value;
  config.drOtavio.paragraphs = document
    .getElementById("drParagraphs")
    .value.split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  config.imprensa.kicker = document.getElementById("impKicker").value;
  config.imprensa.titleBefore = document.getElementById("impTitleBefore").value;
  config.imprensa.titleAccent = document.getElementById("impTitleAccent").value;

  config.atendimento.kicker = document.getElementById("atdKicker").value;
  config.atendimento.titleBefore = document.getElementById("atdTitleBefore").value;
  config.atendimento.titleAccent = document.getElementById("atdTitleAccent").value;
  config.atendimento.subtitle = document.getElementById("atdSubtitle").value;

  config.contato.kicker = document.getElementById("ctKicker").value;
  config.contato.titleBefore = document.getElementById("ctTitleBefore").value;
  config.contato.titleAccent = document.getElementById("ctTitleAccent").value;
  config.contato.lead = document.getElementById("ctLead").value;
  config.contato.modalidade = document.getElementById("ctModalidade").value;
  config.contato.whatsappDisplay = document.getElementById("ctWhatsappDisplay").value;
  config.contato.email = document.getElementById("ctEmail").value;
};

document.getElementById("btnSaveAll")?.addEventListener("click", async () => {
  collectStaticFields();
  let savedLocal = false;
  let savedSupabase = false;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    savedLocal = true;
  } catch {
    // localStorage pode exceder cota se imagens forem muito grandes
  }

  const sb = window.SUPABASE_CONFIG;
  if (sb?.url && sb?.key) {
    try {
      const res = await fetch(`${sb.url}/rest/v1/${sb.configTable}?on_conflict=id`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates",
          apikey: sb.key,
          Authorization: `Bearer ${sb.key}`
        },
        body: JSON.stringify({ id: "main", config, updated_at: new Date().toISOString() })
      });
      savedSupabase = res.ok;
    } catch {
      savedSupabase = false;
    }
  }

  if (savedSupabase) {
    showToast("Salvo no Supabase e publicado para todos os visitantes!");
  } else if (savedLocal) {
    showToast("Salvo localmente (não foi possível conectar ao Supabase agora).");
  } else {
    showToast("Erro ao salvar: tente imagens menores.");
  }
});

// Carregar versão mais recente do Supabase ao abrir o painel
(async () => {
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
      config = deepMerge(clone(window.DEFAULT_SITE_CONFIG || {}), rows[0].config);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      populateForm();
    }
  } catch {
    // Usa cache local
  }
})();

document.getElementById("btnResetDefaults")?.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  config = clone(window.DEFAULT_SITE_CONFIG || {});
  populateForm();
  showToast("Configurações restauradas para o padrão.");
});

// Download helper
const downloadTextFile = (filename, text, mime) => {
  const blob = new Blob([text], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
};

document.getElementById("btnDownloadConfigJs")?.addEventListener("click", () => {
  collectStaticFields();
  const content = `window.DEFAULT_SITE_CONFIG = ${JSON.stringify(config, null, 2)};\n`;
  downloadTextFile("site-config.js", content, "application/javascript;charset=utf-8");
  showToast("Arquivo site-config.js baixado!");
});

document.getElementById("btnExportJson")?.addEventListener("click", () => {
  collectStaticFields();
  downloadTextFile("otaviofigueiro-backup.json", JSON.stringify(config, null, 2), "application/json");
  showToast("Backup JSON exportado!");
});

document.getElementById("importJsonFile")?.addEventListener("change", (e) => {
  const f = e.target.files?.[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      config = deepMerge(clone(window.DEFAULT_SITE_CONFIG || {}), parsed);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      populateForm();
      showToast("Backup importado e salvo com sucesso!");
    } catch {
      showToast("Arquivo JSON inválido.");
    }
  };
  reader.readAsText(f);
});

populateForm();
