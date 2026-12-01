(function () {
  const VIEWS = ["visao", "tech", "duvidas", "stack", "projetos"];

  const state = {
    data: null,
    activeView: "visao",
    techCategory: "Todas",
    techSort: "mentions",
    techQuery: "",
    faqCategory: "Todas",
    faqQuery: "",
    faqAllOpen: false,
    stackTab: "gabriel",
    stackQuery: "",
    projectCategory: "Todos",
    projectQuery: "",
    drawerList: [],
    drawerIndex: -1,
    drawerKind: null,
    drawerTrigger: null,
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function norm(str) {
    return String(str ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  }

  function initials(name) {
    return name
      .replace(/[^A-Za-zÀ-ÿ0-9\s]/g, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || "")
      .join("");
  }

  function pillClass(type) {
    if (type === "positive") return "pill-emerald";
    if (type === "warning") return "pill-rose";
    return "pill-amber";
  }

  /* Theme */
  function initTheme() {
    const saved = localStorage.getItem("eb-theme");
    if (saved === "light" || saved === "dark") {
      document.documentElement.setAttribute("data-theme", saved);
    }
    document.getElementById("themeToggle").addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme") || "dark";
      const next = curr === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("eb-theme", next);
    });
  }

  /* View Switcher */
  function setView(viewName, pushHash = true) {
    if (!VIEWS.includes(viewName)) viewName = "visao";
    state.activeView = viewName;

    document.querySelectorAll(".view-tab").forEach((btn) => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    document.querySelectorAll(".view-panel").forEach((panel) => {
      const active = panel.id === `view-${viewName}`;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });

    if (pushHash && location.hash !== `#${viewName}`) {
      history.replaceState(null, "", `#${viewName}`);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function initViewNav() {
    document.querySelectorAll(".view-tab").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.dataset.view));
    });
    document.querySelectorAll("[data-jump-view]").forEach((btn) => {
      btn.addEventListener("click", () => setView(btn.dataset.jumpView));
    });
    document.querySelectorAll("[data-view-link]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        setView(link.dataset.viewLink);
      });
    });

    const hashView = location.hash.replace("#", "");
    if (VIEWS.includes(hashView)) setView(hashView, false);

    window.addEventListener("hashchange", () => {
      const hv = location.hash.replace("#", "");
      if (VIEWS.includes(hv) && hv !== state.activeView) setView(hv, false);
    });
  }

  function openChatDestination({ view, drawerKind, drawerId }) {
    if (!VIEWS.includes(view)) return;
    setView(view);
    const items = { tech: state.data?.technologies, playbook: state.data?.playbooks }[drawerKind];
    const index = items?.findIndex((item) => item.id === drawerId) ?? -1;
    if (index >= 0) {
      openDrawer(drawerKind, items, index);
    } else {
      document.querySelector(`.view-tab[data-view="${view}"]`).focus();
    }
  }

  /* Slide-Over Detail Drawer */
  function openDrawer(kind, list, index) {
    state.drawerKind = kind;
    state.drawerList = list;
    state.drawerIndex = index;
    renderDrawerContent();

    const drawer = document.getElementById("detailDrawer");
    if (drawer.hidden) state.drawerTrigger = document.activeElement;
    drawer.hidden = false;
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    drawer.querySelector("button[data-close-drawer]").focus({ preventScroll: true });
  }

  function closeDrawer() {
    const drawer = document.getElementById("detailDrawer");
    if (drawer.contains(document.activeElement)) {
      const fallback = document.querySelector(".view-tab.active");
      (state.drawerTrigger?.getClientRects().length ? state.drawerTrigger : fallback)?.focus({ preventScroll: true });
    }
    state.drawerTrigger = null;
    drawer.hidden = true;
    drawer.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
  }

  function renderDrawerContent() {
    const item = state.drawerList[state.drawerIndex];
    if (!item) return;

    const badges = document.getElementById("drawerBadgeRow");
    const body = document.getElementById("drawerContent");
    const prevBtn = document.getElementById("drawerPrev");
    const nextBtn = document.getElementById("drawerNext");

    prevBtn.disabled = state.drawerIndex <= 0;
    nextBtn.disabled = state.drawerIndex >= state.drawerList.length - 1;

    if (state.drawerKind === "tech") {
      badges.innerHTML = `
        <span class="pill ${pillClass(item.sentimentType)}">${esc(item.sentiment)}</span>
        <span class="pill pill-neutral">${esc(item.category)}</span>
        <span class="pill pill-neutral">${item.mentions} msgs</span>
      `;
      body.innerHTML = `
        <h2 id="drawerTitle">${esc(item.name)}</h2>
        <p class="drawer-summary">${esc(item.summary)}</p>
        <div class="pc-box pc-pros">
          <span class="pc-title">O que funcionou</span>
          <ul>${item.pros.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        </div>
        <div class="pc-box pc-cons">
          <span class="pc-title">Onde travou ou gerou crítica</span>
          <ul>${item.cons.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
        </div>
        <div class="verdict-box">
          <strong>Quando usar</strong>
          ${esc(item.whenToUse)}
        </div>
      `;
    } else if (state.drawerKind === "highlight") {
      badges.innerHTML = `<span class="pill pill-${esc(item.accent)}">${esc(item.tag)}</span>`;
      body.innerHTML = `
        <h2 id="drawerTitle">${esc(item.title)}</h2>
        <div class="verdict-box">
          <strong>Resumo em uma linha</strong>
          ${esc(item.tldr)}
        </div>
        <p class="drawer-summary">${esc(item.detail)}</p>
      `;
    } else if (state.drawerKind === "playbook") {
      badges.innerHTML = `
        <span class="pill pill-cyan">${esc(item.badge)}</span>
        <span class="pill pill-neutral">Guia prático</span>
      `;
      body.innerHTML = `
        <h2 id="drawerTitle">${esc(item.title)}</h2>
        <p class="drawer-summary">${esc(item.intro)}</p>
        ${item.rules
          .map(
            (r, i) => `
          <div class="step-card">
            <strong>${i + 1}. ${esc(r.label)}</strong>
            <p>${esc(r.text)}</p>
          </div>
        `
          )
          .join("")}
        <span class="faq-credits">Baseado nos relatos de: ${esc(item.credits)}</span>
      `;
    } else if (state.drawerKind === "project") {
      badges.innerHTML = `
        <span class="pill pill-emerald">${esc(item.category)}</span>
        <span class="pill pill-neutral">${esc(item.role)}</span>
      `;
      body.innerHTML = `
        <h2 id="drawerTitle">${esc(item.project)}</h2>
        <span class="faq-credits">Por ${esc(item.person)}</span>
        <p class="drawer-summary">${esc(item.description)}</p>
        <div class="tags-row">
          ${item.stack.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}
        </div>
        ${item.link ? `<a class="drawer-cta" href="${esc(item.link)}" target="_blank" rel="noopener noreferrer">Abrir link do projeto ↗</a>` : ""}
      `;
    }
  }

  function initDrawerControls() {
    document.querySelectorAll("[data-close-drawer]").forEach((el) => el.addEventListener("click", closeDrawer));
    document.getElementById("drawerPrev").addEventListener("click", () => {
      if (state.drawerIndex > 0) {
        state.drawerIndex -= 1;
        renderDrawerContent();
      }
    });
    document.getElementById("drawerNext").addEventListener("click", () => {
      if (state.drawerIndex < state.drawerList.length - 1) {
        state.drawerIndex += 1;
        renderDrawerContent();
      }
    });
  }

  /* VIEW 1: RESUMO & DADOS */
  const integerFormat = new Intl.NumberFormat("pt-BR");
  const compactFormat = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });

  function renderReportLabels(data) {
    const { kpis: k, meta, gabrielStack, communityResources, securityKit } = data;
    const geo = `${k.uniqueDdds} DDDs${k.internationalJoins ? " + exterior" : ""}`;
    document.querySelectorAll("[data-report-period]").forEach((el) => {
      el.textContent = `· ${meta.periodShort}`;
    });

    const labels = {
      overviewBadge: compactFormat.format(k.userMessages),
      techBadge: data.technologies.length,
      faqBadge: `${data.faqs.length} + ${data.playbooks.length}`,
      stackBadge: gabrielStack.apps.length + gabrielStack.services.length + communityResources.length + securityKit.length,
      projectsBadge: data.projects.length,
      dailyPeak: `Pico ${k.peakDay} · ${integerFormat.format(k.peakDayMessages)}`,
      hourlyPeak: `${k.peakHours} · ${integerFormat.format(k.peakHoursMessages)}`,
      activeContributors: `${integerFormat.format(k.activeMembers)} remetentes distintos com mensagens no período`,
      geoBadge: geo,
      methodText: `O export termina em ${meta.cutoff} (horário de Brasília). Contamos mensagens dos participantes, incluindo mídia e excluindo avisos do WhatsApp. O indicador “?” conta mensagens com ponto de interrogação. Os temas são contados por termos e podem se sobrepor. A curadoria usa o texto e as legendas. Os ${meta.attachments} anexos ficaram fora da análise.`,
    };
    Object.entries(labels).forEach(([id, value]) => {
      document.getElementById(id).textContent = value;
    });
  }

  function renderOverview(data) {
    const k = data.kpis;
    const cells = [
      { v: integerFormat.format(k.userMessages), l: `Mensagens (${data.meta.daysAnalyzed} dias)` },
      { v: integerFormat.format(k.activeMembers), l: "Remetentes ativos" },
      { v: integerFormat.format(k.questionsAsked), l: `Mensagens com “?” (${k.questionSharePct}%)` },
      { v: integerFormat.format(k.linksShared), l: "Links distintos no chat" },
      { v: integerFormat.format(k.uniqueDdds), l: "DDDs brasileiros" },
      { v: k.peakHours, l: "Faixa mais ativa" },
    ];
    document.getElementById("kpiStrip").innerHTML = cells
      .map((c) => `<div class="kpi-cell"><div class="kpi-val">${esc(c.v)}</div><div class="kpi-lbl">${esc(c.l)}</div></div>`)
      .join("");

    const hlHost = document.getElementById("highlightsStrip");
    hlHost.innerHTML = data.highlights
      .map(
        (h, i) => `
        <button class="finding-card" type="button" data-hl-idx="${i}">
          <span class="pill pill-${esc(h.accent)}">${esc(h.tag)}</span>
          <h3>${esc(h.title)}</h3>
          <p>${esc(h.tldr)}</p>
          <span class="card-more">Ler contexto →</span>
        </button>
      `
      )
      .join("");

    hlHost.querySelectorAll(".finding-card").forEach((btn) => {
      btn.addEventListener("click", () => openDrawer("highlight", data.highlights, Number(btn.dataset.hlIdx)));
    });

    const a = data.analytics;
    window.InsightsCharts.renderDailyChart(document.getElementById("dailyChart"), a.daily);
    window.InsightsCharts.renderHourlyChart(document.getElementById("hourlyChart"), a.hourly);
    window.InsightsCharts.renderTopicsChart(document.getElementById("topicsChart"), a.topics, (techId) => {
      const idx = data.technologies.findIndex((t) => t.id === techId);
      if (idx >= 0) openDrawer("tech", data.technologies, idx);
    });

    const maxContrib = Math.max(...a.topContributors.map((c) => c.messages), 1);
    document.getElementById("contributorsList").innerHTML = a.topContributors
      .map((c, idx) => {
        const pct = Math.round((c.messages / maxContrib) * 100);
        return `
          <div class="rank-row">
            <span class="rank-num">${String(idx + 1).padStart(2, "0")}</span>
            <div class="rank-bar-wrap">
              <span>${esc(c.name)}</span>
              <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${pct}%"></div></div>
            </div>
            <span class="rank-val">${c.messages}</span>
          </div>
        `;
      })
      .join("");

    document.getElementById("geoNote").textContent = a.geography.sampleNote;
    const totalGeo = a.geography.regions.reduce((s, r) => s + r.count, 0) || 1;
    document.getElementById("regionsBars").innerHTML = a.geography.regions
      .map((r) => {
        const pct = Math.round((r.count / totalGeo) * 100);
        return `
          <div class="region-item">
            <div class="region-top">
              <strong>${esc(r.name)}</strong>
              <span class="mono-muted">${r.count} (${pct}%)</span>
            </div>
            <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${pct}%"></div></div>
            <span class="region-states">${esc(r.states)}</span>
          </div>
        `;
      })
      .join("");

    const hotSet = new Set(["11", "47", "19", "31", "21", "41", "51", "62", "81"]);
    document.getElementById("dddCloud").innerHTML = a.geography.allDdds
      .map((ddd) => {
        const label = ddd.startsWith("+") ? `Intl ${ddd}` : `DDD ${ddd}`;
        return `<span class="ddd-chip ${hotSet.has(ddd) ? "hot" : ""}">${esc(label)}</span>`;
      })
      .join("");
  }

  /* VIEW 2: TECNOLOGIAS */
  function renderTechFilters() {
    const techs = state.data.technologies;
    const cats = ["Todas", ...new Set(techs.map((t) => t.category))];
    const host = document.getElementById("techFilters");
    host.innerHTML = cats
      .map(
        (cat) => `
        <button class="filter-pill ${state.techCategory === cat ? "active" : ""}" data-cat="${esc(cat)}" role="tab" aria-selected="${state.techCategory === cat}">
          ${esc(cat)}
        </button>
      `
      )
      .join("");
    host.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.techCategory = btn.dataset.cat;
        renderTechFilters();
        renderTechList();
      });
    });
  }

  function getFilteredTechs() {
    const q = norm(state.techQuery);
    let list = state.data.technologies.filter((t) => {
      if (state.techCategory !== "Todas" && t.category !== state.techCategory) return false;
      if (!q) return true;
      return norm([t.name, t.category, t.tldr, t.summary, t.whenToUse, ...t.pros, ...t.cons].join(" ")).includes(q);
    });

    if (state.techSort === "positive") {
      const rank = { positive: 0, mixed: 1, warning: 2 };
      list = [...list].sort((a, b) => rank[a.sentimentType] - rank[b.sentimentType] || b.mentions - a.mentions);
    } else if (state.techSort === "attention") {
      const rank = { warning: 0, mixed: 1, positive: 2 };
      list = [...list].sort((a, b) => rank[a.sentimentType] - rank[b.sentimentType] || b.mentions - a.mentions);
    } else {
      list = [...list].sort((a, b) => b.mentions - a.mentions);
    }
    return list;
  }

  function renderTechList() {
    const list = getFilteredTechs();
    const host = document.getElementById("techList");
    if (!list.length) {
      host.innerHTML = `<div class="empty-state">Nenhuma tecnologia encontrada para esse filtro.</div>`;
      return;
    }

    const maxM = Math.max(...state.data.technologies.map((t) => t.mentions), 1);
    host.innerHTML = list
      .map((t, idx) => {
        const pct = Math.round((t.mentions / maxM) * 100);
        return `
          <button class="radar-row" type="button" data-tech-idx="${idx}">
            <div class="radar-name">
              <strong>${esc(t.shortName)}</strong>
              <span>${esc(t.category)}</span>
            </div>
            <div class="radar-tldr">${esc(t.tldr)}</div>
            <div><span class="pill ${pillClass(t.sentimentType)}">${esc(t.sentiment)}</span></div>
            <div class="radar-mentions">
              <span>${t.mentions} msgs</span>
              <div class="mini-track"><div class="mini-fill" style="width:${pct}%"></div></div>
            </div>
          </button>
        `;
      })
      .join("");

    host.querySelectorAll(".radar-row").forEach((row) => {
      row.addEventListener("click", () => openDrawer("tech", list, Number(row.dataset.techIdx)));
    });
  }

  /* VIEW 3: DÚVIDAS & GUIAS */
  function renderPlaybooksRow() {
    const pbs = state.data.playbooks;
    const host = document.getElementById("playbooksRow");
    host.innerHTML = pbs
      .map(
        (pb, idx) => `
        <button class="playbook-tile" type="button" data-pb-idx="${idx}">
          <span class="pill pill-cyan">${esc(pb.badge)}</span>
          <h3>${esc(pb.title)}</h3>
          <p>${esc(pb.tldr)}</p>
          <span class="card-more">Abrir passo a passo →</span>
        </button>
      `
      )
      .join("");

    host.querySelectorAll(".playbook-tile").forEach((btn) => {
      btn.addEventListener("click", () => openDrawer("playbook", pbs, Number(btn.dataset.pbIdx)));
    });
  }

  function renderFaqFilters() {
    const faqs = state.data.faqs;
    const cats = ["Todas", ...new Set(faqs.map((f) => f.category))];
    const host = document.getElementById("faqFilters");
    host.innerHTML = cats
      .map(
        (cat) => `
        <button class="filter-pill ${state.faqCategory === cat ? "active" : ""}" data-cat="${esc(cat)}" role="tab" aria-selected="${state.faqCategory === cat}">
          ${esc(cat)}
        </button>
      `
      )
      .join("");

    host.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.faqCategory = btn.dataset.cat;
        renderFaqFilters();
        renderFaqList();
      });
    });
  }

  function renderFaqList(forceOpenId) {
    const q = norm(state.faqQuery);
    const list = state.data.faqs.filter((f) => {
      if (state.faqCategory !== "Todas" && f.category !== state.faqCategory) return false;
      if (!q) return true;
      return norm([f.question, f.tldr, f.answer, f.category, ...f.answeredBy].join(" ")).includes(q);
    });

    const host = document.getElementById("faqList");
    if (!list.length) {
      host.innerHTML = `<div class="empty-state">Nenhuma dúvida encontrada para esse filtro.</div>`;
      return;
    }

    host.innerHTML = list
      .map((f) => {
        const isOpen = state.faqAllOpen || (forceOpenId && f.id === forceOpenId);
        return `
          <article class="faq-item ${isOpen ? "open" : ""}" id="${esc(f.id)}">
            <button class="faq-trigger" type="button" aria-expanded="${Boolean(isOpen)}">
              <div class="faq-q-wrap">
                <div class="faq-top-meta">
                  <span class="pill pill-neutral">${esc(f.category)}</span>
                </div>
                <span class="faq-q">${esc(f.question)}</span>
                <span class="faq-tldr">${esc(f.tldr)}</span>
              </div>
              <span class="faq-chevron" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                  <path d="M6 9l6 6 6-6"></path>
                </svg>
              </span>
            </button>
            <div class="faq-body">
              <p class="faq-answer">${esc(f.answer)}</p>
              <div class="faq-credits">Contribuições de: ${esc(f.answeredBy.join(", "))}</div>
            </div>
          </article>
        `;
      })
      .join("");

    host.querySelectorAll(".faq-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const opened = item.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(opened));
      });
    });
  }

  /* VIEW 4: FERRAMENTAS & LINKS */
  function renderStackView() {
    const d = state.data;
    const q = norm(state.stackQuery);

    const apps = d.gabrielStack.apps.filter((a) => !q || norm(a.name + " " + a.use).includes(q));
    const services = d.gabrielStack.services.filter((s) => !q || norm(s.name + " " + s.use).includes(q));
    document.getElementById("appsCount").textContent = `${apps.length} itens`;
    document.getElementById("servicesCount").textContent = `${services.length} itens`;

    document.getElementById("gabrielAppsList").innerHTML = apps.length
      ? apps.map((a) => `<li><strong>${esc(a.name)}</strong><span>${esc(a.use)}</span></li>`).join("")
      : `<li class="mono-muted">Nenhum app encontrado.</li>`;

    document.getElementById("gabrielServicesList").innerHTML = services.length
      ? services.map((s) => `<li><strong>${esc(s.name)}</strong><span>${esc(s.use)}</span></li>`).join("")
      : `<li class="mono-muted">Nenhum serviço encontrado.</li>`;

    const comm = d.communityResources.filter((r) => !q || norm(r.name + " " + r.category + " " + r.note).includes(q));
    document.getElementById("communityResourcesGrid").innerHTML = comm.length
      ? comm
          .map((r) => {
            let host = r.url;
            try {
              host = new URL(r.url).hostname.replace(/^www\./, "");
            } catch {}
            return `
              <a class="dir-card" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
                <span class="pill pill-neutral">${esc(r.category)}</span>
                <h4>${esc(r.name)}</h4>
                <p>${esc(r.note)}</p>
                <span class="dir-host">${esc(host)} ↗</span>
              </a>
            `;
          })
          .join("")
      : `<div class="empty-state">Nenhum link encontrado.</div>`;

    const sec = d.securityKit.filter((s) => !q || norm(s.name + " " + s.desc).includes(q));
    document.getElementById("securityKitGrid").innerHTML = sec.length
      ? sec
          .map(
            (s) => `
          <a class="dir-card" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
            <span class="pill pill-amber">Open Source</span>
            <h4>${esc(s.name)}</h4>
            <p>${esc(s.desc)}</p>
            <span class="dir-host">github.com ↗</span>
          </a>
        `
          )
          .join("")
      : `<div class="empty-state">Nenhuma ferramenta encontrada.</div>`;
  }

  /* VIEW 5: PROJETOS */
  function renderProjectFilters() {
    const cats = ["Todos", ...new Set(state.data.projects.map((p) => p.category))];
    const host = document.getElementById("projectFilters");
    host.innerHTML = cats
      .map(
        (cat) => `
        <button class="filter-pill ${state.projectCategory === cat ? "active" : ""}" data-cat="${esc(cat)}" role="tab" aria-selected="${state.projectCategory === cat}">
          ${esc(cat)}
        </button>
      `
      )
      .join("");
    host.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.projectCategory = btn.dataset.cat;
        renderProjectFilters();
        renderProjectsGrid();
      });
    });
  }

  function renderProjectsGrid() {
    const q = norm(state.projectQuery);
    const list = state.data.projects.filter((p) => {
      if (state.projectCategory !== "Todos" && p.category !== state.projectCategory) return false;
      if (!q) return true;
      return norm([p.person, p.role, p.project, p.tldr, p.description, ...p.stack].join(" ")).includes(q);
    });

    const host = document.getElementById("projectsGrid");
    if (!list.length) {
      host.innerHTML = `<div class="empty-state">Nenhum projeto encontrado para esse filtro.</div>`;
      return;
    }

    host.innerHTML = list
      .map(
        (p, idx) => `
        <button class="project-card" type="button" data-proj-idx="${idx}">
          <div class="project-head">
            <div class="avatar" aria-hidden="true">${esc(initials(p.person))}</div>
            <div class="project-person">
              <strong>${esc(p.person)}</strong>
              <span>${esc(p.role)} · ${esc(p.category)}</span>
            </div>
          </div>
          <h3 class="project-title">${esc(p.project)}</h3>
          <p class="project-tldr">${esc(p.tldr)}</p>
          <div class="tags-row">
            ${p.stack.slice(0, 3).map((s) => `<span class="tag">${esc(s)}</span>`).join("")}
          </div>
        </button>
      `
      )
      .join("");

    host.querySelectorAll(".project-card").forEach((card) => {
      card.addEventListener("click", () => openDrawer("project", list, Number(card.dataset.projIdx)));
    });
  }

  /* Global Search Modal */
  function initGlobalSearch() {
    const modal = document.getElementById("searchModal");
    const input = document.getElementById("globalSearchInput");
    const resultsEl = document.getElementById("globalSearchResults");
    let index = [];

    function buildIndex() {
      const d = state.data;
      const items = [];
      d.technologies.forEach((t, idx) =>
        items.push({
          type: "Tecnologia",
          title: t.name,
          text: `${t.tldr} ${t.summary} ${t.pros.join(" ")} ${t.cons.join(" ")}`,
          run: () => {
            setView("tech");
            openDrawer("tech", d.technologies, idx);
          },
        })
      );
      d.faqs.forEach((f) =>
        items.push({
          type: "Dúvida",
          title: f.question,
          text: `${f.tldr} ${f.answer}`,
          run: () => {
            setView("duvidas");
            state.faqCategory = "Todas";
            state.faqQuery = "";
            document.getElementById("faqSearch").value = "";
            renderFaqFilters();
            renderFaqList(f.id);
            const el = document.getElementById(f.id);
            if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
          },
        })
      );
      d.playbooks.forEach((pb, idx) =>
        items.push({
          type: "Guia",
          title: pb.title,
          text: `${pb.tldr} ${pb.intro}`,
          run: () => {
            setView("duvidas");
            openDrawer("playbook", d.playbooks, idx);
          },
        })
      );
      d.projects.forEach((p, idx) =>
        items.push({
          type: "Projeto",
          title: `${p.person}: ${p.project}`,
          text: `${p.tldr} ${p.description} ${p.stack.join(" ")}`,
          run: () => {
            setView("projetos");
            openDrawer("project", d.projects, idx);
          },
        })
      );
      d.communityResources.forEach((r) =>
        items.push({
          type: "Link",
          title: r.name,
          text: `${r.category}: ${r.note}`,
          url: r.url,
        })
      );
      d.securityKit.forEach((s) =>
        items.push({
          type: "Segurança",
          title: s.name,
          text: s.desc,
          url: s.url,
        })
      );
      return items;
    }

    function openModal() {
      if (!index.length && state.data) index = buildIndex();
      modal.hidden = false;
      modal.setAttribute("aria-hidden", "false");
      input.value = "";
      renderResults("");
      setTimeout(() => input.focus(), 15);
    }

    function closeModal() {
      modal.hidden = true;
      modal.setAttribute("aria-hidden", "true");
    }

    function renderResults(rawQ) {
      const q = norm(rawQ).trim();
      const hits = q
        ? index.filter((it) => norm(it.title + " " + it.text + " " + it.type).includes(q)).slice(0, 14)
        : index.slice(0, 8);

      if (!hits.length) {
        resultsEl.innerHTML = `<div class="empty-state">Nada encontrado para "${esc(rawQ)}".</div>`;
        return;
      }

      resultsEl.innerHTML = hits
        .map(
          (h, i) => `
          <button class="search-result" type="button" data-hit="${i}">
            <div class="search-result-top">
              <strong>${esc(h.title)}</strong>
              <span class="pill pill-neutral">${esc(h.type)}</span>
            </div>
            <p>${esc(h.text)}</p>
          </button>
        `
        )
        .join("");

      resultsEl.querySelectorAll(".search-result").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = hits[Number(btn.dataset.hit)];
          closeModal();
          if (item.url) {
            window.open(item.url, "_blank", "noopener,noreferrer");
          } else if (item.run) {
            item.run();
          }
        });
      });
    }

    document.getElementById("openSearchBtn").addEventListener("click", openModal);
    modal.querySelectorAll("[data-close-modal]").forEach((el) => el.addEventListener("click", closeModal));
    input.addEventListener("input", () => renderResults(input.value));

    document.addEventListener("keydown", (e) => {
      if (document.getElementById("siteChat")?.open) return;
      const tag = document.activeElement?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        openModal();
      } else if (e.key === "Escape") {
        if (!modal.hidden) closeModal();
        else if (!document.getElementById("detailDrawer").hidden) closeDrawer();
      } else if (!typing && modal.hidden && document.getElementById("detailDrawer").hidden && ["1", "2", "3", "4", "5"].includes(e.key)) {
        setView(VIEWS[Number(e.key) - 1]);
      }
    });
  }

  /* Boot */
  async function boot() {
    initTheme();
    initViewNav();
    initDrawerControls();
    initGlobalSearch();
    document.addEventListener("chat:navigate", (event) => openChatDestination(event.detail));

    try {
      const res = await fetch("./data/insights.json?v=20261130");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.data = await res.json();

      renderReportLabels(state.data);
      renderOverview(state.data);
      renderTechFilters();
      renderTechList();
      renderPlaybooksRow();
      renderFaqFilters();
      renderFaqList();
      renderStackView();
      renderProjectFilters();
      renderProjectsGrid();

      document.getElementById("techSearch").addEventListener("input", (e) => {
        state.techQuery = e.target.value;
        renderTechList();
      });
      document.getElementById("techSort").addEventListener("change", (e) => {
        state.techSort = e.target.value;
        renderTechList();
      });
      document.getElementById("faqSearch").addEventListener("input", (e) => {
        state.faqQuery = e.target.value;
        renderFaqList();
      });
      document.getElementById("toggleAllFaq").addEventListener("click", (e) => {
        state.faqAllOpen = !state.faqAllOpen;
        e.target.textContent = state.faqAllOpen ? "Recolher todas" : "Expandir todas";
        renderFaqList();
      });
      document.querySelectorAll(".stack-tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          state.stackTab = tab.dataset.stackTab;
          document.querySelectorAll(".stack-tab").forEach((t) => {
            const active = t === tab;
            t.classList.toggle("active", active);
            t.setAttribute("aria-selected", String(active));
          });
          document.querySelectorAll(".stack-panel").forEach((p) => {
            p.classList.toggle("active", p.id === `stackPanel-${state.stackTab}`);
          });
        });
      });
      document.getElementById("stackSearch").addEventListener("input", (e) => {
        state.stackQuery = e.target.value;
        renderStackView();
      });
      document.getElementById("projectSearch").addEventListener("input", (e) => {
        state.projectQuery = e.target.value;
        renderProjectsGrid();
      });
    } catch (err) {
      document.getElementById("kpiStrip").innerHTML = `<div class="empty-state">Erro ao carregar dados (${esc(err.message)}).</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
