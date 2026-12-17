// The week and rolling viewport project the same weather and agenda timestamps.
const DAY_LIMIT = 5;
const TITLE_LIMIT = 30;
let graphemes;
const ACCENTS = [['#B5ADF5', '#F1EAF8'], ['#F1EAF8', '#FFAF6C']];

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const channels = hex => hex.slice(1).match(/../g).map(n => parseInt(n, 16));
const mix = (a, b, t) => '#' + channels(a).map((v, i) =>
  Math.round(v + (channels(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
function temperatureColor(t) {
  const index = t < .5 ? 0 : 1;
  return mix(...ACCENTS[index], t * 2 - index);
}

function chartPriority(item) {
  if (item.isBirthday) return 6;
  if (item.kind === 'reminder') return item.isOverdue ? 1 : item.financial ? 2 : 3;
  if (item.isHoliday) return 4;
  return item.isAllDay ? 5 : 0;
}

function dateCharts(entries, day, viewport, used, hiddenKeys) {
  const charts = [], hiddenItems = [];
  for (const item of entries) {
    const start = Math.max(+item.start, day.start), end = Math.min(+item.end, day.end);
    if (viewport && (start >= viewport.end || end <= viewport.start)) continue;
    const identity = String(item.identifier ?? item.title) + ':' + (+item.start);
    const slot = item.isBirthday ? DAY_LIMIT - 1 : charts.length;
    if (charts.length >= DAY_LIMIT || charts.some(chart => chart.slot === slot) ||
        (used && used.size >= DAY_LIMIT && !used.has(identity))) {
      if (!used?.has(identity) && !hiddenKeys?.has(identity)) {
        hiddenKeys?.add(identity);
        hiddenItems.push(item);
      }
      continue;
    }
    charts.push({...item, identity, start, end, slot});
    used?.add(identity);
  }
  return {charts, hiddenItems, hidden:hiddenItems.length};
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
      .sort((a,b) => chartPriority(a) - chartPriority(b) ||
        (a.kind === 'event' && b.kind === 'event' ? +a.start - +b.start || +a.end - +b.end : 0));
    return {...day, curves, minimum, maximum, showers, entries};
  });
  const week = scenes.slice(0, 7).map(day => ({...day,...dateCharts(day.entries,day)}));
  const temperatures = week.flatMap(d => [
    ...d.curves.flatMap(s => [s.low, s.high]), d.minimum?.temperature, d.maximum?.temperature,
  ]).filter(Number.isFinite);
  const minimum = temperatures.length ? Math.min(...temperatures) : null;
  const maximum = temperatures.length ? Math.max(...temperatures) : null;
  const used = new Set(), hiddenKeys = new Set();
  const visible = scenes.filter(day => day.start < viewport.end && day.end > viewport.start)
    .map(day => ({...day,...dateCharts(day.entries,day,viewport,used,hiddenKeys)}));
  return {week, day: week[focusIndex], viewport, visible, minimum, maximum,
    center: minimum === null ? null : (minimum + maximum) / 2};
}

function limitTitle(title) {
  const text = title.normalize('NFC').toLocaleUpperCase('pt-BR');
  graphemes ??= typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('pt-BR', {granularity:'grapheme'}) : false;
  const parts = graphemes ? Array.from(graphemes.segment(text), p => p.segment) : Array.from(text);
  return parts.length > TITLE_LIMIT ? parts.slice(0, TITLE_LIMIT-1).join('').trimEnd() + '…' : text;
}

export function renderThermalWeek(ctx, host, plan, layout, styles) {
  const {Rect, Point, Color, Font, Path} = host;
  const {width, height, inset, topMargin, bottomMargin, dateError, dividerWidth, chartGap} = layout;
  const top = Math.max(20, topMargin), bottom = height - Math.max(12, bottomMargin);
  const split = Math.round(height * .385), left = inset, right = width - left;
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
  styles.lens(headerWindow);
  const projectView = t => left + (t - viewStart) / (viewEnd - viewStart) * (right - left);
  const dayBoundaries = plan.visible.filter(day => day.start > viewStart && day.start < viewEnd)
    .map(day => projectView(day.start));
  const titleItems = [], timelineBadges = [], weekdayHeadings = [];
  let unplacedOverflow = 0;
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
      // Clip only the upper edge to the curve. Every column fades to the
      // same horizontal baseline, independent of the temperature height.
      const layers = 14, step = (band.rainBottom - band.top) / layers;
      for (let px = firstX; px < lastX; px += 4) {
        const t = range.start + (px - x) / w * duration;
        const solar = Math.sin(Math.PI * clamp((t - day.sunrise) / (day.sunset - day.sunrise), 0, 1));
        const temp = segment.low + (segment.high - segment.low) * (t - segment.start) / (segment.end - segment.start);
        const curveY = yFor(temp);
        for (let layer = 0; layer < layers; layer++) {
          const bandStart = band.top + step * layer, bandEnd = bandStart + step;
          const y = Math.max(curveY, bandStart);
          const alpha = solar * .29 * (1 - (layer + .5) / layers) ** 1.5;
          fill(px, y, Math.min(4, lastX - px), bandEnd - y, '#BD813D', alpha);
        }
      }
    }
    for (const r of day.showers) {
      if (r.timestamp < range.start || r.timestamp >= range.end) continue;
      const px = project(r.timestamp), y = yFor(r.temperature);
      // Precipitation probability controls hue alone; mm controls length.
      // No offset on x: every thread leaves the curve vertically.
      const length = (band.miniature ? 26 : 42) * Math.sqrt(r.fraction);
      if (length > 0) stroke(px, y + 1, px, y + 1 + length, r.color, band.miniature ? 1.6 : 2.3);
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

    // Five fixed lanes at most. The charts retain the weekly thermal center.
    const step = band.miniature ? 5 : 34, h = band.miniature ? 2.6 : 30;
    const bandLeft = project(Math.max(day.start, range.start)) +
      (!band.miniature && day.start > range.start ? chartGap : 0);
    const bandRight = project(Math.min(day.end, range.end)) -
      (!band.miniature && day.end < range.end ? chartGap : 0);
    const slots = day.charts.some(item => item.isBirthday) ? DAY_LIMIT : day.charts.length;
    const charts = day.charts.flatMap(item => {
      const start = Math.max(project(item.start), bandLeft), finish = Math.min(project(item.end), bandRight);
      const y = center + (item.slot - (slots - 1) / 2) * step - h / 2;
      return finish > start ? [{item, x:start, y, width:finish-start}] : [];
    });
    const overflow = band.miniature ? [] : styles.badgeCategories(day.hiddenItems.filter(item =>
      +item.end > range.start && +item.start < range.end));
    const badges = [];
    if (overflow.length && bandRight - bandLeft < 31) {
      unplacedOverflow += overflow.reduce((n,b) => n+b.count,0);
    } else if (overflow.length) {
      let categories = overflow;
      const gap = 3, y = viewStart > day.start && day.end < viewEnd
        ? bottom - 51 : charts.at(-1)?.y ?? center - h/2;
      const badgeWidth = badge => Math.max(37, badge.title.length * 9.5 + 7);
      const total = rows => rows.reduce((w,b) => w + badgeWidth(b), 0) + (rows.length - 1) * gap;
      if (total(categories) > bandRight - bandLeft) {
        const count = overflow.reduce((n,b) => n+b.count,0);
        categories = [{title:'+' + count,count,category:'T'}];
      }
      let x = Math.max(bandLeft,bandRight-total(categories));
      for (const badge of categories) {
        const width = Math.min(badgeWidth(badge),bandRight-x);
        badges.push({...badge, fontSize:Math.min(17,(width-5)/(badge.title.length*.58)),
          badgeRect:new Rect(x,y,width,h)});
        x += width+gap;
      }
    }
    for (const {item,x:start,y,width:barWidth} of charts) {
      const color = /^#[\da-f]{6}$/i.test(item.color) ? item.color : '#A8B4C5';
      if (band.miniature) {
        fill(start, y, barWidth, h, color);
        continue;
      }
      const rect = new Rect(start,y,barWidth,h);
      if (item.isBirthday) styles.birthday(rect);
      else if (item.kind === 'event') {
        styles.event(rect,{...item,color});
        if (item.soon && barWidth > 12) styles.soon(rect);
      }
      const birthdayHasIcon = item.isBirthday && barWidth >= 46;
      if (birthdayHasIcon) ctx.drawBirthdayIcon(new Point(start+13,y+h/2),16);
      const pad = birthdayHasIcon ? 25 : item.kind === 'reminder' ? 3 : 9;
      if (item.title) titleItems.push({item,start,y,barWidth,h,pad,color,dayStart:day.start});
    }
    timelineBadges.push(...badges);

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
    const size = Math.min(31, dayWidth / 4.3);
    const rect = new Rect(x, top, dayWidth, size * 1.33);
    weekdayHeadings.push({text:day.label, rect, size, color:day.ink, today:day.isToday});
    ctx.setFont(Font.mediumSystemFont(size));
    ctx.setTextColor(new Color(day.ink));
    ctx.setTextAlignedCenter();
    ctx.op('text',{text:day.label,rect,point:new Point(x,top),nativeWeekday:true,today:day.isToday});
    renderDay(day, x, dayWidth, upper);
  }
  stroke(left, split, right, split, '#9DB2CF', 1.1, .48);
  const ticks = new Map();
  for (const day of plan.visible) {
    for (let at = day.start; at < day.end; at += 3600000) {
      if (at >= viewStart && at < viewEnd)
        ticks.set(at, {label: String(new Date(at).getHours()), boundary: at === day.start});
    }
  }
  if (plan.visible.at(-1)?.end === viewEnd) ticks.set(viewEnd, {label: '0', boundary: true});
  for (const [at, tick] of ticks) {
    const x = projectView(at);
    if (!tick.boundary) stroke(x, split + 10, x, bottom - 27, '#B0C1D9', .8, .18);
    const tickWidth = Math.min(32, (right-left)/30);
    text(tick.label, clamp(x - tickWidth/2,left,right - tickWidth), bottom - 22, tickWidth, 18,
      tick.boundary ? '#FFFFFF' : '#ECF3FB');
  }
  for (const day of plan.visible) renderDay(day, left, right - left, lower);
  // A sliver next to midnight may not fit even the compact count.
  if (unplacedOverflow) {
    const title = '+' + unplacedOverflow, w = Math.max(34, title.length * 9 + 6);
    timelineBadges.push({category:'T',title,fontSize:16,badgeRect:new Rect(right-w,split+4,w,22)});
  }
  for (const x of dayBoundaries) stroke(x, split + 3, x, bottom - 27, '#C8D7ED', dividerWidth, .76);
  for (const badge of timelineBadges) styles.badge(badge);

  // Reserve the first clear ink for today's labels. The midnight seam
  // still clips chart surfaces, but isn't a limit for a title.
  const drawn = new Set();
  for (const {item,start,y,barWidth,h,pad,color} of titleItems.sort((a,b) =>
    a.dayStart-b.dayStart || a.start-b.start)) {
    if (drawn.has(item.identity)) continue;
    const labelStart = start + pad;
    let labelRight = right;
    for (const {badgeRect:b} of timelineBadges) {
      if (y < b.y+b.height && y+h > b.y && b.x+b.width > labelStart)
        labelRight = Math.min(labelRight,b.x-5);
    }
    const markerColor = item.kind === 'reminder' ? color : undefined;
    if (labelRight-labelStart <= (markerColor ? 22 : 8)) continue;
    const rect = new Rect(labelStart,y+2,Math.max(1,Math.min(start+barWidth-3,labelRight)-labelStart),h-4);
    const title = limitTitle((item.titlePrefix ?? '') + item.title);
    ctx.drawChartText(title,rect,Font.mediumSystemFont(23),{
      weeklyTitle:true, maxCharacters:TITLE_LIMIT, color:item.isBirthday ? '#334155' : item.soon ? '#FFD5DA' : '#F1F4F8',
      markerColor,markerGap:5,overflowRight:true,overflowLimitX:right,collisionLimitX:labelRight,
      overflowOutline:'#11151C',priorityPrefix:item.titlePrefix,
      ...(item.isBirthday ? {surfaceRightX:start+barWidth-2,outsideColor:'#F1F4F8'} : {}),
    });
    drawn.add(item.identity);
  }
  if (dateError && plan.visible.every(day => !day.charts.length))
    text('Agenda indisponível', left, split + 13, right - left, 17, '#E4EAF5');
  return {headerWindow, split, dayBoundaries, weekdayHeadings, weekCenterY: (upper.top + upper.bottom) / 2,
    dayCenterY: (lower.top + lower.bottom) / 2, legend: {x: left, y: bottom - 23, width: right - left, height: 23}};
}
