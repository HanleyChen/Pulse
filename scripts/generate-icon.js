const fs = require('fs')
const path = require('path')

const pngPath = path.join(__dirname, '..', 'resources', 'icon.png')
const icoPath = path.join(__dirname, '..', 'resources', 'icon.ico')

async function main() {
  const pngToIco = (await import('png-to-ico')).default
  const buf = await pngToIco(pngPath)
  fs.writeFileSync(icoPath, buf)
  console.log('icon.ico 生成成功:', icoPath)
}

main().catch(err => {
  console.error('生成 ICO 失败:', err)
  process.exit(1)
})
