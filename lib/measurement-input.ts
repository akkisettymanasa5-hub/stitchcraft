import { measurementValue, str } from './api'
import { MEASUREMENT_FIELDS } from './domain'

export function parseMeasurement(body: Record<string, unknown>) {
  const values = Object.fromEntries(MEASUREMENT_FIELDS.map((f) => [f.key, measurementValue(body[f.key], f.label)]))
  const gender = ['female', 'male', 'unspecified'].includes(body.gender as string) ? (body.gender as string) : 'unspecified'
  return {
    profile_name: str(body.profile_name, { required: true, max: 50, field: 'Profile name' }),
    gender,
    notes: str(body.notes, { max: 300, field: 'Notes' }),
    values,
  }
}
