import { AnimatePresence, motion } from 'framer-motion'
import { FiMoon, FiSun } from 'react-icons/fi'
import { useTheme } from '../theme'

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <button onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} title={dark ? 'Light mode' : 'Dark mode'}
      className={`relative flex h-10 w-[72px] items-center rounded-full border border-line bg-panel2 p-1 transition ${className}`}>
      <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={`grid h-8 w-8 place-items-center rounded-full text-white shadow-lg ${dark ? 'ml-auto bg-gradient-to-br from-indigo-500 to-purple-700' : 'bg-gradient-to-br from-amber-400 to-orange-500'}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }}>
            {dark ? <FiMoon /> : <FiSun />}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  )
}
