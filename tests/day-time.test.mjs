import assert from 'node:assert/strict';
import test from 'node:test';
import { applyDayStartShift, groupStartTime, previewDayStartShift } from '../assets/day-time.js';

const makeItinerary = () => [
  { day: 1, time: '09:00–10:00', title: 'A' },
  { day: 1, time: '06:30左右', title: '集合' },
  { day: 1, time: '10:00–10:10', title: '步行' },
  { day: 2, time: '09:00–09:30', title: 'B' },
];

test('shifting a day start keeps durations and suffixes and leaves other days alone', () => {
  const itinerary = makeItinerary();
  assert.equal(groupStartTime(itinerary, 'day-1'), '06:30');
  const result = applyDayStartShift(itinerary, 'day-1', '07:00');
  assert.equal(result.ok, true);
  assert.equal(result.changed, true);
  assert.equal(result.delta, 30);
  assert.deepEqual(itinerary.map((step) => step.time), ['09:30–10:30', '07:00左右', '10:30–10:40', '09:00–09:30']);
  assert.equal(groupStartTime(itinerary, 'day-1'), '07:00');
  assert.equal(groupStartTime(itinerary, 'day-2'), '09:00');
  applyDayStartShift(itinerary, 'day-1', '06:30');
  assert.deepEqual(itinerary.map((step) => step.time), ['09:00–10:00', '06:30左右', '10:00–10:10', '09:00–09:30']);
});

test('invalid, unparseable, overnight and out-of-range shifts do not mutate times', () => {
  const itinerary = makeItinerary();
  assert.equal(previewDayStartShift(itinerary, 'day-1', '25:00')?.reason, 'invalid');
  assert.equal(previewDayStartShift(itinerary, 'day-1', '23:59')?.reason, 'range');
  assert.equal(previewDayStartShift(itinerary, 'missing', '09:00')?.reason, 'missing');
  const before = itinerary.map((step) => step.time);
  const overnight = [{ day: 1, time: '23:30–00:30' }];
  assert.equal(previewDayStartShift(overnight, 'day-1', '23:45')?.reason, 'unparseable');
  const unparseable = [{ day: 1, time: '次日 00:30' }];
  assert.equal(previewDayStartShift(unparseable, 'day-1', '08:00')?.reason, 'unparseable');
  assert.deepEqual(itinerary.map((step) => step.time), before);
});

test('legacy events without day or date form one group', () => {
  const itinerary = [
    { time: '09:00', title: '出发' },
    { time: '10:00–11:00', title: '游览' },
  ];
  assert.equal(groupStartTime(itinerary, 'other'), '09:00');
  assert.equal(applyDayStartShift(itinerary, 'other', '09:30').ok, true);
  assert.deepEqual(itinerary.map((step) => step.time), ['09:30', '10:30–11:30']);
});
