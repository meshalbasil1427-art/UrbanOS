/** Municipal recommendation wording derived from existing decision primary_flag only. */

const DECISION_FLAG_AR: Record<string, string> = {
  TrafficManagementReviewFlag: 'مراجعة إدارة المرور',
  CoordinationReviewFlag: 'مراجعة تنسيق',
  PublicCommunicationPriorityFlag: 'أولوية تواصل مع السكان',
  FragileRoadImpactFlag: 'تأثير على طريق حساس',
  MonitoringPriorityFlag: 'أولوية متابعة',
  NormalMonitoringFlag: 'متابعة اعتيادية',
}

export function decisionFlagLabelAr(flagType: string | undefined): string {
  if (!flagType) return 'غير متوفر'
  return DECISION_FLAG_AR[flagType] ?? flagType
}

export function trafficReviewSectionTitle(): string {
  return 'إشارة مراجعة مرورية'
}

export function municipalRecommendation(primaryFlag: string | undefined): string {
  if (!primaryFlag || primaryFlag === 'NormalMonitoringFlag') {
    return 'متابعة اعتيادية'
  }
  return 'يحتاج إلى مراجعة بلدية'
}
