// =============================================================================
// useThemeStore — Light/Dark mode toggle with localStorage persistence
// =============================================================================

import { create } from 'zustand'

const useThemeStore = create((set) => ({
    theme: 'light',

    toggleTheme: () => set(() => {
        localStorage.setItem('bmind-theme', 'light')
        document.documentElement.classList.add('light')
        document.documentElement.classList.remove('dark')
        return { theme: 'light' }
    }),

    initTheme: () => {
        localStorage.setItem('bmind-theme', 'light')
        document.documentElement.classList.add('light')
        document.documentElement.classList.remove('dark')
        return 'light'
    },
}))

export default useThemeStore
