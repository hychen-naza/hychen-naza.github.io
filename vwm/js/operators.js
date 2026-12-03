/* Interactive version of the paper's teacher-usage slope chart (EgoBench):
   one segment per method from target-room (Tgt) to novel-room (Nov) success.
   Numbers are the paper's, copied from figure_plot/teacher_usage_plot/
   make_teacher_usage.py. Hover or tap a line, point or legend entry to see
   the values; that method is highlighted in all three panels. */
(function () {
  "use strict";
  const root = document.getElementById("op-chart");
  if (!root) return;

  const TASKS = ["Open Drawer", "Unload Cans", "Stack Can"];
  const METHODS = [
    { name: "Real only",        color: "#8a8a85", tgt: [75.3, 88.0, 58.7], nov: [0.0, 0.7, 21.4] },
    { name: "Filter BC (ours)", color: "#2a78d6", tgt: [80.0, 88.0, 72.7], nov: [67.3, 75.3, 55.3], ours: true },
    { name: "DAgger",           color: "#1baf7a", tgt: [64.0, 96.0, 50.0], nov: [32.0, 58.7, 43.3] },
    { name: "Res. RL",          color: "#eb6834", tgt: [80.0, 86.0, 52.0], nov: [0.7, 0.0, 25.3] },
    { name: "PPO",              color: "#f29472", tgt: [70.0, 80.0, 88.0], nov: [0.0, 0.0, 22.7] },
    { name: "GRPO",             color: "#f8c0ad", tgt: [56.0, 60.0, 66.0], nov: [0.0, 0.0, 11.3] },
  ];

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const fmt = v => (Math.round(v * 10) / 10).toFixed(1) + "%";

  // ---- legend (also a hover/tap target)
  const legend = document.createElement("div");
  legend.className = "op-legend";
  METHODS.forEach((m, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "op-legend__item";
    b.dataset.m = i;
    b.innerHTML = `<span class="op-legend__sw" style="background:${m.color}"></span>${m.name}`;
    legend.appendChild(b);
  });
  root.appendChild(legend);

  // ---- chart
  const W = 900, H = 330, padL = 48, padR = 10, padT = 34, padB = 40, gap = 26;
  const pw = (W - padL - padR - gap * 2) / 3, ph = H - padT - padB;
  const y = v => padT + ph * (1 - v / 100);
  const scroller = document.createElement("div");
  scroller.className = "op-scroll";
  root.appendChild(scroller);
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "op-svg", role: "img",
    "aria-label": "Target-room to novel-room success for six methods on three EgoBench tasks" }, scroller);

  const lines = []; // {g, m, t}
  TASKS.forEach((task, t) => {
    const x0 = padL + t * (pw + gap);
    const xa = x0 + pw * 0.2, xb = x0 + pw * 0.8;
    const g = el("g", {}, svg);
    [0, 25, 50, 75, 100].forEach(v => {
      el("line", { x1: x0, x2: x0 + pw, y1: y(v), y2: y(v), class: "op-grid" }, g);
      if (t === 0) {
        const tx = el("text", { x: x0 - 8, y: y(v) + 4, class: "op-tick", "text-anchor": "end" }, g);
        tx.textContent = v;
      }
    });
    const title = el("text", { x: x0 + pw / 2, y: padT - 14, class: "op-title", "text-anchor": "middle" }, g);
    title.textContent = task;
    [["Tgt", xa], ["Nov", xb]].forEach(([s, x]) => {
      const tx = el("text", { x, y: H - padB + 22, class: "op-tick", "text-anchor": "middle" }, g);
      tx.textContent = s;
    });
    // draw ours last so it sits on top
    const order = METHODS.map((m, i) => i).sort((a, b) => (METHODS[a].ours ? 1 : 0) - (METHODS[b].ours ? 1 : 0));
    order.forEach(i => {
      const m = METHODS[i];
      const lg = el("g", { class: "op-line", "data-m": i, "data-t": t, tabindex: 0 }, g);
      const p = { x1: xa, y1: y(m.tgt[t]), x2: xb, y2: y(m.nov[t]) };
      el("line", Object.assign({ class: "op-hit" }, p), lg);
      el("line", Object.assign({ class: "op-seg", stroke: m.color }, p), lg);
      el("circle", { cx: xa, cy: p.y1, r: 4.5, fill: m.color, class: "op-dot" }, lg);
      el("circle", { cx: xb, cy: p.y2, r: 4.5, fill: m.color, class: "op-dot" }, lg);
      lines.push({ g: lg, m: i, t });
    });
  });
  const yl = el("text", { x: 14, y: padT + ph / 2, class: "op-ylabel", "text-anchor": "middle",
    transform: `rotate(-90 14 ${padT + ph / 2})` }, svg);
  yl.textContent = "Success (%)";

  // ---- tooltip
  const tip = document.createElement("div");
  tip.className = "op-tip";
  tip.hidden = true;
  root.appendChild(tip);

  function highlight(mi) {
    root.classList.toggle("is-focus", mi != null);
    lines.forEach(l => l.g.classList.toggle("is-on", l.m === mi));
    legend.querySelectorAll(".op-legend__item").forEach(b =>
      b.classList.toggle("is-on", Number(b.dataset.m) === mi));
  }
  function showTip(mi, ti, clientX, clientY) {
    const m = METHODS[mi];
    const rows = (ti == null ? TASKS.map((_, k) => k) : [ti]).map(k => {
      const d = m.nov[k] - m.tgt[k];
      return `<tr><th>${TASKS[k]}</th><td>${fmt(m.tgt[k])}</td><td>${fmt(m.nov[k])}</td>
        <td class="op-tip__d">${d >= 0 ? "+" : "&minus;"}${Math.abs(d).toFixed(1)}</td></tr>`;
    }).join("");
    tip.innerHTML = `<div class="op-tip__h"><span class="op-legend__sw" style="background:${m.color}"></span>${m.name}</div>
      <table><thead><tr><th></th><th>Tgt</th><th>Nov</th><th>&Delta;</th></tr></thead><tbody>${rows}</tbody></table>`;
    tip.hidden = false;
    const r = root.getBoundingClientRect();
    let x = clientX - r.left + 14, yy = clientY - r.top + 14;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    if (x + tw > r.width) x = clientX - r.left - tw - 14;
    if (x < 0) x = 4;
    if (yy + th > r.height) yy = clientY - r.top - th - 14;
    tip.style.left = x + "px";
    tip.style.top = Math.max(0, yy) + "px";
  }
  function clear() { highlight(null); tip.hidden = true; }

  lines.forEach(l => {
    const on = e => { highlight(l.m); showTip(l.m, l.t, e.clientX, e.clientY); };
    l.g.addEventListener("pointerenter", on);
    l.g.addEventListener("pointermove", on);
    l.g.addEventListener("pointerleave", clear);
    l.g.addEventListener("focus", () => {
      const b = l.g.getBoundingClientRect();
      highlight(l.m); showTip(l.m, l.t, b.right, b.top);
    });
    l.g.addEventListener("blur", clear);
  });
  legend.querySelectorAll(".op-legend__item").forEach(b => {
    const mi = Number(b.dataset.m);
    const on = () => {
      const r = b.getBoundingClientRect();
      highlight(mi); showTip(mi, null, r.left, r.bottom);
    };
    b.addEventListener("pointerenter", on);
    b.addEventListener("focus", on);
    b.addEventListener("pointerleave", clear);
    b.addEventListener("blur", clear);
  });
  svg.addEventListener("pointerdown", e => { if (e.target === svg) clear(); });
})();

/* Interactive version of the dream-scaling figure (EgoBench): success against the
   number of dream demonstrations, target room vs novel rooms. Values at 0 and 100
   dreams are the table's exact numbers; the others are the paper figure's labels. */
(function () {
  "use strict";
  const root = document.getElementById("sc-chart");
  if (!root) return;

  const XS = [0, 10, 50, 100, 150];
  const TASKS = [
    { name: "Open Drawer", tgt: [75.3, 93, 85, 80.0, 69], nov: [0.0, 38, 55, 67.3, 63] },
    { name: "Stack Can",   tgt: [58.7, 74, 64, 72.7, 75], nov: [21.4, 17, 46, 55.3, 52] },
    { name: "Unload Cans", tgt: [88.0, 93, 97, 88.0, 85], nov: [0.7, 17, 71, 75.3, 76] },
  ];
  const SERIES = [
    { key: "tgt", name: "Target room", color: "#2a78d6", shape: "circle" },
    { key: "nov", name: "Novel rooms", color: "#eb6834", shape: "square" },
  ];

  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const fmt = v => (Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1)) + "%";

  const legend = document.createElement("div");
  legend.className = "op-legend op-legend--static";
  legend.innerHTML = SERIES.map(s =>
    `<span class="op-legend__item"><span class="op-legend__sw op-legend__sw--${s.shape}" style="background:${s.color}"></span>${s.name}</span>`).join("");
  root.appendChild(legend);

  const W = 900, H = 356, padL = 60, padR = 14, padT = 52, padB = 52, gap = 40;
  const pw = (W - padL - padR - gap * 2) / 3, ph = H - padT - padB;
  const y = v => padT + ph * (1 - v / 100);
  const scroller = document.createElement("div");
  scroller.className = "op-scroll";
  root.appendChild(scroller);
  const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "op-svg", role: "img",
    "aria-label": "Success rate against number of dream demonstrations, target room and novel rooms, three EgoBench tasks" }, scroller);

  const tip = document.createElement("div");
  tip.className = "op-tip";
  tip.hidden = true;
  root.appendChild(tip);

  TASKS.forEach((task, t) => {
    const x0 = padL + t * (pw + gap);
    const xi = v => x0 + 34 + (pw - 46) * v / 150;
    const g = el("g", {}, svg);
    [0, 25, 50, 75, 100].forEach(v => {
      el("line", { x1: x0, x2: x0 + pw, y1: y(v), y2: y(v), class: "op-grid" }, g);
      if (t === 0) el("text", { x: x0 - 8, y: y(v) + 4, class: "op-tick", "text-anchor": "end" }, g).textContent = v;
    });
    el("text", { x: x0 + pw / 2, y: padT - 30, class: "op-title", "text-anchor": "middle" }, g).textContent = task.name;
    XS.forEach(v => el("text", { x: xi(v), y: H - padB + 20, class: "op-tick", "text-anchor": "middle" }, g).textContent = v);
    el("text", { x: x0 + pw / 2, y: H - 8, class: "op-xlabel", "text-anchor": "middle" }, g).textContent = "# dream demos";

    const guide = el("line", { x1: 0, x2: 0, y1: padT - 4, y2: padT + ph, class: "sc-guide", visibility: "hidden" }, g);
    const marks = [];
    SERIES.forEach(s => {
      const vals = task[s.key];
      el("polyline", { points: XS.map((v, k) => `${xi(v)},${y(vals[k])}`).join(" "),
        class: "op-seg", stroke: s.color, fill: "none" }, g);
      XS.forEach((v, k) => {
        const cx = xi(v), cy = y(vals[k]);
        const m = s.shape === "circle"
          ? el("circle", { cx, cy, r: 4.5, fill: s.color, class: "op-dot" }, g)
          : el("rect", { x: cx - 4.5, y: cy - 4.5, width: 9, height: 9, rx: 1.5, fill: s.color, class: "op-dot" }, g);
        marks.push({ k, m });
        // always-on value label: target above its point, novel below (above if near 0)
        const v0 = vals[k];
        const above = s.key === "tgt" || v0 < 10;
        // x=0 and x=10 sit close together: push the 0 label left and the 10 label right
        let lx = cx, ly = above ? cy - 10 : cy + 19, anchor = "middle";
        if (k === 0) { lx = cx - 9; ly = cy + 4; anchor = "end"; }
        else if (k === 1) { lx = cx + 8; ly = above ? cy - 6 : cy + 14; anchor = "start"; }
        el("text", { x: lx, y: ly, class: "sc-label", "text-anchor": anchor,
          fill: s.color }, g).textContent = Math.round(v0);
      });
    });

    // one hover band per x step, splitting at the midpoints between steps
    XS.forEach((v, k) => {
      const left = k === 0 ? x0 : (xi(XS[k - 1]) + xi(v)) / 2;
      const right = k === XS.length - 1 ? x0 + pw : (xi(v) + xi(XS[k + 1])) / 2;
      const band = el("rect", { x: left, y: padT - 4, width: right - left, height: ph + 4,
        class: "sc-band", tabindex: 0 }, g);
      const on = (cx, cy) => {
        guide.setAttribute("x1", xi(v)); guide.setAttribute("x2", xi(v));
        guide.setAttribute("visibility", "visible");
        marks.forEach(o => o.m.classList.toggle("is-on", o.k === k));
        tip.innerHTML = `<div class="op-tip__h">${task.name} &middot; ${v} dream demos</div>
          <table><tbody>${SERIES.map(s => `<tr><th><span class="op-legend__sw op-legend__sw--${s.shape}" style="background:${s.color}"></span>${s.name}</th><td>${fmt(task[s.key][k])}</td></tr>`).join("")}</tbody></table>`;
        tip.hidden = false;
        const r = root.getBoundingClientRect();
        let x = cx - r.left + 14, yy = cy - r.top + 14;
        if (x + tip.offsetWidth > r.width) x = cx - r.left - tip.offsetWidth - 14;
        if (yy + tip.offsetHeight > r.height) yy = cy - r.top - tip.offsetHeight - 14;
        tip.style.left = Math.max(4, x) + "px"; tip.style.top = Math.max(0, yy) + "px";
      };
      const off = () => { guide.setAttribute("visibility", "hidden"); marks.forEach(o => o.m.classList.remove("is-on")); tip.hidden = true; };
      band.addEventListener("pointerenter", e => on(e.clientX, e.clientY));
      band.addEventListener("pointermove", e => on(e.clientX, e.clientY));
      band.addEventListener("pointerleave", off);
      band.addEventListener("focus", () => { const b = band.getBoundingClientRect(); on(b.right, b.top + 40); });
      band.addEventListener("blur", off);
    });
  });
  el("text", { x: 14, y: padT + ph / 2, class: "op-ylabel", "text-anchor": "middle",
    transform: `rotate(-90 14 ${padT + ph / 2})` }, svg).textContent = "Success (%)";
})();
