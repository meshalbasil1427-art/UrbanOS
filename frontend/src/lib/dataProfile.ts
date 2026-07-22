export const isExtendedDemoProfile =
  import.meta.env.VITE_RASED_DATA_PROFILE === 'extended_demo'

export const rasedCoverageLabelAr = isExtendedDemoProfile
  ? 'نطاق راصد التجريبي الموسع'
  : 'تغطية نموذجية لمحاور رئيسية وأحياء مختارة'
