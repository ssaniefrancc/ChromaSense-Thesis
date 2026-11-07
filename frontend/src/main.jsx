import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import Login from './analytics/components/Login.jsx'
import './index.css'
import './authkit.css'
import './authkit-studio.css'

const AnalyticsPage = lazy(() => import('./analytics/AnalyticsPage.jsx'))
const isAnalytics = /^\/analytics(?:\/|$)/.test(window.location.pathname)

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        {isAnalytics ? (
            <Suspense fallback={<Login checking />}>
                <AnalyticsPage />
            </Suspense>
        ) : <App />}
    </React.StrictMode>,
)
