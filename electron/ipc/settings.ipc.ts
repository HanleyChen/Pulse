import { ipcMain, app, dialog } from 'electron'
import { promises as fs } from 'fs'
import { join, dirname } from 'path'
import { setReminderMode } from '../services/reminder.service'

const DEFAULT_DATA_DIR = join(app.getPath('userData'), 'data')
const SETTINGS_FILE = join(app.getPath('userData'), 'settings.json')

export interface AppSettings {
  dataPath: string
  defaultDataPath: string
  reminderMode: 'system' | 'app'
  soundEnabled: boolean
  soundVolume: number
}

const defaultSettings: AppSettings = {
  dataPath: DEFAULT_DATA_DIR,
  defaultDataPath: DEFAULT_DATA_DIR,
  reminderMode: 'system',
  soundEnabled: true,
  soundVolume: 0.5
}

async function loadSettings(): Promise<AppSettings> {
  try {
    const content = await fs.readFile(SETTINGS_FILE, 'utf-8')
    const saved = JSON.parse(content)
    return { ...defaultSettings, ...saved, defaultDataPath: DEFAULT_DATA_DIR }
  } catch {
    return { ...defaultSettings }
  }
}

async function saveSettings(settings: AppSettings): Promise<void> {
  await fs.writeFile(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8')
}

async function validatePath(path: string): Promise<{ valid: boolean; error?: string }> {
  try {
    // 检查路径是否存在
    try {
      const stat = await fs.stat(path)
      if (!stat.isDirectory()) {
        return { valid: false, error: '所选路径不是文件夹' }
      }
    } catch {
      // 路径不存在，尝试创建
      try {
        await fs.mkdir(path, { recursive: true })
      } catch (mkdirError) {
        return { valid: false, error: `无法创建文件夹: ${mkdirError}` }
      }
    }
    
    // 检查读写权限
    const testFile = join(path, '.write_test_' + Date.now())
    try {
      await fs.writeFile(testFile, 'test')
      await fs.unlink(testFile)
    } catch {
      return { valid: false, error: '没有该目录的读写权限' }
    }
    
    return { valid: true }
  } catch (error) {
    return { valid: false, error: String(error) }
  }
}

async function copyFile(src: string, dest: string): Promise<void> {
  await fs.mkdir(dirname(dest), { recursive: true })
  await fs.copyFile(src, dest)
}

async function changeDataPath(newPath: string): Promise<{ success: boolean; error?: string }> {
  // 验证新路径
  const validation = await validatePath(newPath)
  if (!validation.valid) {
    return { success: false, error: validation.error }
  }
  
  const settings = await loadSettings()
  const oldPath = settings.dataPath
  
  // 如果新旧路径相同，直接返回成功
  if (oldPath === newPath) {
    return { success: true }
  }
  
  try {
    // 复制数据文件到新路径
    const dataFiles = ['calendar.json', 'todo.json', 'gantt.json']
    
    for (const file of dataFiles) {
      const srcFile = join(oldPath, file)
      const destFile = join(newPath, file)
      
      try {
        await fs.access(srcFile)
        await copyFile(srcFile, destFile)
      } catch {
        // 源文件不存在，创建空文件
        const defaults: Record<string, object> = {
          'calendar.json': { events: [] },
          'todo.json': { boards: [] },
          'gantt.json': { projects: [] }
        }
        await fs.writeFile(destFile, JSON.stringify(defaults[file], null, 2), 'utf-8')
      }
    }
    
    // 更新设置
    settings.dataPath = newPath
    await saveSettings(settings)
    
    return { success: true }
  } catch (error) {
    return { success: false, error: `数据迁移失败: ${error}` }
  }
}

async function exportData(targetPath: string): Promise<{ success: boolean; error?: string }> {
  const validation = await validatePath(targetPath)
  if (!validation.valid) {
    return { success: false, error: validation.error }
  }
  
  const settings = await loadSettings()
  const dataFiles = ['calendar.json', 'todo.json', 'gantt.json']
  
  try {
    for (const file of dataFiles) {
      const srcFile = join(settings.dataPath, file)
      const destFile = join(targetPath, file)
      
      try {
        await fs.access(srcFile)
        await copyFile(srcFile, destFile)
      } catch {
        // 文件不存在，跳过
      }
    }
    
    return { success: true }
  } catch (error) {
    return { success: false, error: `导出失败: ${error}` }
  }
}

async function importData(sourcePath: string): Promise<{ success: boolean; error?: string }> {
  const settings = await loadSettings()
  const dataFiles = ['calendar.json', 'todo.json', 'gantt.json']
  
  try {
    // 先验证源文件
    for (const file of dataFiles) {
      const srcFile = join(sourcePath, file)
      try {
        const content = await fs.readFile(srcFile, 'utf-8')
        JSON.parse(content) // 验证 JSON 格式
      } catch {
        // 文件不存在或格式错误，跳过
      }
    }
    
    // 备份当前数据
    const backupPath = join(settings.dataPath, `backup_${Date.now()}`)
    await fs.mkdir(backupPath, { recursive: true })
    
    for (const file of dataFiles) {
      const srcFile = join(settings.dataPath, file)
      const backupFile = join(backupPath, file)
      try {
        await fs.access(srcFile)
        await copyFile(srcFile, backupFile)
      } catch {
        // 文件不存在，跳过
      }
    }
    
    // 导入新数据
    for (const file of dataFiles) {
      const srcFile = join(sourcePath, file)
      const destFile = join(settings.dataPath, file)
      try {
        await fs.access(srcFile)
        await copyFile(srcFile, destFile)
      } catch {
        // 文件不存在，跳过
      }
    }
    
    return { success: true }
  } catch (error) {
    return { success: false, error: `导入失败: ${error}` }
  }
}

export function registerSettingsIpc(): void {
  ipcMain.handle('settings:get', async () => {
    return await loadSettings()
  })
  
  ipcMain.handle('settings:save', async (_event, settings: AppSettings) => {
    await saveSettings(settings)
    // 同步更新提醒服务的模式
    setReminderMode(settings.reminderMode)
  })
  
  ipcMain.handle('settings:changeDataPath', async (_event, newPath: string) => {
    return await changeDataPath(newPath)
  })
  
  ipcMain.handle('settings:validatePath', async (_event, path: string) => {
    return await validatePath(path)
  })
  
  ipcMain.handle('settings:exportData', async (_event, targetPath: string) => {
    return await exportData(targetPath)
  })
  
  ipcMain.handle('settings:importData', async (_event, sourcePath: string) => {
    return await importData(sourcePath)
  })
  
  ipcMain.handle('settings:selectFolder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: '选择数据存储位置'
    })
    
    if (result.canceled || result.filePaths.length === 0) {
      return null
    }
    
    return result.filePaths[0]
  })
}

// 获取当前数据路径（供其他模块使用）
export async function getDataPath(): Promise<string> {
  const settings = await loadSettings()
  return settings.dataPath
}
