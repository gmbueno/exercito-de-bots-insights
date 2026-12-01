// Interactive crisp SVG charts with floating hover tooltip

window.InsightsCharts = (function () {
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bindTooltips(svg, onTopicClick) {
    const tip = document.getElementById("chartTooltip");
    if (!tip) return;

    svg.querySelectorAll("[data-tip-title]").forEach((el) => {
      el.addEventListener("mouseenter", (e) => {
        tip.innerHTML = `<strong>${esc(el.dataset.tipTitle)}</strong><span>${esc(el.dataset.tipSub || "")}</span>`;
        tip.hidden = false;
        positionTooltip(e, tip);
      });
      el.addEventListener("mousemove", (e) => positionTooltip(e, tip));
      el.addEventListener("mouseleave", () => {
        tip.hidden = true;
      });
      if (el.dataset.techId && onTopicClick) {
        el.addEventListener("click", () => {
          tip.hidden = true;
          onTopicClick(el.dataset.techId);
        });
      }
    });
  }

  function positionTooltip(e, tip) {
    const pad = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = tip.getBoundingClientRect();
    let x = e.clientX + pad;
    let y = e.clientY + pad;
    if (x + rect.width > vw - 10) x = e.clientX - rect.width - pad;
    if (y + rect.height > vh - 10) y = e.clientY - rect.height - pad;
    tip.style.left = `${Math.max(8, x)}px`;
    tip.style.top = `${Math.max(8, y)}px`;
  }

  function renderDailyChart(container, daily) {
    const W = 520;
    const H = 228;
    const pad = { top: 26, right: 16, bottom: 42, left: 36 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;
    const maxVal = Math.max(...daily.map((d) => d.messages), 1);
    const step = innerW / daily.length;
    const barW = Math.min(52, step * 0.56);
    const compact = daily.length > 7;
    const labelEvery = Math.ceil(daily.length / 7);

    const gridLines = [0, 0.5, 1]
      .map((f) => {
        const y = pad.top + innerH * (1 - f);
        const val = Math.round(maxVal * f);
        return `
          <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3 3" />
          <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.52" font-family="IBM Plex Mono, monospace">${val}</text>
        `;
      })
      .join("");

    const bars = daily
      .map((d, i) => {
        const cx = pad.left + step * i + step / 2;
        const h = (d.messages / maxVal) * innerH;
        const y = pad.top + innerH - h;
        const isPeak = d.messages === maxVal;
        const last = daily.length - 1;
        const showDate = i === last || (i % labelEvery === 0 && i + labelEvery - 1 < last);
        const fill = isPeak ? "url(#gradPeak)" : "url(#gradDaily)";
        return `
          <g class="chart-bar-hit" data-tip-title="${esc(d.label)}: ${d.messages} msgs" data-tip-sub="${d.activeMembers} ativos · ${esc(d.note)}">
            <title>${esc(d.label)} · ${d.messages} mensagens · ${d.activeMembers} remetentes</title>
            <rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${Math.max(4, h)}" rx="7" fill="${fill}" />
            ${!compact || isPeak ? `<text x="${cx}" y="${y - 7}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor" font-family="IBM Plex Mono, monospace">${d.messages}</text>` : ""}
            ${showDate ? `<text x="${cx}" y="${H - 21}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.82">${esc(d.date)}</text>` : ""}
            ${!compact ? `<text x="${cx}" y="${H - 7}" text-anchor="middle" font-size="9.5" fill="currentColor" fill-opacity="0.5">${d.activeMembers} ativos</text>` : ""}
          </g>
        `;
      })
      .join("");

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mensagens por dia">
        <defs>
          <linearGradient id="gradDaily" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10b981" />
            <stop offset="100%" stop-color="#0891b2" stop-opacity="0.72" />
          </linearGradient>
          <linearGradient id="gradPeak" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#34d399" />
            <stop offset="100%" stop-color="#22d3ee" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${bars}
      </svg>
    `;
    bindTooltips(container.querySelector("svg"));
  }

  function renderHourlyChart(container, hourly) {
    const W = 520;
    const H = 228;
    const pad = { top: 24, right: 12, bottom: 32, left: 34 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;
    const maxVal = Math.max(...hourly.map((d) => d.messages), 1);
    const step = innerW / hourly.length;
    const barW = Math.max(8, step * 0.66);
    const peakHour = hourly.slice(0, -2).reduce((best, _, i) => {
      const total = hourly[i].messages + hourly[i + 1].messages + hourly[i + 2].messages;
      return total > best.total ? { i, total } : best;
    }, { i: 0, total: 0 }).i;

    const gridLines = [0, 0.5, 1]
      .map((f) => {
        const y = pad.top + innerH * (1 - f);
        const val = Math.round(maxVal * f);
        return `
          <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3 3" />
          <text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.52" font-family="IBM Plex Mono, monospace">${val}</text>
        `;
      })
      .join("");

    const bars = hourly
      .map((d, i) => {
        const cx = pad.left + step * i + step / 2;
        const h = (d.messages / maxVal) * innerH;
        const y = pad.top + innerH - h;
        const isHot = i >= peakHour && i < peakHour + 3;
        const fill = isHot ? "#22d3ee" : "#10b981";
        const opacity = d.messages === 0 ? 0.14 : isHot ? 0.95 : 0.62;
        const label = d.hour % 3 === 0 ? `${String(d.hour).padStart(2, "0")}h` : "";
        const range = `${String(d.hour).padStart(2, "0")}h às ${String((d.hour + 1) % 24).padStart(2, "0")}h`;
        return `
          <g class="chart-bar-hit" data-tip-title="${range}" data-tip-sub="${d.messages} mensagens (horário de Brasília)">
            <rect x="${cx - barW / 2}" y="${d.messages ? y : pad.top + innerH - 2}" width="${barW}" height="${Math.max(2, h)}" rx="4" fill="${fill}" fill-opacity="${opacity}" />
            ${label ? `<text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity="0.62" font-family="IBM Plex Mono, monospace">${label}</text>` : ""}
          </g>
        `;
      })
      .join("");

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mensagens por hora">
        ${gridLines}
        ${bars}
      </svg>
    `;
    bindTooltips(container.querySelector("svg"));
  }

  function renderTopicsChart(container, topics, onTopicClick) {
    const items = topics.slice(0, 12);
    const maxVal = Math.max(...items.map((t) => t.messages), 1);
    const rowH = 30;
    const W = 980;
    const labelW = 220;
    const valW = 70;
    const barAreaW = W - labelW - valW - 16;
    const H = items.length * rowH + 10;

    const rows = items
      .map((t, i) => {
        const y = 6 + i * rowH;
        const w = Math.max(8, (t.messages / maxVal) * barAreaW);
        const color = i < 3 ? "url(#gradTopicHot)" : "url(#gradTopic)";
        const clickable = Boolean(t.techId);
        const sub = clickable ? `${t.messages} mensagens · clique para abrir prós e contras` : `${t.messages} mensagens no período`;
        return `
          <g class="${clickable ? "chart-bar-hit" : ""}" data-tip-title="${esc(t.name)}" data-tip-sub="${esc(sub)}" ${clickable ? `data-tech-id="${esc(t.techId)}"` : ""}>
            <text x="${labelW - 12}" y="${y + 15}" text-anchor="end" font-size="12.5" font-weight="500" fill="currentColor" fill-opacity="${clickable ? "0.92" : "0.72"}">${esc(t.name)}</text>
            <rect x="${labelW}" y="${y + 4}" width="${barAreaW}" height="14" rx="7" fill="currentColor" fill-opacity="0.06" />
            <rect x="${labelW}" y="${y + 4}" width="${w}" height="14" rx="7" fill="${color}" />
            <text x="${labelW + w + 10}" y="${y + 15}" font-size="11.5" font-weight="600" fill="currentColor" fill-opacity="0.82" font-family="IBM Plex Mono, monospace">${t.messages}${clickable ? " ↗" : ""}</text>
          </g>
        `;
      })
      .join("");

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Assuntos mais citados">
        <defs>
          <linearGradient id="gradTopicHot" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#10b981" />
            <stop offset="100%" stop-color="#22d3ee" />
          </linearGradient>
          <linearGradient id="gradTopic" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#0891b2" stop-opacity="0.82" />
            <stop offset="100%" stop-color="#a78bfa" stop-opacity="0.82" />
          </linearGradient>
        </defs>
        ${rows}
      </svg>
    `;
    bindTooltips(container.querySelector("svg"), onTopicClick);
  }

  return { renderDailyChart, renderHourlyChart, renderTopicsChart };
})();
