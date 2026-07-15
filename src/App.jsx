import Scene from './components/Scene'
import UI from './components/UI'

export default function App() {
  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#07070a]">
      <Scene />
      <UI />
    </main>
  )
}
