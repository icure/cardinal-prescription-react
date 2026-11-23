import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Medication } from '@icure/be-fhc-lite-api'
import { addOneYear, capExpirationDate, getExecutableUntilDate, latestExpirationDate } from './date-helpers'
import type { PrescribedMedicationType } from '../../shared/types'

// Recip-e caps a prescription's expiration date at one year minus one day after the day it is sent,
// in the request only: a later date in the Kmehr makes the two disagree and the prescription is
// refused (ERR200018 / ERR200019). The "executable until" date is therefore at most one year minus
// one day after the start (and after the send day).
describe('the latest "executable until" date', () => {
  it('adds one calendar year, 29 February becoming 28 February', () => {
    expect(addOneYear(20261123)).toBe(20271123)
    expect(addOneYear(20280229)).toBe(20290228)
    expect(addOneYear(20271231)).toBe(20281231)
  })

  it('is one year minus one day after the start, leap years included', () => {
    expect(latestExpirationDate(20261123, 20261123)).toBe(20271122)
    expect(latestExpirationDate(20280229, 20280229)).toBe(20290227)
    expect(latestExpirationDate(20270301, 20270301)).toBe(20280229)
    expect(latestExpirationDate(20270228, 20270228)).toBe(20280227)
    expect(latestExpirationDate(20270101, 20270101)).toBe(20271231)
  })

  it('is never later than one year minus one day after the send day', () => {
    expect(latestExpirationDate(20270301, 20261123)).toBe(20271122)
    expect(latestExpirationDate(20260601, 20261123)).toBe(20270531)
  })

  it('keeps an earlier date and brings a later one back to the limit', () => {
    expect(capExpirationDate(20270222, 20261123, 20261123)).toBe(20270222)
    expect(capExpirationDate(20271123, 20261123, 20261123)).toBe(20271122)
  })
})

describe('the modal\'s "executable until"', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 23, 10, 0))
  })
  afterEach(() => vi.useRealTimers())

  const prescribed = (medication: Partial<Medication>): PrescribedMedicationType => ({ medication: new Medication(medication) }) as PrescribedMedicationType

  it('defaults to the latest date Recip-e accepts, not one year after today', () => {
    expect(getExecutableUntilDate()).toBe('2027-11-22')
  })

  it("keeps a prescription's own date, and brings a later one back to the limit", () => {
    expect(getExecutableUntilDate(prescribed({ beginMoment: 20261123, endMoment: 20270222 }))).toBe('2027-02-22')
    expect(getExecutableUntilDate(prescribed({ beginMoment: 20261123, endMoment: 20271123 }))).toBe('2027-11-22')
  })
})
