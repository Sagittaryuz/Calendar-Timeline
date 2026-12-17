// The week and rolling viewport project the same weather and agenda timestamps.
const DAY_LIMIT = 5;
const TITLE_LIMIT = 30;
let graphemes;
const THERMAL_PALETTE = [[0, '#A9E4FF'], [.32, '#77C8F7'], [.55, '#FFD280'],
  [.78, '#FF953B'], [1, '#FF543E']];
const RAIN_MAX_HEIGHT = 36;
const RAIN_STROKE_WIDTH = 2.7;
const RAIN_COLORS = ['#85A8DA', '#6ABFEF', '#63D0FB', '#82E3FF', '#BCEFFF'];
export const EVENT_SURFACE_OPACITY = .88;

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function thermalRainColor(chance) {
  return chance === null ? '#86CFF8' : RAIN_COLORS[clamp(Math.floor(chance / 20), 0, 4)];
}

const channels = hex => hex.slice(1).match(/../g).map(n => parseInt(n, 16));
const mix = (a, b, t) => '#' + channels(a).map((v, i) =>
  Math.round(v + (channels(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
function temperatureColor(t) {
  const index = THERMAL_PALETTE.findIndex(([stop]) => t <= stop);
  if (index <= 0) return index === 0 ? THERMAL_PALETTE[0][1] : THERMAL_PALETTE.at(-1)[1];
  const [start, cool] = THERMAL_PALETTE[index-1], [end, warm] = THERMAL_PALETTE[index];
  return mix(cool, warm, (t-start)/(end-start));
}

function chartPriority(item) {
  if (item.isBirthday) return 6;
  if (item.kind === 'reminder') return item.isOverdue ? 1 : item.financial ? 2 : 3;
  if (item.isHoliday) return 4;
  return item.isAllDay ? 5 : 0;
}

function isBottomChart(item) {
  return item.isBirthday || (item.kind === 'event' && item.isAllDay && !item.isHoliday);
}

function dateCharts(entries, day, viewport) {
  const inView = item => +item.start < viewport.end && +item.end > viewport.start;
  // Fill slots from the part of this day shown below, then use any remaining
  // slots for its other events in the week. Both panels share the same layout.
  const prioritized = viewport
    ? [...entries.filter(inView), ...entries.filter(item => !inView(item))]
    : entries;
  const chosen = new Set(prioritized.slice(0, DAY_LIMIT));
  const visible = entries.filter(item => chosen.has(item));
  let topSlot = 0, bottomSlot = DAY_LIMIT - visible.filter(isBottomChart).length;
  const charts = visible.map(item => ({
    ...item, identity: String(item.identifier ?? item.title) + ':' + (+item.start),
    start: Math.max(+item.start, day.start), end: Math.min(+item.end, day.end),
    slot: isBottomChart(item) ? bottomSlot++ : topSlot++,
  }));
  const hiddenItems = entries.filter(item => !chosen.has(item));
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
    // Rain is projected by its own timestamp even without a temperature sample.
    // Keep an observed sample per civil hour. Four quarter-hour strokes in
    // a 4×2 day cell merge into a bar, rather than reading as falling rain.
    const wetHours = new Map();
    for (const sample of rain) {
      if (sample.timestamp < day.start || sample.timestamp >= day.end) continue;
      const hour = Math.floor((sample.timestamp - day.start) / 3600000);
      const reference = wetHours.get(hour);
      if (!reference || sample.amount > reference.amount) wetHours.set(hour, sample);
    }
    const showers = [...wetHours.values()];
    const entries = items.filter(i => +i.start < day.end && +i.end > day.start)
      .sort((a,b) => chartPriority(a) - chartPriority(b) ||
        (a.kind === 'event' && b.kind === 'event' ? +a.start - +b.start || +a.end - +b.end : 0));
    return {...day, curves, minimum, maximum, showers, entries};
  });
  const intersects = day => day.start < viewport.end && day.end > viewport.start;
  const scheduled = scenes.map(day => ({
    ...day,...dateCharts(day.entries,day,intersects(day) ? viewport : null),
  }));
  const week = scheduled.slice(0, 7);
  const temperatures = week.flatMap(d => [
    ...d.curves.flatMap(s => [s.low, s.high]), d.minimum?.temperature, d.maximum?.temperature,
  ]).filter(Number.isFinite);
  const minimum = temperatures.length ? Math.min(...temperatures) : null;
  const maximum = temperatures.length ? Math.max(...temperatures) : null;
  const visible = scheduled.filter(intersects);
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
  const split = Math.round(height * .385), splitWidth = 1.1, weekDividerWidth = 1;
  const timelineTop = split + splitWidth / 2;
  const left = inset, right = width - left, legendTop = bottom - 23;
  const chartClearance = chartGap - dividerWidth / 2;
  const rowGap = chartClearance / 2;
  const rowsTop = timelineTop + chartClearance;
  const rowsBottom = legendTop - chartClearance;
  const rowHeight = (rowsBottom - rowsTop - (DAY_LIMIT - 1) * rowGap) / DAY_LIMIT;
  const rowTop = slot => rowsTop + slot * (rowHeight + rowGap);
  const badgeHeight = Math.min(rowHeight, 30);
  const badgeY = rowTop(DAY_LIMIT - 1) + (rowHeight - badgeHeight) / 2;
  const badgeGap = 3;
  const dayWidth = (right - left) / plan.week.length;
  const headingSize = Math.min(31, dayWidth / 4.3);
  const upper = {top: top + 47, bottom: split - 40, solarBottom: split,
    rainTop: top + headingSize * 1.33 + 2, miniature: true};
  const miniatureScale = (split - splitWidth / 2 - upper.rainTop) / (legendTop - timelineTop);
  const lower = {top: split + 27, bottom: bottom - 81, solarBottom: bottom,
    rainTop: split + 1, miniature: false};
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
      // Each column is solid from the curve to the panel's base. Only
      // the horizontal sunrise-to-sunset envelope varies the opacity.
      // Sample each pixel column once to avoid seams between adjacent
      // translucent strips in the raster renderer.
      for (let px = Math.ceil(firstX - .5); px + .5 < lastX; px++) {
        const t = range.start + (px + .5 - x) / w * duration;
        const solar = Math.sin(Math.PI * clamp((t - day.sunrise) / (day.sunset - day.sunrise), 0, 1));
        const temp = segment.low + (segment.high - segment.low) * (t - segment.start) / (segment.end - segment.start);
        const y = yFor(temp);
        fill(px, y, 1, band.solarBottom - y, '#BD813D', solar * .56);
      }
    }
    for (const s of curves) {
      const subdivisions = band.miniature ? 2 : 5;
      for (let part = 0; part < subdivisions; part++) {
        const a = part / subdivisions, b = (part + 1) / subdivisions;
        const t = s.low + (s.high - s.low) * a, u = s.low + (s.high - s.low) * b;
        stroke(project(s.start + (s.end - s.start) * a), yFor(t),
          project(s.start + (s.end - s.start) * b), yFor(u),
          temperatureColor(clamp(fraction((t + u) / 2), 0, 1)), band.miniature ? 2.35 : 3.5);
      }
    }

    const h = band.miniature ? rowHeight * miniatureScale : rowHeight;
    const dividerGap = band.miniature ? chartClearance * miniatureScale + weekDividerWidth / 2 : chartGap;
    const panelStart = band.miniature ? plan.week[0].start : range.start;
    const panelEnd = band.miniature ? plan.week.at(-1).end : range.end;
    const bandLeft = project(Math.max(day.start, range.start)) + (day.start > panelStart ? dividerGap : 0);
    const bandRight = project(Math.min(day.end, range.end)) - (day.end < panelEnd ? dividerGap : 0);
    const charts = day.charts.flatMap(item => {
      const start = Math.max(project(item.start), bandLeft), finish = Math.min(project(item.end), bandRight);
      const y = band.miniature ? band.rainTop + (rowTop(item.slot) - timelineTop) * miniatureScale
        : rowTop(item.slot);
      return finish > start ? [{item, x:start, y, width:finish-start}] : [];
    });
    const overflow = band.miniature ? [] : styles.badgeCategories(day.hiddenItems.filter(item =>
      +item.end > range.start && +item.start < range.end));
    const badges = [];
    if (overflow.length) {
      const badgeRight = Math.min(bandRight, right - chartClearance);
      const available = badgeRight - bandLeft;
      const count = overflow.reduce((n,b) => n + b.count, 0);
      if (available < 31) unplacedOverflow += count;
      else {
        const badgeWidth = badge => Math.max(37, badge.title.length * 9.5 + 7);
        const total = rows => rows.reduce((w,b) => w + badgeWidth(b), 0) + (rows.length - 1) * badgeGap;
        const categories = total(overflow) > available ? [{title:'+' + count,count,category:'T'}] : overflow;
        let x = Math.max(bandLeft,badgeRight - total(categories));
        for (const badge of categories) {
          const width = Math.min(badgeWidth(badge),badgeRight - x);
          badges.push({...badge, fontSize:Math.min(17,(width - 5)/(badge.title.length * .58)),
            badgeRect:new Rect(x,badgeY,width,badgeHeight)});
          x += width + badgeGap;
        }
      }
    }
    for (const {item,x:start,y,width:barWidth} of charts) {
      const color = /^#[\da-f]{6}$/i.test(item.color) ? item.color : '#A8B4C5';
      if (band.miniature) {
        fill(start, y, barWidth, h, color, item.kind === 'event' ? EVENT_SURFACE_OPACITY : 1);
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

    for (const r of day.showers) {
      if (r.timestamp < range.start || r.timestamp >= range.end) continue;
      const px = project(r.timestamp);
      // The two views share the same vertical glyph. Only the time axis
      // changes: probability controls hue and precipitation controls length.
      const length = RAIN_MAX_HEIGHT * Math.sqrt(r.fraction);
      if (length > 0) stroke(px, band.rainTop, px, band.rainTop + length, r.color, RAIN_STROKE_WIDTH);
    }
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
    if (i) stroke(x, top + 7, x, split - 8, '#9DB2CF', weekDividerWidth, .35);
    const size = headingSize;
    const rect = new Rect(x, top, dayWidth, size * 1.33);
    weekdayHeadings.push({text:day.label, rect, size, color:day.ink, today:day.isToday});
    ctx.setFont(Font.mediumSystemFont(size));
    ctx.setTextColor(new Color(day.ink));
    ctx.setTextAlignedCenter();
    ctx.op('text',{text:day.label,rect,point:new Point(x,top),nativeWeekday:true,today:day.isToday});
    renderDay(day, x, dayWidth, upper);
  }
  stroke(left, split, right, split, '#9DB2CF', splitWidth, .48);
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
    text(tick.label, clamp(x - tickWidth/2,left,right - tickWidth), legendTop + 1, tickWidth, 18,
      tick.boundary ? '#FFFFFF' : '#ECF3FB');
  }
  for (const day of plan.visible) renderDay(day, left, right - left, lower);
  // A sliver at midnight may not fit even a compact count. Keep it at the
  // trailing side of row five, alongside the counts that already fit there.
  if (unplacedOverflow) {
    const title = '+' + unplacedOverflow, w = Math.max(34, title.length * 9 + 6);
    let x = right - chartClearance - w;
    for (const {badgeRect:rect} of [...timelineBadges].reverse()) {
      if (x < rect.x + rect.width + badgeGap && x + w + badgeGap > rect.x)
        x = rect.x - badgeGap - w;
    }
    timelineBadges.push({category:'T',title,fontSize:16,badgeRect:new Rect(x,badgeY,w,badgeHeight)});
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
    dayCenterY: (lower.top + lower.bottom) / 2, legend: {x: left, y: legendTop, width: right - left, height: 23}};
}
