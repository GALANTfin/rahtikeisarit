import assert from 'node:assert/strict'
import { hours, period, quote, H, date, hourLabel, shift } from '../time.js'
import { fleet } from '../fleet.js'
assert.equal(hours('2027-03-28').length, 23)
assert.equal(hours('2027-10-31').length, 25)
assert.equal(hourLabel(hours('2027-10-31')[3]), '03:00 (kesä)')
assert.equal(hourLabel(hours('2027-10-31')[4]), '03:00 (talvi)')
assert.equal(date(hours('2027-03-28')[0] + 23 * H), '2027-03-29')
assert.equal(shift('2026-12-31', 1), '2027-01-01')
assert.equal(period('2028-02-19', 2).length, 29)
assert.equal(quote(fleet[0], 48, 1), 310)
assert.equal(quote(fleet[1], 6, 0), null)
assert.equal(quote(fleet[3], 12, 3), 165)
assert.equal(fleet.filter((v) => v.day).length, 15)
console.log('Time and catalogue tests passed')
assert.equal(quote(fleet[1], 12, 3), fleet[1].half + 15)
assert.equal(quote(fleet[1], 48, 3), 2 * fleet[1].day + 30)
assert.equal(quote(fleet[1], 36, 3), null)
assert.equal(quote(fleet[13], 24, 0), 5)
