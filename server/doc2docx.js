// .doc（Word 97-2003）→ .docx 转换：使用 LibreOffice headless，结果缓存，供高保真预览使用
import { execFile } from 'child_process'
import path from 'path'
import fs from 'fs'
import os from 'os'

// 按优先级探测 soffice：项目内置 → 用户目录 → 系统目录 → Linux PATH
const CANDIDATES = [
  path.join(path.dirname(path.dirname(new URL(import.meta.url).pathname)), 'tools/LibreOffice.app/Contents/MacOS/soffice'),
  path.join(os.homedir(), 'Applications/LibreOffice.app/Contents/MacOS/soffice'),
  '/Applications/LibreOffice.app/Contents/MacOS/soffice',
  '/usr/bin/soffice',
  '/usr/local/bin/soffice',
  '/opt/libreoffice/program/soffice',
]
const SOFFICE = CANDIDATES.find(p => { try { return fs.existsSync(p) } catch { return false } })
export const hasLibreOffice = () => Boolean(SOFFICE)

export function docToDocx(docPath) {
  const cached = docPath + '.conv.docx'
  if (fs.existsSync(cached)) return Promise.resolve(cached)
  const outDir = path.dirname(docPath)
  return new Promise((resolve, reject) => {
    execFile(SOFFICE, [
      '--headless', '--norestore', '--nolockcheck',
      '-env:UserInstallation=file:///tmp/lo_profile_xzlib',
      '--convert-to', 'docx', '--outdir', outDir, docPath,
    ], { timeout: 120000 }, (err, stdout) => {
      if (err) return reject(err)
      const produced = path.join(outDir, path.basename(docPath).replace(/\.[^.]+$/, '') + '.docx')
      if (!fs.existsSync(produced)) return reject(new Error('LibreOffice 转换失败: ' + (stdout || '').slice(0, 200)))
      try { fs.renameSync(produced, cached) } catch { /* 并发竞争时另一个请求已改名 */ }
      resolve(cached)
    })
  })
}
