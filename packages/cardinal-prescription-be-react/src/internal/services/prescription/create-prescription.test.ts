import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import { Medication } from '@icure/be-fhc-lite-api'
import { VmpGroup } from '@icure/cardinal-be-sam-sdk'
import { createPrescribedMedication, createPosologyFromStandardDosage, createRegimenItemsFromDosage } from './create-prescription'
import { PrescriptionFormType } from '../../types'
import { MedicationType, PrescribedMedicationType } from '../../../shared/types'

const baseForm: PrescriptionFormType = {
  dosage: '1 comprimé 3 fois par jour',
  duration: 30,
  durationTimeUnit: 'DAY',
  treatmentStartDate: '2026-01-01',
  executableUntil: '2026-06-01',
  prescriptionsNumber: 1,
  substitutionAllowed: true,
}

describe('createRegimenItemsFromDosage', () => {
  it('parses a simple French posology into a non-empty regimen', () => {
    const regimen = createRegimenItemsFromDosage('1 comprimé 3 fois par jour')
    expect(Array.isArray(regimen)).toBe(true)
    expect(regimen!.length).toBeGreaterThan(0)
  })

  it('returns undefined for empty or missing dosage', () => {
    expect(createRegimenItemsFromDosage('')).toBeUndefined()
    expect(createRegimenItemsFromDosage(undefined)).toBeUndefined()
  })
})

describe('createPosologyFromStandardDosage', () => {
  const group = {
    singleAdministrationDose: { value: 2, unit: 'mg' },
    standardDosage: [
      // Adult, matches a 30yo/70kg patient
      {
        targetGroup: 'ADULT',
        quantity: 10,
        quantityDenominator: 2,
        administrationFrequencyQuantity: 2,
        administrationFrequencyTimeframe: { value: 1, unit: 'D' },
        parameterBounds: [{ dosageParameter: { code: 'WEIGHT' }, lowerBound: 50, upperBound: 100 }],
      },
      // Paediatric, should be filtered out for a 30yo
      {
        targetGroup: 'PAEDIATRICS',
        quantity: 5,
        administrationFrequencyQuantity: 1,
        administrationFrequencyTimeframe: { value: 1, unit: 'D' },
      },
    ],
  } as unknown as VmpGroup

  it('filters by target group / parameter bounds and computes quantity', () => {
    const result = createPosologyFromStandardDosage(group, { ageInYears: 30, weightInKg: 70 })
    expect(result.length).toBe(1)
    // quantity (10) / denominator (2) = 5, × singleAdministrationDose (2) = 10
    expect(result[0].regimenQuantity.quantity).toBe(10)
    expect(result[0].regimenQuantity.galenic).toBe('mg')
    expect(result[0].frequency).toBe(2)
    expect(result[0].period.temporalUnit).toBe('day')
  })

  it('returns an empty array when the group has no standard dosage', () => {
    expect(createPosologyFromStandardDosage(undefined, {})).toEqual([])
    expect(createPosologyFromStandardDosage({ standardDosage: [] } as unknown as VmpGroup, {})).toEqual([])
  })
})

describe('createPrescribedMedication', () => {
  it('returns an empty array when neither an existing prescription nor a medication is provided', () => {
    expect(createPrescribedMedication(baseForm)).toEqual([])
  })

  it('single path: preserves the prescription and sets regimen + instructionForPatient', () => {
    const existing: PrescribedMedicationType = {
      uuid: 'uuid-1',
      medication: new Medication({ compoundPrescription: 'Existing' }),
    }
    const result = createPrescribedMedication(baseForm, existing)
    expect(result).toHaveLength(1)
    expect(result[0].uuid).toBe('uuid-1')
    expect(result[0].medication.instructionForPatient).toBe(baseForm.dosage)
    expect(result[0].medication.regimen && result[0].medication.regimen.length).toBeGreaterThan(0)
  })

  it('multiple path: creates one prescription per prescriptionsNumber with generated uuids', () => {
    const medication: MedicationType = {
      title: 'Aspirin 500mg',
      regulatory: {
        be: {
          ampId: 'amp-1',
          cnk: '1234567',
          dmppProductId: 'prod-1',
          intendedName: 'Aspirin',
        },
      },
    }
    const result = createPrescribedMedication({ ...baseForm, prescriptionsNumber: 3 }, undefined, medication)
    expect(result).toHaveLength(3)
    const uuids = new Set(result.map((r) => r.uuid))
    expect(uuids.size).toBe(3)
    result.forEach((r) => expect(r.medication.instructionForPatient).toBe(baseForm.dosage))
  })
})

describe('the "executable until" date of a created prescription', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 10, 23, 10, 0))
  })
  afterEach(() => vi.useRealTimers())

  const medication: MedicationType = {
    id: 'med-1',
    title: 'Aspirin',
    regulatory: { be: { ampId: 'amp-1', cnk: '1234567', dmppProductId: 'prod-1', intendedName: 'Aspirin' } },
  } as MedicationType
  const form = { ...baseForm, treatmentStartDate: '2026-11-23' }

  it('is at most one year minus one day after the start', () => {
    const [created] = createPrescribedMedication({ ...form, executableUntil: '2027-11-23' }, undefined, medication)
    expect(created!.medication).toMatchObject({ beginMoment: 20261123, endMoment: 20271122 })
  })

  it('keeps an earlier date', () => {
    const [created] = createPrescribedMedication({ ...form, executableUntil: '2027-02-21' }, undefined, medication)
    expect(created!.medication.endMoment).toBe(20270221)
  })

  it("caps a series' later prescriptions at one year minus one day after today", () => {
    const created = createPrescribedMedication(
      { ...form, executableUntil: '2027-11-22', prescriptionsNumber: 2, periodicityTimeUnit: '30', periodicityDaysNumber: 1 },
      undefined,
      medication,
    )
    expect(created.map((c) => [c.medication.beginMoment, c.medication.endMoment])).toEqual([
      [20261123, 20271122],
      [20261223, 20271122],
    ])
  })

  it('caps a modified prescription too', () => {
    const existing = { uuid: 'x', medication: new Medication({ compoundPrescription: 'x' }) } as PrescribedMedicationType
    const [modified] = createPrescribedMedication({ ...form, executableUntil: '2027-11-23' }, existing)
    expect(modified!.medication.endMoment).toBe(20271122)
  })
})
