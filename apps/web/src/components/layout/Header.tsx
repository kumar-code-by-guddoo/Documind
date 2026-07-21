import { LogOut, User, BookOpen } from 'lucide-react'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import * as Avatar from '@radix-ui/react-avatar'
import { useAuthStore } from '../../stores/authStore'
import { useNavigate } from 'react-router-dom'
import ThemeToggle from '../common/ThemeToggle' // Sprint 3: added
import MobileSidebarToggle from './MobileSidebarToggle' // Sprint 3: added

export default function Header() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : 'DM'

  return (
    <header className="h-14 border-b border-gray-200 bg-white dark:bg-gray-900 dark:border-gray-700 px-6 flex items-center justify-between shrink-0 z-10"> {/* Sprint 3: added dark mode classes */}
      <div className="flex items-center gap-2">
        <MobileSidebarToggle /> {/* Sprint 3: added */}
        <BookOpen className="h-5 w-5 text-primary-600" />
        <span className="font-semibold text-gray-900 dark:text-gray-100 text-lg tracking-tight"> {/* Sprint 3: added dark:text-gray-100 */}
          DocuMind
        </span>
      </div>

      <div className="flex items-center gap-2"> {/* Sprint 3: added wrapper for theme toggle + dropdown */}
      <ThemeToggle /> {/* Sprint 3: added */}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
            aria-label="User menu"
          >
            <Avatar.Root className="h-8 w-8 rounded-full bg-primary-600 flex items-center justify-center overflow-hidden">
              <Avatar.Fallback className="text-white text-xs font-semibold">
                {initials}
              </Avatar.Fallback>
            </Avatar.Root>
            <span className="text-sm text-gray-700 max-w-[160px] truncate hidden sm:block">
              {user?.email}
            </span>
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            className="z-50 min-w-[180px] rounded-lg border border-gray-200 bg-white p-1 shadow-lg animate-in fade-in-0 zoom-in-95"
            align="end"
            sideOffset={4}
          >
            <DropdownMenu.Item className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-gray-600 cursor-default select-none">
              <User className="h-4 w-4" />
              <span className="truncate max-w-[140px]">{user?.email}</span>
            </DropdownMenu.Item>

            <DropdownMenu.Separator className="my-1 h-px bg-gray-100" />

            <DropdownMenu.Item
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-red-600 cursor-pointer select-none hover:bg-red-50 focus:bg-red-50 focus:outline-none"
              onSelect={handleLogout}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      </div> {/* Sprint 3: close wrapper div */}
    </header>
  )
}
