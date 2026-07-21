import { Menu, X } from 'lucide-react'
import { useUIStore } from '../../stores/uiStore'

export default function MobileSidebarToggle() {
  const { sidebarOpen, toggleSidebar } = useUIStore()

  return (
    <button
      onClick={toggleSidebar}
      className="md:hidden rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
      aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
    >
      {sidebarOpen ? (
        <X className="h-5 w-5" />
      ) : (
        <Menu className="h-5 w-5" />
      )}
    </button>
  )
}
