import { JUDGE_JOURNEY_STEPS, JUDGE_JOURNEY_STEP_COUNT, judgeStepLabelAr } from '../../lib/judgeJourney'

interface JudgeJourneyGuideProps {
  stepIndex: number
  onPrevious: () => void
  onNext: () => void
  onSelectStep: (index: number) => void
  onEnd: () => void
}

export function JudgeJourneyGuide({
  stepIndex,
  onPrevious,
  onNext,
  onSelectStep,
  onEnd,
}: JudgeJourneyGuideProps) {
  const step = JUDGE_JOURNEY_STEPS[stepIndex]
  const isFirst = stepIndex === 0
  const isLast = stepIndex === JUDGE_JOURNEY_STEP_COUNT - 1

  return (
    <aside className="judge-mode-guide" aria-label="دليل العرض أمام لجنة التحكيم">
      <div>
        <p>{judgeStepLabelAr(stepIndex)}</p>
        <strong>{step.titleAr}</strong>
        <span className="judge-mode-guide__description">{step.descriptionAr}</span>
      </div>
      <ol>
        {JUDGE_JOURNEY_STEPS.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              aria-current={index === stepIndex ? 'step' : undefined}
              onClick={() => onSelectStep(index)}
            >
              {item.order} · {item.titleAr}
            </button>
          </li>
        ))}
      </ol>
      <div className="judge-mode-guide__nav">
        <button type="button" onClick={onPrevious} disabled={isFirst}>
          السابق
        </button>
        <button type="button" onClick={onNext} disabled={isLast}>
          التالي
        </button>
      </div>
      <button type="button" className="judge-mode-guide__reset" onClick={onEnd}>
        إنهاء الجولة وإعادة ضبط العرض
      </button>
    </aside>
  )
}
