import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emptyWeek, weekFromSchedule, scheduleFromWeek, availabilityBody, readAvailabilityRule } from '../../packages/shared/weekly-availability.js'

test('round-trips every saved time range without mutating the source', () => {
  const source = { mon:[{ start:'09:00', end:'12:00' }, { start:'13:00', end:'18:00' }], tue:[{ start:'10:00', end:'12:00' }] }
  const week = weekFromSchedule(source)
  const result = scheduleFromWeek(week)
  assert.deepEqual(result.schedule.mon, source.mon)
  assert.deepEqual(result.schedule.tue, source.tue)
  assert.deepEqual(result.schedule.sun, [])
  week.mon.ranges[0].start = '08:00'
  assert.equal(source.mon[0].start, '09:00')
})

test('sorts separate ranges, permits touching boundaries and clears disabled days', () => {
  const week = emptyWeek()
  week.mon = { enabled:true, ranges:[{ start:'13:00', end:'17:00' }, { start:'09:00', end:'13:00' }] }
  week.tue = { enabled:false, ranges:[{ start:'10:00', end:'11:00' }] }
  assert.deepEqual(scheduleFromWeek(week).schedule.mon, [{ start:'09:00', end:'13:00' }, { start:'13:00', end:'17:00' }])
  assert.deepEqual(scheduleFromWeek(week).schedule.tue, [])
})

test('rejects overlaps and incomplete or overnight ranges before saving', () => {
  const week = emptyWeek()
  for (const ranges of [
    [{ start:'09:00', end:'13:00' }, { start:'12:59', end:'15:00' }],
    [{ start:'09:00', end:'' }],
    [{ start:'18:00', end:'09:00' }],
    [{ start:'25:00', end:'26:00' }],
    [],
  ]) {
    week.mon = { enabled:true, ranges }
    assert.ok(scheduleFromWeek(week).error)
  }
})

test('keeps the existing validity dates in the saved rule', () => {
  const week = weekFromSchedule({ mon:[{ start:'09:00', end:'12:00' }, { start:'13:00', end:'18:00' }] })
  const result = availabilityBody('weekly_slots', ' Asia/Kolkata ', week, { validFrom:'2026-01-01', validTo:'2027-01-01' })
  assert.equal(result.body.validFrom, '2026-01-01')
  assert.equal(result.body.validTo, '2027-01-01')
  assert.equal(result.body.weeklySchedule.mon.length, 2)
  assert.equal(result.body.timeZone, 'Asia/Kolkata')
})

test('fails closed when the server response cannot safely be edited', () => {
  assert.deepEqual(readAvailabilityRule({ rule:null }), { rule:null })
  const rule = { availabilityModel:'weekly_slots', timeZone:'Asia/Kolkata', weeklySchedule:{ mon:[{ start:'09:00', end:'12:00' }, { start:'13:00', end:'18:00' }] } }
  assert.equal(readAvailabilityRule({ rule }).rule, rule)
  for (const payload of [{}, { rule:{} }, { rule:{ ...rule, weeklySchedule:{ mon:[null] } } }, { rule:{ ...rule, weeklySchedule:{ holiday:[] } } }, { rule:{ ...rule, weeklySchedule:{ mon:[{ start:'09:00', end:'09:00' }] } } }]) assert.ok(readAvailabilityRule(payload).error)
})
