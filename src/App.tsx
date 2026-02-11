import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { OnlineProvider } from './context/OnlineContext'
import { LanguageProvider } from './context/LanguageContext'
import HomePage from './pages/HomePage/HomePage'
import MapPage from './pages/MapPage/MapPage'
import NewExperiencePage from './pages/NewExperiencePage/NewExperiencePage'
import SettingsPage from './pages/SettingsPage/SettingsPage'
import NodeStylePlayground from './pages/NodeStylePlayground/NodeStylePlayground'

// Cargar utilidades de datos de prueba (disponibles en window.loadTestExperiences)
import './utils/loadTestData'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OnlineProvider>
          <LanguageProvider>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/new-experience" element={<NewExperiencePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {import.meta.env.DEV && (
                <Route path="/dev/node-style" element={<NodeStylePlayground />} />
              )}
            </Routes>
          </LanguageProvider>
        </OnlineProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
