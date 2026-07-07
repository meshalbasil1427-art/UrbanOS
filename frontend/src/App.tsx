function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <span className="text-lg font-semibold tracking-tight">UrbanOS</span>
          <span className="text-sm text-slate-400">v0.1.0</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-16">
        <h1 className="text-4xl font-bold tracking-tight">UrbanOS</h1>
        <p className="mt-4 max-w-xl text-slate-400">
          Production-ready skeleton. Backend and frontend are wired — add your
          features here.
        </p>
      </main>
    </div>
  )
}

export default App
