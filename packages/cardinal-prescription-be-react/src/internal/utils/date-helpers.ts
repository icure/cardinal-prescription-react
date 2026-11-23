import { PrescribedMedicationType } from '../../shared/types'

export const convertYyyyMmDdNumberToIsoDate = (dateNumber: number): string => {
  const year = Math.floor(dateNumber / 10000)
  const month = Math.floor((dateNumber % 10000) / 100)
    .toString()
    .padStart(2, '0')
  const day = (dateNumber % 100).toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

export const convertIsoDateToYyyyMmDdNumber = (isoDate: string): number => parseInt(isoDate.replace(/-/g, ''))

// Today in the user's time zone (`toISOString` would give the UTC day, yesterday after midnight).
const today = (): number => dateEncode(new Date())

export const getTreatmentStartDate = (prescribedMedication?: PrescribedMedicationType): string =>
  convertYyyyMmDdNumberToIsoDate(prescribedMedication?.medication.beginMoment ?? today())

/** The modal's "executable until": the prescription's own, or the latest Recip-e accepts, never later than that. */
export const getExecutableUntilDate = (prescribedMedication?: PrescribedMedicationType): string => {
  const start = prescribedMedication?.medication.beginMoment ?? today()
  const latest = latestExpirationDate(start)
  const end = prescribedMedication?.medication.endMoment
  return convertYyyyMmDdNumberToIsoDate(end ? Math.min(end, latest) : latest)
}

/** `date` (YYYYMMDD) one calendar year later; 29 February becomes 28 February (as Java's `plusYears`). */
export function addOneYear(date: number): number {
  const year = Math.floor(date / 10000) + 1
  const month = Math.floor(date / 100) % 100
  const lastDayOfMonth = new Date(year, month, 0).getDate()
  return year * 10000 + month * 100 + Math.min(date % 100, lastDayOfMonth)
}

/**
 * The latest "executable until" date of a prescription starting on `start` (YYYYMMDD): one year minus one
 * day after its start, and never later than one year minus one day after `sendDay`, the limit Recip-e
 * applies to the request on the day it is sent. A later date makes the Kmehr and the Recip-e request
 * disagree, and Recip-e refuses the prescription (ERR200018 / ERR200019).
 */
export function latestExpirationDate(start: number, sendDay: number = today()): number {
  return Math.min(offsetDate(addOneYear(start), -1), offsetDate(addOneYear(sendDay), -1))
}

/** `expiration` brought back to the latest one Recip-e accepts for a prescription starting on `start`. */
export function capExpirationDate(expiration: number, start: number, sendDay: number = today()): number {
  return Math.min(expiration, latestExpirationDate(start, sendDay))
}

// also known as formatToDayMonthYear
export const formatTimestamp = (timestamp?: number): string | undefined => {
  if (!timestamp) {
    return undefined
  } else {
    const date = new Date(timestamp)
    const day = String(date.getDate()).padStart(2, '0')
    const month = String(date.getMonth() + 1).padStart(2, '0') // Months are zero-based
    const year = date.getFullYear()

    return `${day}-${month}-${year}`
  }
}

export function dateDecode(date: number): Date {
  return date > 99990000 ? new Date(date / 10000000000, ((date / 100000000) % 100) - 1, (date / 1000000) % 100) : new Date(date / 10000, ((date / 100) % 100) - 1, date % 100)
}

export function dateEncode(date: Date): number {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}

export function offsetDate(date: number, offsetInDays: number): number {
  const result = new Date(dateDecode(date)) // Decode the date
  result.setDate(result.getDate() + offsetInDays) // Add or subtract the offset in days
  return dateEncode(result) // Encode it back to the required format
}
