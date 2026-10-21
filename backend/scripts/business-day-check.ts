import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  DEFAULT_BUSINESS_TIME_ZONE,
  businessDateOf,
  businessDatePart,
  businessDayRange,
  isCalendarDate,
  resolveBusinessTimeZone,
  startOfBusinessDay,
} from '../src/common/time/business-day';

// Pure checks for src/common/time/business-day.ts (no database needed).

const SANTIAGO = 'America/Santiago';
const HOUR = 60 * 60 * 1000;

test('Santiago winter day (UTC-4) starts at 04:00 UTC', () => {
  const range = businessDayRange(SANTIAGO, '2026-07-15');
  assert.equal(range.from.toISOString(), '2026-07-15T04:00:00.000Z');
  assert.equal(range.to.toISOString(), '2026-07-16T04:00:00.000Z');
  assert.equal(range.timeZone, SANTIAGO);
});

test('Santiago summer day (UTC-3) starts at 03:00 UTC', () => {
  const range = businessDayRange(SANTIAGO, '2026-01-15');
  assert.equal(range.from.toISOString(), '2026-01-15T03:00:00.000Z');
  assert.equal(range.to.toISOString(), '2026-01-16T03:00:00.000Z');
});

test('evening activity in Chile stays on the local date', () => {
  // 22:30 on 2026-10-20 in Santiago (UTC-3) is already 2026-10-21 in UTC.
  const now = new Date('2026-10-21T01:30:00.000Z');
  const range = businessDayRange(SANTIAGO, undefined, now);
  assert.equal(range.businessDate, '2026-10-20');
  assert.ok(range.from <= now && now < range.to);
});

test('every 2026 Santiago day is contiguous and 23, 24 or 25 hours long', () => {
  let date = '2026-01-01';
  const lengths = new Set<number>();
  for (let i = 0; i < 365; i += 1) {
    const range = businessDayRange(SANTIAGO, date);
    const hours = (range.to.getTime() - range.from.getTime()) / HOUR;
    lengths.add(hours);
    assert.ok([23, 24, 25].includes(hours), `${date} lasts ${hours}h`);
    assert.equal(businessDateOf(range.from, SANTIAGO), date, `${date} start`);
    assert.notEqual(businessDateOf(new Date(range.from.getTime() - 1), SANTIAGO), date, `${date} start is the first instant`);
    assert.equal(businessDateOf(new Date(range.to.getTime() - 1), SANTIAGO), date, `${date} end`);
    date = businessDateOf(range.to, SANTIAGO);
  }
  assert.equal(date, '2027-01-01');
  // Both Chilean clock changes must have been crossed for this test to mean anything.
  assert.ok(lengths.has(23) && lengths.has(25), `day lengths seen: ${[...lengths].join(', ')}`);
});

test('UTC zone keeps the previous behaviour', () => {
  assert.equal(startOfBusinessDay('2026-03-10', 'UTC').toISOString(), '2026-03-10T00:00:00.000Z');
});

test('document number date part uses the business date', () => {
  // Manual QA 2026-10-20: a sale confirmed at 22:03 in Santiago (01:03 UTC on the
  // 21st) was numbered S-20261021-... while its issue date said 20-10-2026.
  const evening = new Date('2026-10-21T01:03:00.000Z');
  assert.equal(businessDatePart(evening, SANTIAGO), '20261020');
  assert.equal(businessDatePart(evening, 'UTC'), '20261021');
  assert.equal(businessDatePart(new Date('2026-07-15T03:59:59.000Z'), SANTIAGO), '20260714');
  assert.equal(businessDatePart(new Date('2026-07-15T04:00:00.000Z'), SANTIAGO), '20260715');
});

test('business time zone falls back to the default when missing or invalid', () => {
  assert.equal(resolveBusinessTimeZone('America/Bogota'), 'America/Bogota');
  assert.equal(resolveBusinessTimeZone(undefined), DEFAULT_BUSINESS_TIME_ZONE);
  assert.equal(resolveBusinessTimeZone(''), DEFAULT_BUSINESS_TIME_ZONE);
  assert.equal(resolveBusinessTimeZone('Mars/Olympus'), DEFAULT_BUSINESS_TIME_ZONE);
});

test('calendar date validation', () => {
  assert.equal(isCalendarDate('2026-02-28'), true);
  assert.equal(isCalendarDate('2028-02-29'), true);
  assert.equal(isCalendarDate('2026-02-30'), false);
  assert.equal(isCalendarDate('2026-2-1'), false);
  assert.equal(isCalendarDate('hoy'), false);
});
