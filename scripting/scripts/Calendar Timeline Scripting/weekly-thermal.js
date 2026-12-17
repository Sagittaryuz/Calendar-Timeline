// The week and rolling viewport project the same weather and agenda timestamps.
const DAY_LIMIT = 5;
const ACCENTS = [['#B5ADF5', '#F1EAF8'], ['#F1EAF8', '#FFAF6C']];

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const channels = hex => hex.slice(1).match(/../g).map(n => parseInt(n, 16));
const mix = (a, b, t) => '#' + channels(a).map((v, i) =>
  Math.round(v + (channels(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
function temperatureColor(t) {
  const index = t < .5 ? 0 : 1;
  return mix(...ACCENTS[index], t * 2 - index);
}

export function planThermalWeek(days, weather, rain, items, focusIndex, maxGap, viewport = days[focusIndex]) {
  const lookup = new Map(weather.map(p => [p.timestamp, p.temperature]));
  const samples = [...lookup].sort((a, b) => a[0] - b[0]);
  const first = days[0].start, end = days.at(-1).end;
  const segments = [];
  for (let i = 1; i < samples.length; i++) {
    const [start, low] = samples[i - 1], [finish, high] = samples[i];
    if (start >= end || finish <= first || finish - start > maxGap) continue;
    segments.push({start, end: finish, low, high});
  }
  const at = (s, timestamp) => s.low + (s.high - s.low) * (timestamp - s.start) / (s.end - s.start);
  const scenes = days.map(day => {
    const curves = segments.filter(s => s.start < day.end && s.end > day.start).map(s => {
      const start = Math.max(s.start, day.start), end = Math.min(s.end, day.end);
      return {start, end, low: at(s, start), high: at(s, end)};
    });
    const readings = samples.filter(([t]) => t >= day.start && t < day.end)
      .map(([timestamp, temperature]) => ({timestamp, temperature}));
    const minimum = readings.reduce((a, b) => !a || b.temperature < a.temperature ? b : a, null);
    const maximum = readings.reduce((a, b) => !a || b.temperature > a.temperature ? b : a, null);
    const showers = rain.filter(r => r.timestamp >= day.start && r.timestamp < day.end)
      .flatMap(r => {
        const segment = curves.find(s => r.timestamp >= s.start && r.timestamp <= s.end);
        const reading = segment ? at(segment, r.timestamp) : lookup.get(r.timestamp);
        return Number.isFinite(reading) ? [{...r, temperature: reading}] : [];
      });
    const entries = items.filter(i => +i.start < day.end && +i.end > day.start)
      .sort((a, b) => Number(!!b.isOverdue) - Number(!!a.isOverdue) ||
        Number(b.kind === 'event') - Number(a.kind === 'event') || +a.start - +b.start);
    const charts = entries.slice(0, DAY_LIMIT).map(i => ({
      title: i.title, color: i.color, start: Math.max(+i.start, day.start), end: Math.min(+i.end, day.end),
    }));
    return {...day, curves, minimum, maximum, showers, charts, hidden: entries.length - charts.length};
  });
  const week = scenes.slice(0, 7);
  const temperatures = week.flatMap(d => [
    ...d.curves.flatMap(s => [s.low, s.high]), d.minimum?.temperature, d.maximum?.temperature,
  ]).filter(Number.isFinite);
  const minimum = temperatures.length ? Math.min(...temperatures) : null;
  const maximum = temperatures.length ? Math.max(...temperatures) : null;
  const visible = scenes.filter(day => day.start < viewport.end && day.end > viewport.start);
  return {week, day: week[focusIndex], viewport, visible, minimum, maximum,
    center: minimum === null ? null : (minimum + maximum) / 2};
}

export function renderThermalWeek(ctx, host, plan, layout, drawLens) {
  const {Rect, Point, Color, Font, Path} = host;
  const {width, height, inset, topMargin, bottomMargin, dateError} = layout;
  const top = Math.max(20, topMargin), bottom = height - Math.max(12, bottomMargin);
  const split = Math.round(height * .385), left = Math.max(24, inset), right = width - left;
  const dayWidth = (right - left) / plan.week.length;
  const upper = {top: top + 47, bottom: split - 40, rainBottom: split - 7, miniature: true};
  const lower = {top: split + 27, bottom: bottom - 81, rainBottom: bottom - 33, miniature: false};
  const {start: viewStart, end: viewEnd} = plan.viewport;
  const weekX = timestamp => {
    const index = plan.week.findIndex(day => timestamp >= day.start && timestamp < day.end);
    if (index < 0) return timestamp < plan.week[0].start ? left : right;
    const day = plan.week[index];
    return left + dayWidth * (index + (timestamp - day.start) / (day.end - day.start));
  };
  const lensLeft = weekX(viewStart), lensRight = weekX(viewEnd);
  const headerWindow = {x: lensLeft, y: top - 5, width: lensRight - lensLeft,
    height: split - top - 2, clipRight: right};
  drawLens(headerWindow);
  const projectView = t => left + (t - viewStart) / (viewEnd - viewStart) * (right - left);
  const dayBoundaries = plan.visible.filter(day => day.start > viewStart && day.start < viewEnd)
    .map(day => projectView(day.start));
  const text = (value, x, y, w, size, ink, font = Font.mediumSystemFont(size)) => {
    ctx.setFont(font);
    ctx.setTextColor(new Color(ink));
    ctx.setTextAlignedCenter();
    ctx.drawTextInRect(value, new Rect(x, y, w, size * 1.33));
  };
  const stroke = (x, y, x2, y2, color, thickness, alpha = 1) => {
    const path = new Path();
    path.move(new Point(x, y));
    path.addLine(new Point(x2, y2));
    ctx.setStrokeColor(new Color(color, alpha));
    ctx.setLineWidth(thickness);
    ctx.addPath(path);
    ctx.strokePath();
  };
  const fill = (x, y, w, h, color, alpha = 1) => {
    if (!(w > 0 && h > 0)) return;
    ctx.setFillColor(new Color(color, alpha));
    ctx.fillRect(new Rect(x, y, w, h));
  };

  function renderDay(day, x, w, band) {
    const range = band.miniature ? day : plan.viewport;
    const duration = range.end - range.start;
    const project = t => x + (t - range.start) / duration * w;
    const fraction = t => plan.maximum > plan.minimum ? clamp((t - plan.minimum) / (plan.maximum - plan.minimum), 0, 1) : .5;
    const yFor = t => band.bottom - fraction(t) * (band.bottom - band.top);
    const center = (band.top + band.bottom) / 2;
    const curves = day.curves.flatMap(s => {
      const start = Math.max(s.start, range.start), end = Math.min(s.end, range.end);
      if (!(end > start)) return [];
      const at = time => s.low + (s.high - s.low) * (time - s.start) / (s.end - s.start);
      return [{start, end, low: at(start), high: at(end)}];
    });
    for (const segment of curves) {
      const start = Math.max(segment.start, day.sunrise ?? Infinity);
      const end = Math.min(segment.end, day.sunset ?? -Infinity);
      if (!(end > start)) continue;
      const firstX = project(start), lastX = project(end);
      for (let px = firstX; px < lastX; px += 3) {
        const t = range.start + (px - x) / w * duration;
        const solar = Math.sin(Math.PI * clamp((t - day.sunrise) / (day.sunset - day.sunrise), 0, 1));
        const temp = segment.low + (segment.high - segment.low) * (t - segment.start) / (segment.end - segment.start);
        const y = yFor(temp), h = Math.min(band.rainBottom - y, (band.bottom - band.top) * .9);
        for (let layer = 0; layer < 4; layer++)
          fill(px, y + h * layer / 4, Math.min(3, lastX - px), h / 4, '#BD813D', solar * (.20 - layer * .045));
      }
    }
    for (const r of day.showers) {
      if (r.timestamp < range.start || r.timestamp >= range.end) continue;
      const px = project(r.timestamp), y = yFor(r.temperature);
      const strength = clamp(Math.log1p(r.amount) / 1.3, .26, 1);
      const length = Math.min(band.rainBottom - y, (band.miniature ? 17 : 36) * strength);
      if (length > 0) stroke(px, y + 1, px, y + length, '#57C9F5', band.miniature ? .95 : 1.4, .27 + strength * .32);
    }
    for (const s of curves) {
      const subdivisions = band.miniature ? 2 : 5;
      for (let part = 0; part < subdivisions; part++) {
        const a = part / subdivisions, b = (part + 1) / subdivisions;
        const t = s.low + (s.high - s.low) * a, u = s.low + (s.high - s.low) * b;
        stroke(project(s.start + (s.end - s.start) * a), yFor(t),
          project(s.start + (s.end - s.start) * b), yFor(u),
          temperatureColor(clamp(fraction((t + u) / 2), 0, 1)), band.miniature ? 2 : 3.1);
      }
    }

    // Same center for every day, independent of how its curve or its events vary.
    const step = band.miniature ? 5 : 32, h = band.miniature ? 2.6 : 29;
    day.charts.forEach((item, i) => {
      const start = project(Math.max(item.start, range.start)), finish = project(Math.min(item.end, range.end));
      const y = center + (i - (day.charts.length - 1) / 2) * step - h / 2;
      const barWidth = finish - start;
      if (!(barWidth > 0)) return;
      const color = /^#[\da-f]{6}$/i.test(item.color) ? item.color : '#A8B4C5';
      // Put the opaque foreground above the curve so it never crosses a title.
      fill(start, y, barWidth, h, color);
      if (!band.miniature && barWidth > 26 && item.title) {
        const [r, g, b] = channels(color).map(c => {
          const v = c / 255;
          return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
        });
        const ink = r * .2126 + g * .7152 + b * .0722 > .179 ? '#000000' : '#FFFFFF';
        const size = 20;
        const maxChars = Math.max(1, Math.floor((barWidth - 10) / (size * .54)));
        const title = Array.from(item.title);
        const value = title.length > maxChars ? title.slice(0, Math.max(0, maxChars - 1)).join('') + '…' : item.title;
        text(value, start + 4, y + 2, barWidth - 8, size, ink);
      }
    });

    const extrema = [day.minimum, day.maximum].filter((p, i, all) =>
      p && (i === 0 || p.temperature !== all[0]?.temperature));
    for (const p of extrema) {
      if (p.timestamp < range.start || p.timestamp >= range.end) continue;
      const y = yFor(p.temperature), px = project(p.timestamp), size = band.miniature ? 15 : 21;
      const labelLeft = clamp(px - size * 1.2, x, x + w - size * 2.4);
      ctx.setFillColor(new Color(temperatureColor(clamp(fraction(p.temperature), 0, 1))));
      ctx.fillEllipse(new Rect(px - 2.1, y - 2.1, 4.2, 4.2));
      const below = y >= center;
      text(Math.round(p.temperature) + '°', labelLeft, below ? y + 2 : y - size - 4, size * 2.4, size, '#FFFFFF');
    }
  }

  for (const [i, day] of plan.week.entries()) {
    const x = left + dayWidth * i;
    if (i) stroke(x, top + 7, x, split - 8, '#9DB2CF', 1, .35);
    text(day.label, x, top, dayWidth, Math.min(29, dayWidth / 4.3), day.ink, new Font('AvenirNext-DemiBold', Math.min(29, dayWidth / 4.3)));
    renderDay(day, x, dayWidth, upper);
  }
  stroke(left, split, right, split, '#9DB2CF', 1.1, .48);
  const ticks = new Map();
  for (const day of plan.visible) {
    const date = new Date(day.start);
    for (let hour = 0; hour < 24; hour += 2) {
      const at = +new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour);
      if (at >= viewStart && at < viewEnd && at >= day.start && at < day.end)
        ticks.set(at, {label: new Date(at).getHours() + 'h', boundary: at === day.start});
    }
  }
  if (plan.visible.at(-1)?.end === viewEnd) ticks.set(viewEnd, {label: '0h', boundary: true});
  for (const [at, tick] of ticks) {
    const x = projectView(at);
    if (!tick.boundary) stroke(x, split + 10, x, bottom - 27, '#B0C1D9', .8, .18);
    text(tick.label, x - 19, bottom - 23, 38, 20, tick.boundary ? '#FFFFFF' : '#ECF3FB');
  }
  for (const day of plan.visible) renderDay(day, left, right - left, lower);
  for (const x of dayBoundaries) stroke(x, split + 3, x, bottom - 27, '#C8D7ED', 2.4, .76);
  const hidden = plan.visible.reduce((total, day) => total + day.hidden, 0);
  if (hidden) text('+' + hidden, right - 48, split + 6, 48, 18, '#E4EAF5');
  if (dateError && plan.visible.every(day => !day.charts.length))
    text('Agenda indisponível', left, split + 13, right - left, 17, '#E4EAF5');
  return {headerWindow, split, dayBoundaries, weekCenterY: (upper.top + upper.bottom) / 2,
    dayCenterY: (lower.top + lower.bottom) / 2, legend: {x: left, y: bottom - 23, width: right - left, height: 23}};
}
