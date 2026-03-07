import { Suspense, lazy, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { OnlineProvider } from './context/OnlineContext'
import { LanguageProvider } from './context/LanguageContext'
import { useConsent } from './hooks/useConsent'
import WelcomeScreen from './components/WelcomeScreen/WelcomeScreen'
import ConsentModal from './components/ConsentModal/ConsentModal'
import SyncStatusBar from './components/SyncStatusBar/SyncStatusBar'
import ToastNotifications from './components/ToastNotifications/ToastNotifications'

const HomePage = lazy(() => import('./pages/HomePage/HomePage'))
const MapPage = lazy(() => import('./pages/MapPage/MapPage'))
const ExplorePage = lazy(() => import('./pages/ExplorePage/ExplorePage'))
const NewExperiencePage = lazy(() => import('./pages/NewExperiencePage/NewExperiencePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage/SettingsPage'))
const FacilitatorPage = lazy(() => import('./pages/FacilitatorPage/FacilitatorPage'))
const NodeStylePlayground = lazy(() => import('./pages/NodeStylePlayground/NodeStylePlayground'))

// Utilidades de prueba solo en desarrollo
if (import.meta.env.DEV) {
  import('./utils/loadTestData')
}

function AppRoutes() {
  const { loading, consentAccepted, consentAnswered, acceptConsent, declineConsent } = useConsent()
  const [welcomeDone, setWelcomeDone] = useState(false)

  if (loading) return null

  // First-time users: WelcomeScreen (H1.8) → ConsentModal (H1.1)
  if (!consentAnswered && !welcomeDone) {
    return <WelcomeScreen onChoose={() => setWelcomeDone(true)} />
  }

  return (
    <>
      {!consentAnswered && (
        <ConsentModal onAccept={acceptConsent} onDecline={declineConsent} />
      )}
      <ToastNotifications />
      <SyncStatusBar />
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route
            path="/new-experience"
            element={consentAccepted ? <NewExperiencePage /> : <Navigate to="/map" replace />}
          />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/facilitator" element={<FacilitatorPage />} />
          {import.meta.env.DEV && (
            <Route path="/dev/node-style" element={<NodeStylePlayground />} />
          )}
        </Routes>
      </Suspense>
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OnlineProvider>
          <LanguageProvider>
            <AppRoutes />
          </LanguageProvider>
        </OnlineProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
