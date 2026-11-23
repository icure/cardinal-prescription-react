import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PrescriptionModal } from './index'
import type { PrescribedMedicationType } from '../../types'
import { fakeSamSdk, sampleMedication } from '../../../testing/component-fixtures'
import { resetTestLanguage, setTestLanguage } from '../../../testing'

// Recip-e refuses a prescription executable one year or more after its start (ERR200018 / ERR200019):
// the modal offers and submits at most one year minus one day.

const renderModal = async () => {
  const onSubmit = vi.fn<(meds: PrescribedMedicationType[]) => void>()
  await act(async () => {
    render(<PrescriptionModal sdk={fakeSamSdk} medicationToPrescribe={sampleMedication} onClose={() => undefined} onSubmit={onSubmit} modalMood="create" />)
  })
  return onSubmit
}
const executableUntil = () => document.getElementById('executableUntil') as HTMLInputElement
const treatmentStart = () => document.getElementById('treatmentStartDate') as HTMLInputElement
const prescribe = async () => {
  await userEvent.type(screen.getByRole('combobox', { name: 'Posologie' }), '1 comprimé par jour')
  await userEvent.keyboard('{Escape}')
  await userEvent.click(screen.getByRole('button', { name: 'Soumettre' }))
}

describe('PrescriptionModal "executable until"', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 23, 10, 0))
    setTestLanguage('fr')
  })
  afterEach(() => {
    cleanup()
    resetTestLanguage()
    vi.useRealTimers()
  })

  it('defaults to one year minus one day after the start, and offers no later date', async () => {
    await renderModal()
    expect(executableUntil().value).toBe('2027-11-22')
    expect(executableUntil().max).toBe('2027-11-22')
  })

  it('submits the default date, which Recip-e accepts', async () => {
    const onSubmit = await renderModal()
    await prescribe()
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0][0][0]!.medication).toMatchObject({ beginMoment: 20261123, endMoment: 20271122 })
  })

  it('refuses a date one year after the start', async () => {
    const onSubmit = await renderModal()
    fireEvent.change(executableUntil(), { target: { value: '2027-11-23' } })
    await prescribe()
    await waitFor(() => expect(executableUntil()).toHaveAttribute('aria-invalid', 'true'))
    expect(screen.getByText('Au plus tard un an moins un jour après le début du traitement')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('moves the limit with the start date', async () => {
    await renderModal()
    fireEvent.change(treatmentStart(), { target: { value: '2027-03-01' } })
    await waitFor(() => expect(executableUntil().max).toBe('2027-11-22'))
    fireEvent.change(treatmentStart(), { target: { value: '2026-06-01' } })
    await waitFor(() => expect(executableUntil().max).toBe('2027-05-31'))
  })
})
