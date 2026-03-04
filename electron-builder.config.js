/**
 * @type {import('electron-builder').Configuration}
 */
const config = {
  appId: 'com.pulse.app',
  productName: 'Pulse',
  directories: {
    buildResources: 'resources',
    output: 'dist'
  },
  files: [
    'out/**/*'
  ],
  extraResources: [
    {
      from: 'resources/',
      to: '.',
      filter: ['**/*']
    }
  ],
  win: {
    target: ['nsis'],
    icon: 'resources/icon.ico'
  },
  nsis: {
    oneClick: false,
    perMachine: false,
    allowToChangeInstallationDirectory: true,
    allowElevation: true,
    installerIcon: 'resources/icon.ico',
    uninstallerIcon: 'resources/icon.ico',
    installerHeaderIcon: 'resources/icon.ico',
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'Pulse',
    artifactName: '${productName}-Setup-${version}.${ext}'
  },
  mac: {
    target: ['dmg'],
    icon: 'resources/icon.png',
    category: 'public.app-category.productivity'
  },
  linux: {
    target: ['AppImage'],
    icon: 'resources/icon.png',
    category: 'Office'
  }
}

module.exports = config
