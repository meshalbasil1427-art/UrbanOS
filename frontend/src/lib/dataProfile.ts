export type DataProfile = 'baseline' | 'extended_demo'

/** Build-time expectation only — never treated as proof of the server's actual profile. */
export const expectedDataProfile: DataProfile =
  import.meta.env.VITE_RASED_DATA_PROFILE === 'extended_demo' ? 'extended_demo' : 'baseline'

export const isExtendedDemoProfile = expectedDataProfile === 'extended_demo'

export const rasedCoverageLabelAr = isExtendedDemoProfile
  ? 'نطاق راصد التجريبي الموسع'
  : 'تغطية نموذجية لمحاور رئيسية وأحياء مختارة'

export function dataProfileLabelAr(profile: DataProfile): string {
  return profile === 'extended_demo' ? 'التجريبي الموسع' : 'الأساسي'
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
