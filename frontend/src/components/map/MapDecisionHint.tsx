import { Button } from '../ui/Button'

interface MapDecisionHintProps {
  onSearchRoad: () => void
  onBrowsePriority: () => void
}

/**
 * The empty-selection decision prompt — communicates that Rased is a
 * decision platform even before anything is selected, without blocking the
 * map or occupying the `DecisionDrawer`'s actual layout space. Replaced by
 * `DecisionDrawer` the moment a road, project, or facility is selected.
 */
export function MapDecisionHint({ onSearchRoad, onBrowsePriority }: MapDecisionHintProps) {
  return (
    <div className="map-decision-hint" role="status">
      <p className="map-decision-hint__title">القرار يبدأ من الطريق</p>
      <p className="map-decision-hint__body">
        اختر طريقًا أو مشروعًا على الخريطة لعرض المؤشرات، العلاقات، وأسباب التوصية.
      </p>
      <div className="map-decision-hint__actions">
        <Button variant="secondary" size="sm" onClick={onSearchRoad}>
          ابحث عن طريق
        </Button>
        <Button variant="tertiary" size="sm" onClick={onBrowsePriority}>
          استعرض الطرق ذات الأولوية
        </Button>
      </div>
    </div>
  )
}
