// Heatmap-Darstellung (Reihen ⋅ Faktoren), für Schüler:innen und Lehrperson
(function () {
  let tip = null;
  function tooltip() {
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'tooltip hidden';
      document.body.appendChild(tip);
    }
    return tip;
  }

  // cell(factKey) => { cls, style, text, tip }
  function render(container, reihen, op, cell) {
    const rows = reihen.slice().sort((a, b) => a - b);
    let html = '<div class="heatmap-wrap"><table class="heatmap"><thead><tr><th></th>';
    for (let f = 1; f <= 10; f++) html += '<th>' + (op === 'm' ? '⋅ ' + f : f) + '</th>';
    html += '</tr></thead><tbody>';
    let prev = null;
    for (const r of rows) {
      const sep = prev !== null && prev <= 10 && r > 10;
      html += '<tr' + (sep ? ' class="sep"' : '') + '><th>' + (op === 'm' ? r + 'er' : ': ' + r) + '</th>';
      for (let f = 1; f <= 10; f++) {
        const k = Facts.key(op, r, f);
        const c = cell(k) || {};
        html += '<td class="' + (c.cls || '') + '"' + (c.style ? ' style="' + c.style + '"' : '') +
          ' data-tip="' + Facts.escapeHtml(c.tip || '') + '"' + (c.click ? ' data-fact="' + k + '"' : '') + '>' +
          (c.text != null ? c.text : '') + '</td>';
      }
      html += '</tr>';
      prev = r;
    }
    html += '</tbody></table></div>';
    container.innerHTML = html;

    const t = tooltip();
    container.querySelectorAll('td[data-tip]').forEach(td => {
      const show = e => {
        if (!td.dataset.tip) return;
        t.innerHTML = td.dataset.tip;
        t.classList.remove('hidden');
        const x = (e.touches ? e.touches[0].clientX : e.clientX);
        const y = (e.touches ? e.touches[0].clientY : e.clientY);
        t.style.left = Math.min(x + 12, window.innerWidth - 270) + 'px';
        t.style.top = (y + 14) + 'px';
      };
      td.addEventListener('mousemove', show);
      td.addEventListener('touchstart', show, { passive: true });
      td.addEventListener('mouseleave', () => t.classList.add('hidden'));
    });
    document.addEventListener('scroll', () => t.classList.add('hidden'), { passive: true, once: true });
  }

  window.Heatmap = { render };
})();
