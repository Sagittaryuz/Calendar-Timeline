const assert = require('node:assert/strict');
const { fixture, compile, raw, flatten } = require('./scripting-rolling.cjs');

process.env.TZ = 'America/Sao_Paulo';
const render = compile(raw.replace('return {temporal:',
  'return {timelineTop:CANVAS.timelineTop,temporal:'));
const at = (day, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute);
const item = (kind, identifier, start, end, extra = {}) => ({
  kind, identifier, start, end, title: identifier, color: '#FF9500', isAllDay: false, ...extra,
});
const close = (a, b) => Math.abs(a - b) < 1e-6;
const guides = model => flatten(model.image)
  .filter(op => op.type === 'fillRect' && op.state.fill?.alpha === .24 && op.rect.width === 5.4);
const axis = (model, date) => (+date - model.windowStart) /
  (model.windowEnd - model.windowStart) * model.hourLegend.width;
const checkDates = (model, dates) => {
  const lines = guides(model);
  assert.equal(lines.length, dates.length + 1, 'One colored segment per visible timed item, no fictional hours');
  for (const date of dates) {
    const line = lines.filter(({rect}) => close(rect.x + rect.width / 2, axis(model, date))).at(-1);
    assert(line, 'Guide uses the exact minute on the hour axis: ' + date);
    assert(line.rect.width === 5.4 && line.rect.height > 0);
    const base = model.timelineTop + line.rect.y + line.rect.height;
    assert(Math.abs(base - model.hourLegend.y) < 30, 'Guide ends just above the hour ruler: '+JSON.stringify({base,h:model.height,legend:model.hourLegend,top:model.timelineTop}));
  }
  return lines;
};

async function main() {
  const { host, options } = await fixture();
  const start = at(17, 14, 15), due = at(17, 18, 45), next = at(18, 7);
  const items = [
    item('event', 'Reunião', start, at(17, 16), {color:'#E5435D'}),
    item('event', 'Vistoria', start, at(17, 15), {color:'#4C8FEE'}),
    item('reminder', 'Ligar', due, at(18), {color:'#63D78E'}),
    item('event', 'Amanhã', next, at(18, 8)),
    item('reminder', 'Sem horário', at(17), at(18), {sourceIsAllDay:true}),
    item('reminder', 'Vencido', at(17), at(18), {isOverdue:true}),
    item('event', 'Dia inteiro', at(17), at(18), {isAllDay:true}),
    item('event', 'Aniversário', at(18), at(19), {isAllDay:true,isBirthday:true}),
    item('event', 'Começou antes', at(17, 11), at(17, 13)),
  ];
  for (const [family, size] of [['systemMedium',{width:329,height:155}],['systemMedium',{width:402,height:186}],['systemExtraLarge',{width:720,height:338}]]) {
    const model = await render(host, options(at(17, 12), items, {displaySize:{family,...size}}));
    const lines = checkDates(model, [start,due,next]);
    const ops = flatten(model.image);
    const ticks = model.image.ops.filter(op => op.type === 'fillRect' &&
      ['AFBBCD','F7F9FD'].includes(op.state.fill.hex));
    for (let hour = 13; hour < 36; hour++) {
      const time = at(17,hour);
      const x = model.hourLegend.x + axis(model,time);
      const tick = ticks.find(({rect}) => Math.abs(rect.x + rect.width/2 - x) <= .51);
      assert(tick, 'Each interior hour has a ruler tick: ' + time.getHours());
      assert.equal(tick.rect.height, hour % 2 === 0 ? 10 : 4);
      assert.equal(tick.rect.width, hour % 2 === 0 ? 1.6 : 1.2);
    }
    const marker = ops.find(op => op.ink?.markerColor && op.text.toLowerCase() === 'ligar');
    assert(marker && close(marker.ink.markerCenterX, axis(model,due)), 'Reminder dot shares the same x as its guide');
    const dueLine = lines.find(({rect}) => close(rect.x + rect.width / 2, marker.ink.markerCenterX));
    assert.equal('#' + dueLine.state.fill.hex, marker.ink.markerColor.toUpperCase(), 'Guide matches reminder marker');
    const shared = lines.filter(({rect}) => close(rect.x + rect.width / 2, axis(model,start)));
    assert.equal(shared.length, 2);
    assert(close(shared[0].rect.y + shared[0].rect.height, shared[1].rect.y), 'Shared axis stays continuous without stacked opacity');
    for (const segment of shared) {
      const accent = ops.find(op => op.type === "fillRect" && op.rect.x > segment.rect.x &&
        op.rect.x < segment.rect.x + 12 && op.rect.y < segment.rect.y &&
        op.rect.y + op.rect.height > segment.rect.y - 13 &&
        op.state.fill.alpha === 1 && op.state.fill.hex === segment.state.fill.hex);
      if (family === 'systemMedium') assert(accent, 'Each segment matches its card accent');
    }
    assert.notEqual(shared[0].state.fill.hex, shared[1].state.fill.hex);
    assert(dueLine.rect.y > marker.point.y && dueLine.rect.y < marker.point.y + marker.rect.height / 2);
    if (family === 'systemMedium') {
      const x = model.hourLegend.x + axis(model,next);
      const tick = ops.find(op => op.type === 'fillRect' && op.state.fill?.hex === 'AFBBCD' &&
        close(op.rect.x + op.rect.width / 2,x));
      const line = lines.find(({rect}) => close(rect.x + rect.width / 2, axis(model,next)));
      assert(tick && close(line.rect.y+line.rect.height+model.timelineTop+2,tick.rect.y),
        'A whole-hour guide retains its position while the ruler tick moves down');
    }
    assert(ops.indexOf(lines[0]) < ops.findIndex(op => op.type === 'translucentChart' || op.type === 'text' && op.text === 'REUNIÃO'),
      'Guides paint before card content');
  }
  const shifted = await render(host, options(at(17, 13), items, {displaySize:{family:'systemMedium',width:364,height:170}}));
  checkDates(shifted,[start,due,next]);
  const empty = await render(host, options(at(17, 12), [], {displaySize:{family:'systemMedium',width:364,height:170}}));
  assert.deepEqual(guides(empty), []);
  console.log('Timed event/reminder guides: exact time, shared starts, untimed/overdue and clipped starts, rolling projection.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
