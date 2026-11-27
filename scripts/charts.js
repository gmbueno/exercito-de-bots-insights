// Lightweight crisp SVG charts for Exército de Bots Insights

window.InsightsCharts = (function () {
  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderDailyChart(container, daily) {
    const W = 520;
    const H = 240;
    const pad = { top: 28, right: 16, bottom: 44, left: 38 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;
    const maxVal = Math.max(...daily.map((d) => d.messages), 1);
    const step = innerW / daily.length;
    const barW = Math.min(54, step * 0.56);

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((f) => {
        const y = pad.top + innerH * (1 - f);
        const val = Math.round(maxVal * f);
        return `
          <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3 3" />
          <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.55" font-family="JetBrains Mono, monospace">${val}</text>
        `;
      })
      .join("");

    const bars = daily
      .map((d, i) => {
        const cx = pad.left + step * i + step / 2;
        const h = (d.messages / maxVal) * innerH;
        const y = pad.top + innerH - h;
        const isPeak = d.messages === maxVal;
        const fill = isPeak ? "url(#gradPeak)" : "url(#gradDaily)";
        return `
          <g class="chart-bar-group">
            <title>${esc(d.label)}: ${d.messages} mensagens · ${d.activeMembers} membros ativos (${esc(d.note)})</title>
            <rect x="${cx - barW / 2}" y="${y}" width="${barW}" height="${Math.max(4, h)}" rx="8" fill="${fill}" />
            <text x="${cx}" y="${y - 7}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor" font-family="JetBrains Mono, monospace">${d.messages}</text>
            <text x="${cx}" y="${H - 22}" text-anchor="middle" font-size="11" fill="currentColor" fill-opacity="0.82">${esc(d.date)}</text>
            <text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="9.5" fill="currentColor" fill-opacity="0.5">${d.activeMembers} ativos</text>
          </g>
        `;
      })
      .join("");

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de mensagens por dia">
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
  }

  function renderHourlyChart(container, hourly) {
    const W = 520;
    const H = 240;
    const pad = { top: 24, right: 12, bottom: 34, left: 34 };
    const innerW = W - pad.left - pad.right;
    const innerH = H - pad.top - pad.bottom;
    const maxVal = Math.max(...hourly.map((d) => d.messages), 1);
    const step = innerW / hourly.length;
    const barW = Math.max(8, step * 0.66);

    const gridLines = [0, 0.5, 1]
      .map((f) => {
        const y = pad.top + innerH * (1 - f);
        const val = Math.round(maxVal * f);
        return `
          <line x1="${pad.left}" y1="${y}" x2="${W - pad.right}" y2="${y}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3 3" />
          <text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity="0.55" font-family="JetBrains Mono, monospace">${val}</text>
        `;
      })
      .join("");

    const bars = hourly
      .map((d, i) => {
        const cx = pad.left + step * i + step / 2;
        const h = (d.messages / maxVal) * innerH;
        const y = pad.top + innerH - h;
        const isHot = d.messages >= 160;
        const fill = isHot ? "#22d3ee" : "#10b981";
        const opacity = d.messages === 0 ? 0.12 : isHot ? 0.95 : 0.65;
        const label = d.hour % 3 === 0 ? `${String(d.hour).padStart(2, "0")}h` : "";
        return `
          <g>
            <title>${String(d.hour).padStart(2, "0")}h–${String((d.hour + 1) % 24).padStart(2, "0")}h: ${d.messages} mensagens</title>
            <rect x="${cx - barW / 2}" y="${d.messages ? y : pad.top + innerH - 2}" width="${barW}" height="${Math.max(2, h)}" rx="4" fill="${fill}" fill-opacity="${opacity}" />
            ${label ? `<text x="${cx}" y="${H - 12}" text-anchor="middle" font-size="10" fill="currentColor" fill-opacity="0.65" font-family="JetBrains Mono, monospace">${label}</text>` : ""}
          </g>
        `;
      })
      .join("");

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de mensagens por hora">
        ${gridLines}
        ${bars}
      </svg>
    `;
  }

  function renderTopicsChart(container, topics) {
    const items = topics.slice(0, 12);
    const maxVal = Math.max(...items.map((t) => t.messages), 1);
    const rowH = 30;
    const W = 980;
    const labelW = 210;
    const valW = 54;
    const barAreaW = W - labelW - valW - 16;
    const H = items.length * rowH + 14;

    const rows = items
      .map((t, i) => {
        const y = 8 + i * rowH;
        const w = Math.max(8, (t.messages / maxVal) * barAreaW);
        const color = i < 3 ? "url(#gradTopicHot)" : "url(#gradTopic)";
        return `
          <g>
            <title>${esc(t.name)}: ${t.messages} mensagens</title>
            <text x="${labelW - 12}" y="${y + 15}" text-anchor="end" font-size="12.5" font-weight="500" fill="currentColor" fill-opacity="0.88">${esc(t.name)}</text>
            <rect x="${labelW}" y="${y + 4}" width="${barAreaW}" height="14" rx="7" fill="currentColor" fill-opacity="0.06" />
            <rect x="${labelW}" y="${y + 4}" width="${w}" height="14" rx="7" fill="${color}" />
            <text x="${labelW + w + 10}" y="${y + 15}" font-size="11.5" font-weight="600" fill="currentColor" fill-opacity="0.78" font-family="JetBrains Mono, monospace">${t.messages}</text>
          </g>
        `;
      })
      .join("");

    container.innerHTML = `
      <svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de temas mais debatidos">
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
  }

  return { renderDailyChart, renderHourlyChart, renderTopicsChart };
})();
