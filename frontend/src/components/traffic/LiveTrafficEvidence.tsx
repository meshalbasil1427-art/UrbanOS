import type { TomTomEvidenceState } from '../../types/tomTom'
import { tomTomRouteColor } from '../../lib/tomTomRouteStyles'

interface LiveTrafficEvidenceProps {
  evidence: TomTomEvidenceState
  onRefresh: () => void
  compact?: boolean
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)} ث`
  return `${Math.round(seconds / 60)} د`
}

function formatDistance(meters: number): string {
  return meters >= 1000 ? `${(meters / 1000).toFixed(1)} كم` : `${Math.round(meters)} م`
}

export function LiveTrafficEvidence({ evidence, onRefresh, compact = false }: LiveTrafficEvidenceProps) {
  if (evidence.status === 'idle') return null
  return (
    <section className={compact ? 'live-traffic-card live-traffic-card--compact' : 'live-traffic-card'} aria-label="الحالة المرورية الحالية">
      <div className="live-traffic-card__header">
        <div>
          <p className="live-traffic-card__eyebrow">
            دليل إضافي من TomTom{evidence.status === 'stale' ? ' · يحتاج تحديثًا' : evidence.status === 'fresh' ? ' · حي' : ''}
          </p>
          <h3>الحالة المرورية الحالية</h3>
        </div>
        <button type="button" onClick={onRefresh} disabled={evidence.status === 'loading'}>
          {evidence.status === 'loading' ? 'جارٍ التحديث…' : 'تحديث'}
        </button>
      </div>

      {evidence.traffic ? (
        <div className="live-traffic-card__metrics">
          <div><strong dir="ltr">{Math.round(evidence.traffic.currentSpeedKph)}</strong><span>كم/س السرعة الحالية</span></div>
          <div><strong dir="ltr">{formatDuration(evidence.traffic.delaySeconds)}</strong><span>تأخير عن التدفق الحر</span></div>
          <div><strong dir="ltr">{evidence.incidents.length}</strong><span>حوادث مؤثرة مباشرة</span></div>
        </div>
      ) : <p className="live-traffic-card__empty">{evidence.status === 'loading' ? 'جارٍ طلب الدليل المروري للطريق المحدد…' : 'الدليل المروري الحي غير متاح حاليًا.'}</p>}

      {evidence.traffic?.roadClosure ? <p className="live-traffic-card__alert">يشير مصدر TomTom إلى إغلاق على المقطع المروري الأقرب.</p> : null}
      {evidence.error ? <p className="live-traffic-card__warning" role="status">{evidence.error}</p> : null}
      {!compact && evidence.traffic ? (
        <p className="live-traffic-card__detail" dir="rtl">
          التدفق الحر <span dir="ltr">{Math.round(evidence.traffic.freeFlowSpeedKph)} كم/س</span>
          {' · '}ثقة المصدر <span dir="ltr">{Math.round(evidence.traffic.confidence * 100)}%</span>
        </p>
      ) : null}
      {compact && evidence.routes.length > 0 ? (
        <div className="live-traffic-card__routes live-traffic-card__routes--compact">
          <h4>مسارات مقترحة للمراجعة</h4>
          <ol>{evidence.routes.map((route, index) => <li key={route.id}><span className="live-traffic-card__route-label"><i style={{ backgroundColor: tomTomRouteColor(index) }} aria-hidden="true" />مسار {index + 1}</span><strong dir="ltr">{formatDuration(route.travelTimeSeconds)}</strong></li>)}</ol>
          <p>للمقارنة فقط؛ اعتماد التحويل من اختصاص الجهة البلدية.</p>
        </div>
      ) : null}
      {!compact && evidence.incidents.length > 0 ? (
        <div className="live-traffic-card__incidents">
          <h4>الحوادث والإغلاقات المؤثرة مباشرة</h4>
          <ul>{evidence.incidents.slice(0, 3).map((incident) => <li key={incident.id}><strong>{incident.categoryAr}</strong><span>{incident.relevanceReasonAr}</span>{incident.delaySeconds != null ? <small>تأخير {formatDuration(incident.delaySeconds)}</small> : null}</li>)}</ul>
        </div>
      ) : null}
      {!compact && evidence.traffic && evidence.incidents.length === 0 && !evidence.error ? (
        <p className="live-traffic-card__empty">لا توجد حوادث مؤثرة مباشرة على الحالة حاليًا.</p>
      ) : null}
      {!compact ? (
        <div className="live-traffic-card__routes">
          <div><h4>مسارات مقترحة للمراجعة</h4><p>بدائل مرورية للمقارنة، وليست تحويلات معتمدة.</p></div>
          {evidence.routes.length > 0 ? <ol>{evidence.routes.map((route, index) => <li key={route.id}><span className="live-traffic-card__route-label"><i style={{ backgroundColor: tomTomRouteColor(index) }} aria-hidden="true" />المسار {index + 1}{route.isPrimary ? ' · مرجعي' : ' · بديل'}</span><strong dir="ltr">{formatDuration(route.travelTimeSeconds)} · {formatDistance(route.distanceMeters)}</strong><small>تأخير {formatDuration(route.trafficDelaySeconds)}</small></li>)}</ol> : <p className="live-traffic-card__empty">لا توجد بدائل قابلة للمقارنة من الخدمة حاليًا.</p>}
        </div>
      ) : null}
      <p className="live-traffic-card__source">بيانات حية من TomTom · آخر تحديث {evidence.refreshedAt ? new Date(evidence.refreshedAt).toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) : 'غير متاح'}</p>
    </section>
  )
}
