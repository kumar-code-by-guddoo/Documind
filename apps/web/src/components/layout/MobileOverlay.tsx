import { useEffect, useState } from 'react'
import { useUIStore } from '../../stores/uiStore'

export default function MobileOverlay() {
  const { sidebarOpen, closeSidebar } = useUIStore()
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  if (!sidebarOpen || !isMobile) return null

  return (
    <div
      className="fixed inset-0 z-20 bg-black/50 md:hidden"
      onClick={closeSidebar}
      aria-hidden="true"
    />
  )
}
