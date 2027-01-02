import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTripExport,
  buildTripMarkdown,
  buildTripPrintHtml,
  tripExportFilename,
} from '../assets/trip-export.js';

function makeTrip() {
  const planB = {
    id: 'B',
    name: '省钱方案',
    recommended: false,
    points: 3,
    steps: 12300,
    costCnyPerPerson: 50,
    localTransport: 'CNY 8',
    summary: '多走一点，少坐车。',
    itinerary: [
      { day: 2, date: '2027-01-03', time: '10:00–11:00', title: '第二天景点', detail: '带水' },
    ],
  };
  return {
    title: '周末<成都>',
    date: '2027-01-02',
    destination: '成都',
    selectedPlanId: 'B',
    plans: [
      { id: 'A', name: '省力方案', recommended: true, itinerary: [] },
      planB,
    ],
    itinerary: planB.itinerary,
    gaps: [
      { id: 'g1', title: '营业时间', detail: '需电话确认', status: 'open', blocking: true },
      { id: 'g2', title: '已处理', status: 'resolved' },
    ],
    evidence: [
      { id: 'e1', title: '末班车', value: '22:00', source: '官网', status: 'unresolved' },
      { id: 'e2', title: '已附来源项', status: 'verified' },
    ],
    routeModel: {
      stages: [{ id: 's1', label: '第二天', skippedPlaces: [{ id: 'x', index: 0 }] }],
      places: { x: { name: '跳过景点' } },
    },
  };
}

test('markdown uses the selected plan and includes days, pending items and skipped places', () => {
  const trip = makeTrip();
  const data = buildTripExport(trip);
  assert.equal(data.planId, 'B');
  assert.equal(data.groups[0].title, '第 2 天');
  const markdown = buildTripMarkdown(trip);
  assert.match(markdown, /^# 周末<成都>/m);
  assert.match(markdown, /- 当前方案：省钱方案/);
  assert.match(markdown, /- 总步数：约 12,300 步/);
  assert.match(markdown, /- 人均合计：¥50\/人/);
  assert.match(markdown, /## 第 2 天 · 2027-01-03/);
  assert.match(markdown, /\*\*10:00–11:00\*\* 第二天景点 — 带水/);
  assert.match(markdown, /## 出发前待核实/);
  assert.match(markdown, /缺口（阻塞）：营业时间 — 需电话确认/);
  assert.match(markdown, /证据：末班车 — 22:00（来源：官网）/);
  assert.match(markdown, /## 已跳过景点/);
  assert.match(markdown, /- 跳过景点（第二天）/);
  assert.doesNotMatch(markdown, /已处理|已附来源项/);
});

test('empty itineraries produce no export and filenames remove unsafe characters', () => {
  assert.equal(buildTripMarkdown({ title: '空', date: '2027-01-02', plans: [], itinerary: [] }), '');
  assert.equal(buildTripPrintHtml({ title: '空', date: '2027-01-02', plans: [], itinerary: [] }), '');
  const filename = tripExportFilename({ title: '周末/成都:测试?', date: '2027-01-02' }, 'md');
  assert.equal(filename, '周末-成都-测试-2027-01-02.md');
  assert.doesNotMatch(filename, /[\\/:*?"<>|]/);
});

test('print HTML escapes user content and includes itinerary and pending sections', () => {
  const html = buildTripPrintHtml(makeTrip());
  assert.match(html, /class="print-sheet"/);
  assert.match(html, /周末&lt;成都&gt;/);
  assert.doesNotMatch(html, /周末<成都>/);
  assert.match(html, /class="print-day"/);
  assert.match(html, /第二天景点/);
  assert.match(html, /出发前待核实/);
  assert.match(html, /已跳过景点/);
  assert.match(html, /class="print-footer"/);
});
