/**
 * Quiet placeholder communicating that a decision panel exists and where it
 * will appear, without occupying the drawer's actual layout space or
 * touching `DecisionDrawer` itself — the reserved-panel affordance the
 * workspace lacked when nothing was selected.
 */
export function MapDecisionHint() {
  return (
    <p className="map-decision-hint" role="status">
      اختر طريقًا أو مشروعًا أو مرفقًا لعرض لوحة القرار
    </p>
  )
}
