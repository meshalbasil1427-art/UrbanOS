/** Municipal Arabic wording derived from existing decision flags only. */

const DECISION_FLAG_AR: Record<string, string> = {
  TrafficManagementReviewFlag: 'يتطلب مراجعة مرورية',
  CoordinationReviewFlag: 'فرصة تنسيق مرتفعة',
  PublicCommunicationPriorityFlag: 'يتطلب إشعار السكان',
  FragileRoadImpactFlag: 'الطريق يحتاج مراجعة',
  MonitoringPriorityFlag: 'يحتاج متابعة مبكرة',
  NormalMonitoringFlag: 'لم يرصد النموذج إشارات تصعيد إضافية',
}

const DECISION_EXPLANATION_AR: Record<string, string> = {
  FragileRoadImpactFlag:
    'يرتبط المشروع بطريق تبلغ موثوقيته أقل من مستوى الاعتماد المطمئن.',
  TrafficManagementReviewFlag:
    'بلغ مستوى أثر المشروع حد المراجعة المرورية، ولذلك يحتاج إلى مراجعة خطة إدارة الحركة.',
  CoordinationReviewFlag:
    'يوجد مشروع آخر على الطريق نفسه، وتستدعي الحالة مراجعة التوقيت بين الجهات ذات العلاقة.',
  MonitoringPriorityFlag:
    'يُنصح بمراجعة حالة الطريق والمشاريع القائمة عليه قبل اعتماد أعمال جديدة.',
  NormalMonitoringFlag:
    'لم يرصد النموذج إشارات تصعيد إضافية. ولا تمثل هذه النتيجة اعتمادًا للتنفيذ.',
  PublicCommunicationPriorityFlag:
    'قد يؤثر المشروع في مرافق حساسة أو حركة السكان، لذلك يُنصح بالتواصل المبكر.',
}

export function decisionFlagLabelAr(flagType: string | undefined): string {
  if (!flagType) return 'غير متوفر'
  return DECISION_FLAG_AR[flagType] ?? 'يتطلب مراجعة قبل الاعتماد'
}

export function decisionExplanationAr(
  flagType: string | undefined,
  fallback?: string | null,
  scores?: { uriScore?: number; uiiScore?: number },
): string {
  if (!flagType) return 'غير متوفر'

  if (flagType === 'FragileRoadImpactFlag' && scores?.uriScore != null) {
    return `يرتبط المشروع بطريق تبلغ موثوقيته ${scores.uriScore} من 100، وهي أقل من مستوى الاعتماد المطمئن.`
  }
  if (flagType === 'TrafficManagementReviewFlag' && scores?.uiiScore != null) {
    return `بلغ مستوى أثر المشروع ${scores.uiiScore} من 100، ولذلك يحتاج إلى مراجعة خطة إدارة الحركة.`
  }

  if (DECISION_EXPLANATION_AR[flagType]) return DECISION_EXPLANATION_AR[flagType]
  if (fallback && !/[A-Za-z]{4,}/.test(fallback)) return fallback
  return decisionFlagLabelAr(flagType)
}

export function trafficReviewSectionTitle(): string {
  return 'أسباب التوصية'
}

export function municipalRecommendation(primaryFlag: string | undefined): string {
  if (!primaryFlag || primaryFlag === 'NormalMonitoringFlag') {
    return 'لم يرصد النموذج إشارات تصعيد إضافية. ولا تمثل هذه النتيجة اعتمادًا للتنفيذ.'
  }
  if (primaryFlag === 'MonitoringPriorityFlag') {
    return 'يتطلب مراجعة قبل الاعتماد'
  }
  if (primaryFlag === 'TrafficManagementReviewFlag') {
    return 'يتطلب مراجعة مرورية'
  }
  if (primaryFlag === 'CoordinationReviewFlag') {
    return 'فرصة تنسيق مرتفعة'
  }
  if (primaryFlag === 'FragileRoadImpactFlag') {
    return 'الطريق يحتاج مراجعة'
  }
  if (primaryFlag === 'PublicCommunicationPriorityFlag') {
    return 'يتطلب إشعار السكان'
  }
  return decisionFlagLabelAr(primaryFlag)
}

export function roadProposedActionAr(primaryFlag: string | undefined): string {
  if (!primaryFlag || primaryFlag === 'NormalMonitoringFlag') {
    return 'لم يرصد النموذج إشارات تصعيد إضافية. ولا تمثل هذه النتيجة اعتمادًا للتنفيذ.'
  }
  if (
    primaryFlag === 'MonitoringPriorityFlag' ||
    primaryFlag === 'FragileRoadImpactFlag' ||
    primaryFlag === 'CoordinationReviewFlag'
  ) {
    return 'راجع المشاريع القائمة ونسّق التنفيذ قبل اعتماد أعمال جديدة.'
  }
  if (primaryFlag === 'TrafficManagementReviewFlag') {
    return 'يتطلب مراجعة مرورية'
  }
  return municipalRecommendation(primaryFlag)
}
