import { app, shell, BrowserWindow, ipcMain, Notification, Tray, Menu, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { registerCalendarIpc } from './ipc/calendar.ipc'
import { registerTodoIpc } from './ipc/todo.ipc'
import { registerGanttIpc } from './ipc/gantt.ipc'
import { registerSettingsIpc } from './ipc/settings.ipc'
import { startReminderService, setReminderMode, setMainWindow } from './services/reminder.service'
import { initStorage } from './services/storage.service'
import { promises as fs } from 'fs'

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    show: true,  // 直接显示窗口，不等待 ready-to-show
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: '#1e1e2e',
    icon: getIconPath(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  // 添加调试：监听页面加载失败
  mainWindow.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error('[Window] Load failed:', errorCode, errorDescription, validatedURL)
  })

  // 添加调试：监听页面加载完成
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('[Window] Page loaded')
  })

  // 添加调试：监听 DOM 加载完成
  mainWindow.webContents.on('dom-ready', () => {
    console.log('[Window] DOM ready')
  })

  // 转发渲染进程的 console 日志到主进程
  mainWindow.webContents.on('console-message', (_event, level, message, line, sourceId) => {
    const levelStr = ['LOG', 'WARN', 'ERROR'][level] || 'INFO'
    // 转发所有错误日志，以及包含 [App] 或 [Reminder] 的日志
    if (level === 2 || message.includes('[App]') || message.includes('[Reminder]')) {
      console.log(`[Renderer ${levelStr}] ${message}`)
    }
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // 最小化到托盘而不是关闭
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault()
      mainWindow?.hide()
    }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    console.log('[Window] Dev mode, loading URL:', process.env['ELECTRON_RENDERER_URL'])
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    // 生产环境使用 loadFile 加载
    const htmlPath = join(__dirname, '../renderer/index.html')
    console.log('[Window] Production mode, loading file:', htmlPath)
    mainWindow.loadFile(htmlPath)
  }
}

function getIconPath(): string {
  if (process.platform === 'win32') {
    if (is.dev) {
      return join(__dirname, '../../resources/icon.ico')
    }
    return join(process.resourcesPath, 'icon.ico')
  }
  if (is.dev) {
    return join(__dirname, '../../resources/icon.png')
  }
  return join(process.resourcesPath, 'icon.png')
}

function createTray(): void {
  const iconPath = getIconPath()
  let trayIcon: nativeImage
  
  try {
    trayIcon = nativeImage.createFromPath(iconPath)
    if (trayIcon.isEmpty()) {
      trayIcon = nativeImage.createEmpty()
    } else {
      // 系统托盘需要小图标，resize 到 16x16
      trayIcon = trayIcon.resize({ width: 16, height: 16 })
    }
  } catch {
    trayIcon = nativeImage.createEmpty()
  }

  tray = new Tray(trayIcon.isEmpty() ? nativeImage.createFromDataURL('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAGXSURBVFhH7ZY9TsNAEIW9NqIgHZfgABQUFHRIVLmA6OgQFUegpKCipKJBlFyAC1BQpKNDVFREcgRCYPl5Z+31Oj9eJ4KCJ33y7My+ndmdWUtRFEVRlP+E9fbx05sn4+urzD4lnMJZ3IqY9PDwDmdxK8Lz8R5O41YEz99gnMKtCMejCc7jVoTt8hbnciuC7TKGC7kV4fdhAZdxK0L/yQmu5FaE1tYFLuZWhMb6OS7nVoTa6hmu4FaE6vIpruJWhMrSCa7kVoTy4jGu5laE0sIRruFWhOL8Ia7lVoTC3AGu51aE/OwBN3ArQm52n5u4FSE3s8dt3IqQnd7jVm5FyEztcju3IqQn93iAWxFS4zu+x60IyfEdH+JWhMTojk9wK0J8eJunuRUhNrTN07hbMcHBTS7DVoTowCaXcCsieug6U3l4e4db4M/38vR6pXqjT2FsTrgjbA6H7LkWPa8zGsAz49GMzobsFvuwl+5Hj64FzD8wPsbmMAJ/wsJuuRs9GxmkPdJBOig9JD0t2SMPpU/LT0p/VhRFURRF+UdY1jeyNE/EqvxsIQAAAABJRU5ErkJggg==') : trayIcon)

  const contextMenu = Menu.buildFromTemplate([
    {
      label: '打开主窗口',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
        }
      }
    },
    {
      type: 'separator'
    },
    {
      label: '退出',
      click: () => {
        app.isQuitting = true
        app.quit()
      }
    }
  ])

  tray.setToolTip('Pulse')
  tray.setContextMenu(contextMenu)

  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show()
      mainWindow.focus()
    }
  })
}

// 窗口控制 IPC
function registerWindowIpc(): void {
  ipcMain.on('window:minimize', () => {
    mainWindow?.minimize()
  })

  ipcMain.on('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize()
    } else {
      mainWindow?.maximize()
    }
  })

  ipcMain.on('window:close', () => {
    mainWindow?.hide()
  })

  ipcMain.handle('window:isMaximized', () => {
    return mainWindow?.isMaximized()
  })
  
  ipcMain.on('window:setAlwaysOnTop', (_event, flag: boolean) => {
    mainWindow?.setAlwaysOnTop(flag, 'floating')
    if (flag) {
      mainWindow?.show()
      mainWindow?.focus()
    }
  })
}

// 提醒触发时发送到渲染进程
export function sendReminderToRenderer(event: { id: string; title: string; description?: string }): void {
  // 发送系统通知
  if (Notification.isSupported()) {
    const notification = new Notification({
      title: 'Pulse 提醒',
      body: event.title,
      icon: getIconPath()
    })
    notification.show()
  }

  // 发送到渲染进程播放声音
  mainWindow?.webContents.send('reminder:triggered', event)
}

app.whenReady().then(async () => {
  // 设置应用 ID
  electronApp.setAppUserModelId('com.pulse')

  // 开发时默认打开开发者工具
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // 初始化存储
  await initStorage()

  // 注册 IPC 处理器
  registerWindowIpc()
  registerCalendarIpc()
  registerTodoIpc()
  registerGanttIpc()
  registerSettingsIpc()

  createWindow()
  createTray()

  // 设置主窗口引用给提醒服务
  if (mainWindow) {
    setMainWindow(mainWindow)
  }

  // 加载设置并同步提醒模式
  try {
    const settingsPath = join(app.getPath('userData'), 'settings.json')
    const content = await fs.readFile(settingsPath, 'utf-8')
    const settings = JSON.parse(content)
    if (settings.reminderMode) {
      setReminderMode(settings.reminderMode)
    }
  } catch {
    // 设置文件不存在，使用默认值
  }

  // 启动提醒服务
  startReminderService()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// 扩展 app 类型
declare module 'electron' {
  interface App {
    isQuitting?: boolean
  }
}
