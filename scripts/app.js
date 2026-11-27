(function () {
  const state = {
    data: null,
    techCategory: "Todas",
    techQuery: "",
    faqCategory: "Todas",
    faqQuery: "",
    projectCategory: "Todos",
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

  function sentimentPillClass(type) {
    if (type === "positive") return "pill-emerald";
    if (type === "warning") return "pill-rose";
    return "pill-amber";
  }

  function accentVar(accent) {
    const map = {
      emerald: "var(--emerald)",
      cyan: "var(--cyan)",
      amber: "var(--amber)",
      rose: "var(--rose)",
      violet: "var(--violet)",
    };
    return map[accent] || "var(--emerald)";
  }

  /* Theme */
  function initTheme() {
    const saved = localStorage.getItem("eb-theme");
    if (saved === "light" || saved === "dark") {
      document.documentElement.setAttribute("data-theme", saved);
    }
    const btn = document.getElementById("themeToggle");
    btn.addEventListener("click", () => {
      const curr = document.documentElement.getAttribute("data-theme") || "dark";
      const next = curr === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("eb-theme", next);
    });
  }

  /* KPIs */
  function renderKPIs(k) {
    const cards = [
      { value: k.userMessages.toLocaleString("pt-BR"), label: "Mensagens analisadas", sub: "5 dias · 22,9k palavras" },
      { value: k.activeMembers, label: "Membros ativos", sub: "conversando no período" },
      { value: k.questionsAsked, label: "Dúvidas levantadas", sub: `${k.questionSharePct}% das mensagens` },
      { value: k.linksShared, label: "Links compartilhados", sub: "ferramentas, docs e repos" },
      { value: `${k.uniqueDdds} + 1`, label: "DDDs no Brasil + Intl", sub: `${k.statesRepresented} estados + Austrália` },
      { value: k.peakHours, label: "Horário mais quente", sub: `pico em ${k.peakDay} (${k.peakDayMessages} msgs)` },
    ];

    document.getElementById("kpiGrid").innerHTML = cards
      .map(
        (c) => `
        <div class="kpi-card">
          <div class="kpi-value">${esc(c.value)}</div>
          <div class="kpi-label">${esc(c.label)}</div>
          <div class="kpi-sub">${esc(c.sub)}</div>
        </div>
      `
      )
      .join("");
  }

  /* Highlights */
  function renderHighlights(highlights) {
    document.getElementById("highlightsGrid").innerHTML = highlights
      .map(
        (h) => `
        <article class="highlight-card" style="--accent-color: ${accentVar(h.accent)}">
          <span class="pill pill-${esc(h.accent)}">${esc(h.tag)}</span>
          <h3>${esc(h.title)}</h3>
          <p>${esc(h.summary)}</p>
        </article>
      `
      )
      .join("");
  }

  /* Tech Radar */
  function renderTechFilters(techs) {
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
        renderTechFilters(techs);
        renderTechCards();
      });
    });
  }

  function renderTechCards() {
    const q = norm(state.techQuery);
    const filtered = state.data.technologies.filter((t) => {
      const catOk = state.techCategory === "Todas" || t.category === state.techCategory;
      if (!catOk) return false;
      if (!q) return true;
      const hay = norm([t.name, t.category, t.summary, t.verdict, ...t.pros, ...t.cons].join(" "));
      return hay.includes(q);
    });

    const host = document.getElementById("techGrid");
    if (!filtered.length) {
      host.innerHTML = `<div class="empty-state">Nenhuma tecnologia encontrada para esse filtro.</div>`;
      return;
    }

    host.innerHTML = filtered
      .map(
        (t) => `
        <article class="tech-card" id="tech-${esc(t.id)}">
          <div class="tech-head">
            <div>
              <h3>${esc(t.name)}</h3>
              <div class="tech-meta">
                <span class="pill ${sentimentPillClass(t.sentimentType)}">${esc(t.sentiment)}</span>
                <span class="pill pill-neutral">${esc(t.category)}</span>
              </div>
            </div>
            <span class="mentions-badge">${t.mentions} msgs</span>
          </div>

          <p class="tech-summary">${esc(t.summary)}</p>

          <div class="pros-cons">
            <div class="pc-box pc-pros">
              <span class="pc-title">✓ O que elogiaram</span>
              <ul>${t.pros.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
            </div>
            <div class="pc-box pc-cons">
              <span class="pc-title">✗ Críticas &amp; pontos de atenção</span>
              <ul>${t.cons.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
            </div>
          </div>

          <div class="tech-verdict">
            <strong>Veredito da galera:</strong> ${esc(t.verdict)}
          </div>
        </article>
      `
      )
      .join("");
  }

  /* FAQ */
  function renderFaqFilters(faqs) {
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
        renderFaqFilters(faqs);
        renderFaqList();
      });
    });
  }

  function renderFaqList(openId) {
    const q = norm(state.faqQuery);
    const filtered = state.data.faqs.filter((f) => {
      const catOk = state.faqCategory === "Todas" || f.category === state.faqCategory;
      if (!catOk) return false;
      if (!q) return true;
      const hay = norm([f.question, f.answer, f.category, ...f.answeredBy].join(" "));
      return hay.includes(q);
    });

    const host = document.getElementById("faqList");
    if (!filtered.length) {
      host.innerHTML = `<div class="empty-state">Nenhuma dúvida encontrada para esse filtro.</div>`;
      return;
    }

    host.innerHTML = filtered
      .map((f, idx) => {
        const shouldOpen = openId ? f.id === openId : idx === 0 && !q;
        return `
          <article class="faq-item ${shouldOpen ? "open" : ""}" id="${esc(f.id)}">
            <button class="faq-trigger" type="button" aria-expanded="${shouldOpen}">
              <span class="faq-q-wrap">
                <span class="pill pill-neutral">${esc(f.category)}</span>
                <span class="faq-q">${esc(f.question)}</span>
              </span>
              <span class="faq-chevron" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                  <path d="M6 9l6 6 6-6"></path>
                </svg>
              </span>
            </button>
            <div class="faq-body">
              <p class="faq-answer">${esc(f.answer)}</p>
              <div class="faq-credits">Baseado nas contribuições de: ${esc(f.answeredBy.join(", "))}</div>
            </div>
          </article>
        `;
      })
      .join("");

    host.querySelectorAll(".faq-trigger").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        const isOpen = item.classList.toggle("open");
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    });
  }

  /* Playbooks */
  function renderPlaybooks(playbooks) {
    document.getElementById("playbooksGrid").innerHTML = playbooks
      .map(
        (pb) => `
        <article class="playbook-card" id="pb-${esc(pb.id)}">
          <span class="pill pill-cyan">${esc(pb.badge)}</span>
          <h3>${esc(pb.title)}</h3>
          <span class="playbook-credits">${esc(pb.credits)}</span>
          <p class="playbook-intro">${esc(pb.intro)}</p>
          <div class="playbook-rules">
            ${pb.rules
              .map(
                (r) => `
                <div class="playbook-rule">
                  <strong>${esc(r.label)}</strong>
                  <p>${esc(r.text)}</p>
                </div>
              `
              )
              .join("")}
          </div>
        </article>
      `
      )
      .join("");
  }

  /* Stack & Resources */
  function renderTools(data) {
    document.getElementById("appsCount").textContent = `${data.gabrielStack.apps.length} itens`;
    document.getElementById("servicesCount").textContent = `${data.gabrielStack.services.length} itens`;

    document.getElementById("gabrielAppsList").innerHTML = data.gabrielStack.apps
      .map((a) => `<li><strong>${esc(a.name)}</strong><span>${esc(a.use)}</span></li>`)
      .join("");

    document.getElementById("gabrielServicesList").innerHTML = data.gabrielStack.services
      .map((s) => `<li><strong>${esc(s.name)}</strong><span>${esc(s.use)}</span></li>`)
      .join("");

    document.getElementById("communityResourcesGrid").innerHTML = data.communityResources
      .map((r) => {
        let hostLabel = r.url;
        try {
          hostLabel = new URL(r.url).hostname.replace(/^www\./, "");
        } catch {}
        return `
          <a class="resource-card" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
            <div class="resource-top">
              <span class="pill pill-neutral">${esc(r.category)}</span>
            </div>
            <h4>${esc(r.name)}</h4>
            <p>${esc(r.note)}</p>
            <span class="resource-link-hint">${esc(hostLabel)} ↗</span>
          </a>
        `;
      })
      .join("");

    document.getElementById("securityKitGrid").innerHTML = data.securityKit
      .map(
        (item) => `
        <a class="resource-card" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">
          <div class="resource-top">
            <span class="pill pill-amber">Open Source</span>
          </div>
          <h4>${esc(item.name)}</h4>
          <p>${esc(item.desc)}</p>
          <span class="resource-link-hint">github.com ↗</span>
        </a>
      `
      )
      .join("");

    document.querySelectorAll(".stack-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".stack-tab").forEach((t) => {
          t.classList.remove("active");
          t.setAttribute("aria-selected", "false");
        });
        document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
        tab.classList.add("active");
        tab.setAttribute("aria-selected", "true");
        document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
      });
    });
  }

  /* Projects */
  function renderProjectFilters(projects) {
    const cats = ["Todos", ...new Set(projects.map((p) => p.category))];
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
        renderProjectFilters(projects);
        renderProjects();
      });
    });
  }

  function renderProjects() {
    const filtered = state.data.projects.filter(
      (p) => state.projectCategory === "Todos" || p.category === state.projectCategory
    );

    document.getElementById("projectsGrid").innerHTML = filtered
      .map(
        (p) => `
        <article class="project-card">
          <div class="project-person">
            <div class="avatar" aria-hidden="true">${esc(initials(p.person))}</div>
            <div class="project-person-meta">
              <strong>${esc(p.person)}</strong>
              <span>${esc(p.role)} · ${esc(p.category)}</span>
            </div>
          </div>
          <h3 class="project-title">${esc(p.project)}</h3>
          <p class="project-desc">${esc(p.description)}</p>
          ${p.link ? `<a class="project-link" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Ver projeto / link ↗</a>` : ""}
          <div class="tags-row">
            ${p.stack.map((s) => `<span class="tag">${esc(s)}</span>`).join("")}
          </div>
        </article>
      `
      )
      .join("");
  }

  /* Analytics */
  function renderAnalytics(a) {
    window.InsightsCharts.renderDailyChart(document.getElementById("dailyChart"), a.daily);
    window.InsightsCharts.renderHourlyChart(document.getElementById("hourlyChart"), a.hourly);
    window.InsightsCharts.renderTopicsChart(document.getElementById("topicsChart"), a.topics);

    const maxContrib = Math.max(...a.topContributors.map((c) => c.messages), 1);
    document.getElementById("contributorsList").innerHTML = a.topContributors
      .map((c, idx) => {
        const pct = Math.round((c.messages / maxContrib) * 100);
        return `
          <div class="rank-row">
            <span class="rank-num">#${String(idx + 1).padStart(2, "0")}</span>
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

  /* Global Search Modal */
  function initGlobalSearch() {
    const modal = document.getElementById("searchModal");
    const input = document.getElementById("globalSearchInput");
    const resultsEl = document.getElementById("globalSearchResults");
    const openBtn = document.getElementById("openSearchBtn");

    function buildIndex() {
      const d = state.data;
      const items = [];
      d.technologies.forEach((t) =>
        items.push({
          type: "Tecnologia",
          title: t.name,
          text: `${t.summary} ${t.verdict} ${t.pros.join(" ")} ${t.cons.join(" ")}`,
          target: `#tech-${t.id}`,
          action: () => {
            state.techCategory = "Todas";
            state.techQuery = "";
            document.getElementById("techSearch").value = "";
            renderTechFilters(d.technologies);
            renderTechCards();
          },
        })
      );
      d.faqs.forEach((f) =>
        items.push({
          type: "FAQ",
          title: f.question,
          text: `${f.answer} ${f.answeredBy.join(" ")}`,
          target: `#${f.id}`,
          action: () => {
            state.faqCategory = "Todas";
            state.faqQuery = "";
            document.getElementById("faqSearch").value = "";
            renderFaqFilters(d.faqs);
            renderFaqList(f.id);
          },
        })
      );
      d.projects.forEach((p) =>
        items.push({
          type: "Projeto",
          title: `${p.person} — ${p.project}`,
          text: `${p.description} ${p.stack.join(" ")}`,
          target: "#projetos",
          action: () => {
            state.projectCategory = "Todos";
            renderProjectFilters(d.projects);
            renderProjects();
          },
        })
      );
      d.playbooks.forEach((pb) =>
        items.push({
          type: "Playbook",
          title: pb.title,
          text: `${pb.intro} ${pb.rules.map((r) => r.label + " " + r.text).join(" ")}`,
          target: `#pb-${pb.id}`,
        })
      );
      d.communityResources.forEach((r) =>
        items.push({
          type: "Link",
          title: r.name,
          text: `${r.category} — ${r.note}`,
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

    let index = [];

    function openModal() {
      if (!index.length && state.data) index = buildIndex();
      modal.hidden = false;
      modal.setAttribute("aria-hidden", "false");
      input.value = "";
      renderResults("");
      setTimeout(() => input.focus(), 20);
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
        resultsEl.innerHTML = `<div class="empty-state">Nenhum resultado encontrado para "${esc(rawQ)}".</div>`;
        return;
      }

      resultsEl.innerHTML = hits
        .map(
          (h, i) => `
          <button class="search-result" type="button" data-idx="${i}">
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
          const item = hits[Number(btn.dataset.idx)];
          closeModal();
          if (item.url) {
            window.open(item.url, "_blank", "noopener,noreferrer");
            return;
          }
          if (item.action) item.action();
          const targetEl = document.querySelector(item.target);
          if (targetEl) targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      });
    }

    openBtn.addEventListener("click", openModal);
    modal.querySelectorAll("[data-close-modal]").forEach((el) => el.addEventListener("click", closeModal));
    input.addEventListener("input", () => renderResults(input.value));

    document.addEventListener("keydown", (e) => {
      const tag = document.activeElement?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA";
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        openModal();
      } else if (e.key === "Escape" && !modal.hidden) {
        closeModal();
      }
    });
  }

  /* Init */
  async function boot() {
    initTheme();
    initGlobalSearch();

    try {
      const res = await fetch("./data/insights.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      state.data = data;

      renderKPIs(data.kpis);
      renderHighlights(data.highlights);
      renderTechFilters(data.technologies);
      renderTechCards();
      renderFaqFilters(data.faqs);
      renderFaqList();
      renderPlaybooks(data.playbooks);
      renderTools(data);
      renderProjectFilters(data.projects);
      renderProjects();
      renderAnalytics(data.analytics);

      document.getElementById("techSearch").addEventListener("input", (e) => {
        state.techQuery = e.target.value;
        renderTechCards();
      });
      document.getElementById("faqSearch").addEventListener("input", (e) => {
        state.faqQuery = e.target.value;
        renderFaqList();
      });
    } catch (err) {
      document.getElementById("kpiGrid").innerHTML =
        `<div class="empty-state">Não foi possível carregar os dados (${esc(err.message)}). Sirva o site via HTTP ou GitHub Pages.</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
