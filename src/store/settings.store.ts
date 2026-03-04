import { create } from 'zustand'

export interface AppSettings {
  // 数据存储路径
  dataPath: string
  defaultDataPath: string
  
  // 提醒方式: system = 系统通知, app = 软件自带
  reminderMode: 'system' | 'app'
  
  // 提醒声音
  soundEnabled: boolean
  soundVolume: number
}

interface SettingsStore {
  settings: AppSettings
  loading: boolean
  
  setSettings: (settings: Partial<AppSettings>) => void
  setLoading: (loading: boolean) => void
  
  fetchSettings: () => Promise<void>
  saveSettings: (settings: Partial<AppSettings>) => Promise<void>
  changeDataPath: (newPath: string) => Promise<{ success: boolean; error?: string }>
  validatePath: (path: string) => Promise<{ valid: boolean; error?: string }>
  exportData: (targetPath: string) => Promise<{ success: boolean; error?: string }>
  importData: (sourcePath: string) => Promise<{ success: boolean; error?: string }>
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: {
    dataPath: '',
    defaultDataPath: '',
    reminderMode: 'system',
    soundEnabled: true,
    soundVolume: 0.5
  },
  loading: false,
  
  setSettings: (newSettings) => set((state) => ({
    settings: { ...state.settings, ...newSettings }
  })),
  
  setLoading: (loading) => set({ loading }),
  
  fetchSettings: async () => {
    set({ loading: true })
    try {
      const settings = await window.electronAPI.settings.get()
      set({ settings })
    } catch (error) {
      console.error('Failed to fetch settings:', error)
    } finally {
      set({ loading: false })
    }
  },
  
  saveSettings: async (newSettings) => {
    try {
      const currentSettings = get().settings
      const merged = { ...currentSettings, ...newSettings }
      await window.electronAPI.settings.save(merged)
      set({ settings: merged })
    } catch (error) {
      console.error('Failed to save settings:', error)
    }
  },
  
  changeDataPath: async (newPath) => {
    try {
      const result = await window.electronAPI.settings.changeDataPath(newPath)
      if (result.success) {
        set((state) => ({
          settings: { ...state.settings, dataPath: newPath }
        }))
      }
      return result
    } catch (error) {
      return { success: false, error: String(error) }
    }
  },
  
  validatePath: async (path) => {
    try {
      return await window.electronAPI.settings.validatePath(path)
    } catch (error) {
      return { valid: false, error: String(error) }
    }
  },
  
  exportData: async (targetPath) => {
    try {
      return await window.electronAPI.settings.exportData(targetPath)
    } catch (error) {
      return { success: false, error: String(error) }
    }
  },
  
  importData: async (sourcePath) => {
    try {
      return await window.electronAPI.settings.importData(sourcePath)
    } catch (error) {
      return { success: false, error: String(error) }
    }
  }
}))
