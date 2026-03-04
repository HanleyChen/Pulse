import { useEffect, useState } from 'react'
import { Folder, Download, Upload, Volume2, VolumeX, Bell, Monitor, AlertCircle, Check } from 'lucide-react'
import { useSettingsStore } from '@/store/settings.store'

export default function SettingsPage() {
  const { settings, fetchSettings, saveSettings, changeDataPath, exportData, importData } = useSettingsStore()
  
  const [localPath, setLocalPath] = useState('')
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null)
  const [isChangingPath, setIsChangingPath] = useState(false)
  
  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])
  
  useEffect(() => {
    setLocalPath(settings.dataPath)
  }, [settings.dataPath])
  
  const showStatus = (type: 'success' | 'error' | 'info', message: string) => {
    setStatus({ type, message })
    setTimeout(() => setStatus(null), 3000)
  }
  
  const handleSelectFolder = async () => {
    const path = await window.electronAPI.settings.selectFolder()
    if (path) {
      setLocalPath(path)
    }
  }
  
  const handleChangeDataPath = async () => {
    if (!localPath || localPath === settings.dataPath) return
    
    setIsChangingPath(true)
    const result = await changeDataPath(localPath)
    setIsChangingPath(false)
    
    if (result.success) {
      showStatus('success', '数据存储位置已更新，数据已迁移到新位置')
    } else {
      showStatus('error', result.error || '更改失败')
      setLocalPath(settings.dataPath)
    }
  }
  
  const handleExport = async () => {
    const path = await window.electronAPI.settings.selectFolder()
    if (!path) return
    
    const result = await exportData(path)
    if (result.success) {
      showStatus('success', '数据已导出到: ' + path)
    } else {
      showStatus('error', result.error || '导出失败')
    }
  }
  
  const handleImport = async () => {
    const path = await window.electronAPI.settings.selectFolder()
    if (!path) return
    
    if (!confirm('导入数据将覆盖当前数据，当前数据会被备份。是否继续？')) {
      return
    }
    
    const result = await importData(path)
    if (result.success) {
      showStatus('success', '数据已导入，请重启应用以加载新数据')
    } else {
      showStatus('error', result.error || '导入失败')
    }
  }
  
  const handleReminderModeChange = (mode: 'system' | 'app') => {
    saveSettings({ reminderMode: mode })
  }
  
  const handleSoundToggle = () => {
    saveSettings({ soundEnabled: !settings.soundEnabled })
  }
  
  const handleVolumeChange = (volume: number) => {
    saveSettings({ soundVolume: volume })
  }
  
  return (
    <div className="h-full overflow-auto p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <h1 className="text-2xl font-semibold text-[var(--color-text)]">设置</h1>
        
        {/* 状态提示 */}
        {status && (
          <div className={`flex items-center gap-2 p-3 rounded-lg ${
            status.type === 'success' ? 'bg-green-500/10 text-green-500' :
            status.type === 'error' ? 'bg-red-500/10 text-red-500' :
            'bg-blue-500/10 text-blue-500'
          }`}>
            {status.type === 'success' ? <Check size={18} /> :
             status.type === 'error' ? <AlertCircle size={18} /> :
             <AlertCircle size={18} />}
            <span className="text-sm">{status.message}</span>
          </div>
        )}
        
        {/* 数据存储位置 */}
        <div className="bg-[var(--color-surface)] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Folder size={20} className="text-[var(--color-primary)]" />
            <h2 className="text-lg font-medium text-[var(--color-text)]">数据存储位置</h2>
          </div>
          
          <p className="text-sm text-[var(--color-text-secondary)]">
            选择数据文件的存储位置。更改位置时，现有数据会自动迁移到新位置。
          </p>
          
          <div className="flex gap-2">
            <input
              type="text"
              value={localPath}
              onChange={e => setLocalPath(e.target.value)}
              className="flex-1"
              placeholder="数据存储路径"
            />
            <button
              onClick={handleSelectFolder}
              className="px-4 py-2 bg-[var(--color-border)] text-[var(--color-text)] rounded-lg hover:bg-[var(--color-text-secondary)]/20 transition-colors"
            >
              浏览
            </button>
          </div>
          
          {localPath !== settings.dataPath && (
            <div className="flex items-center justify-between p-3 bg-yellow-500/10 rounded-lg">
              <span className="text-sm text-yellow-600 dark:text-yellow-400">
                路径已更改，点击应用以迁移数据
              </span>
              <button
                onClick={handleChangeDataPath}
                disabled={isChangingPath}
                className="px-3 py-1.5 bg-[var(--color-primary)] text-white rounded-lg text-sm hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
              >
                {isChangingPath ? '迁移中...' : '应用更改'}
              </button>
            </div>
          )}
          
          <div className="text-xs text-[var(--color-text-secondary)]">
            默认位置: {settings.defaultDataPath}
          </div>
        </div>
        
        {/* 数据备份与迁移 */}
        <div className="bg-[var(--color-surface)] rounded-xl p-5 space-y-4">
          <h2 className="text-lg font-medium text-[var(--color-text)]">数据备份与迁移</h2>
          
          <p className="text-sm text-[var(--color-text-secondary)]">
            导出数据用于备份或迁移到其他设备。导入数据时，当前数据会被备份。
          </p>
          
          <div className="flex gap-3">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-4 py-2.5 bg-[var(--color-border)] text-[var(--color-text)] rounded-lg hover:bg-[var(--color-text-secondary)]/20 transition-colors"
            >
              <Download size={18} />
              <span>导出数据</span>
            </button>
            <button
              onClick={handleImport}
              className="flex items-center gap-2 px-4 py-2.5 bg-[var(--color-border)] text-[var(--color-text)] rounded-lg hover:bg-[var(--color-text-secondary)]/20 transition-colors"
            >
              <Upload size={18} />
              <span>导入数据</span>
            </button>
          </div>
        </div>
        
        {/* 提醒方式 */}
        <div className="bg-[var(--color-surface)] rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Bell size={20} className="text-[var(--color-primary)]" />
            <h2 className="text-lg font-medium text-[var(--color-text)]">提醒方式</h2>
          </div>
          
          <p className="text-sm text-[var(--color-text-secondary)]">
            选择任务提醒的显示方式
          </p>
          
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => handleReminderModeChange('system')}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-colors ${
                settings.reminderMode === 'system'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                  : 'border-[var(--color-border)] hover:border-[var(--color-text-secondary)]'
              }`}
            >
              <Monitor size={24} className={settings.reminderMode === 'system' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'} />
              <div className="text-left">
                <div className="font-medium text-[var(--color-text)]">系统通知</div>
                <div className="text-xs text-[var(--color-text-secondary)]">使用操作系统原生通知</div>
              </div>
            </button>
            
            <button
              onClick={() => handleReminderModeChange('app')}
              className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-colors ${
                settings.reminderMode === 'app'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10'
                  : 'border-[var(--color-border)] hover:border-[var(--color-text-secondary)]'
              }`}
            >
              <Bell size={24} className={settings.reminderMode === 'app' ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]'} />
              <div className="text-left">
                <div className="font-medium text-[var(--color-text)]">应用内提醒</div>
                <div className="text-xs text-[var(--color-text-secondary)]">美观的应用内弹窗提醒</div>
              </div>
            </button>
          </div>
        </div>
        
        {/* 声音设置 */}
        <div className="bg-[var(--color-surface)] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {settings.soundEnabled ? (
                <Volume2 size={20} className="text-[var(--color-primary)]" />
              ) : (
                <VolumeX size={20} className="text-[var(--color-text-secondary)]" />
              )}
              <h2 className="text-lg font-medium text-[var(--color-text)]">提醒声音</h2>
            </div>
            
            <button
              onClick={handleSoundToggle}
              className={`w-12 h-6 rounded-full transition-colors relative ${
                settings.soundEnabled ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
              }`}
            >
              <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                settings.soundEnabled ? 'translate-x-7' : 'translate-x-1'
              }`} />
            </button>
          </div>
          
          {settings.soundEnabled && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--color-text-secondary)]">音量</span>
                <span className="text-[var(--color-text)]">{Math.round(settings.soundVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={settings.soundVolume}
                onChange={e => handleVolumeChange(parseFloat(e.target.value))}
                className="w-full"
              />
            </div>
          )}
        </div>
        
        {/* 版本信息 */}
        <div className="text-center text-sm text-[var(--color-text-secondary)] py-4">
          Pulse v1.0.0
        </div>
      </div>
    </div>
  )
}
