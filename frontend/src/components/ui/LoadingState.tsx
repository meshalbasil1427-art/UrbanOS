interface LoadingStateProps {
  message?: string
}

export function LoadingState({
  message = 'جاري تحميل بيانات الخريطة والمؤشرات...',
}: LoadingStateProps) {
  return (
    <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-4 bg-slate-950 text-slate-300">
      <div className="relative h-10 w-10">
        <div className="absolute inset-0 rounded-full border-2 border-slate-700" />
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-sky-400" />
      </div>
      <p className="text-base font-medium text-slate-300">{message}</p>
    </div>
  )
}
