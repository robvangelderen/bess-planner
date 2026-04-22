import { PlannerLayout } from '@/components/layout/PlannerLayout'
import { AppGoogleProvider } from '@/auth/AppGoogleProvider'

export function App() {
  return (
    <AppGoogleProvider>
      <PlannerLayout />
    </AppGoogleProvider>
  )
}

