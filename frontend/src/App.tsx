import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.tsx'
import RequireAuth from './components/RequireAuth.tsx'
import Entrar from './pages/Entrar.tsx'
import Hoje from './pages/Hoje.tsx'
import { EditarEntrada, NovaEntrada } from './pages/EntradaForm.tsx'
import { Diario, EntradaDetalhe } from './pages/Diario.tsx'
import Grimorio from './pages/Grimorio.tsx'
import Ficha from './pages/Ficha.tsx'
import { EditarFicha, NovaFicha } from './pages/FichaForm.tsx'
import { NaoEncontrado } from './pages/EmBreve.tsx'
import { TarotCarta, TarotLista } from './pages/Tarot.tsx'
import { TarotDiario, TarotLeituraSalva } from './pages/TarotDiario.tsx'
import { TarotTiragens } from './pages/Tiragens.tsx'
import { Calendario } from './pages/Calendario.tsx'
import { CalendarioMes } from './pages/CalendarioMes.tsx'

export default function App() {
  return (
    <Routes>
      <Route path="entrar" element={<Entrar />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Hoje />} />
        <Route path="nova-entrada" element={<NovaEntrada />} />
        <Route path="diario" element={<Diario />} />
        <Route path="diario/:id" element={<EntradaDetalhe />} />
        <Route path="diario/:id/editar" element={<EditarEntrada />} />
        <Route path="grimorio" element={<Grimorio />} />
        <Route path="grimorio/nova" element={<NovaFicha />} />
        <Route path="grimorio/:id" element={<Ficha />} />
        <Route path="grimorio/:id/editar" element={<EditarFicha />} />
        <Route path="tarot" element={<TarotLista />} />
        <Route path="tarot/tiragens" element={<TarotTiragens />} />
        <Route path="tarot/diario" element={<TarotDiario />} />
        <Route path="tarot/diario/:id" element={<TarotLeituraSalva />} />
        <Route path="tarot/:carta" element={<TarotCarta />} />
        <Route path="sabbats" element={<Calendario />} />
        <Route path="calendario" element={<CalendarioMes />} />
        <Route path="*" element={<NaoEncontrado />} />
      </Route>
    </Routes>
  )
}
