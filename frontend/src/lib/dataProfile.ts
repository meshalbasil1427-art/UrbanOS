export type DataProfile = 'baseline' | 'extended_demo'

/** Build-time expectation only — never treated as proof of the server's actual profile. */
export const expectedDataProfile: DataProfile =
  import.meta.env.VITE_RASED_DATA_PROFILE === 'extended_demo' ? 'extended_demo' : 'baseline'

export function dataProfileLabelAr(profile: DataProfile): string {
  return profile === 'extended_demo' ? 'التجريبي الموسع' : 'الأساسي'
}

/**
 * Whether the extended demo profile is actually running, per the backend
 * model context — never derived from the frontend build's expectation, so a
 * mismatch never lets a build-time flag pose as an operational fact.
 */
export function isExtendedDemoRuntime(runtimeProfile: DataProfile | null): boolean {
  return runtimeProfile === 'extended_demo'
}

export function rasedCoverageLabelAr(runtimeProfile: DataProfile | null): string {
  return isExtendedDemoRuntime(runtimeProfile)
    ? 'نطاق راصد التجريبي الموسع'
    : 'تغطية نموذجية لمحاور رئيسية وأحياء مختارة'
}

/**
 * Backend model context is the actual source of truth for the running data
 * profile; `VITE_RASED_DATA_PROFILE` is only the frontend build's expectation.
 * Returns an Arabic explanation when they disagree, or `null` when they match
 * (or the runtime profile is not yet known).
 */
export function profileMismatchMessageAr(runtimeProfile: DataProfile | null): string | null {
  if (!runtimeProfile || runtimeProfile === expectedDataProfile) return null
  return `تعارض في نطاق البيانات: الواجهة مبنية على نطاق "${dataProfileLabelAr(expectedDataProfile)}" بينما الخادم الفعلي يشغّل نطاق "${dataProfileLabelAr(runtimeProfile)}". لا يمكن بدء وضع العرض أمام لجنة التحكيم حتى يتطابق النطاقان.`
}
