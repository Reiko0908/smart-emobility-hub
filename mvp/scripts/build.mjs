// gom các module trong src/ thành dist/app.bundle.js và đồng bộ styles.css

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const SOURCE_FILES = [
  'src/domain/enums.js',
  'src/domain/entities.js',
  'src/repositories/InMemoryRepository.js',
  'src/services/HubServices.js',
  'src/controllers/AppController.js',
  'src/ui/AppView.js'
];

function stripEsModuleSyntax(source) {
  return source
    // chuẩn hóa xuống dòng lf tránh lỗi regex trên windows crlf
    .replace(/\r\n/g, '\n')
    // bỏ dòng import ... from '...'
    .replace(/^\s*import\s+[\s\S]*?\s+from\s+['"][^'"]+['"]\s*;?\s*$/gm, '')
    // bỏ import không có from
    .replace(/^\s*import\s+['"][^'"]+['"]\s*;?\s*$/gm, '')
    // bỏ từ khóa export trước khai báo
    .replace(/^\s*export\s+(?=(?:const|let|var|class|function|async)\b)/gm, '');
}

const chunks = [
  '/* file bundle tạo từ src/, chạy npm run build để cập nhật */',
  '(function () {',
  "'use strict';"
];

for (const relPath of SOURCE_FILES) {
  const absPath = path.join(rootDir, relPath);
  const raw = fs.readFileSync(absPath, 'utf8');
  const transformed = stripEsModuleSyntax(raw);
  chunks.push(`\n// ${relPath.toLowerCase()}\n${transformed}`);
}

chunks.push('\n})();\n');

const bundleContent = chunks.join('\n');

// kiểm tra cú pháp trước khi ghi file
new vm.Script(bundleContent, { filename: 'dist/app.bundle.js' });

const distDir = path.join(rootDir, 'dist');
fs.mkdirSync(distDir, { recursive: true });

const bundlePath = path.join(distDir, 'app.bundle.js');
fs.writeFileSync(bundlePath, bundleContent, 'utf8');

const cssSrcPath = path.join(rootDir, 'src/ui/styles.css');
const cssDistPath = path.join(distDir, 'styles.css');
const cssContent = fs.readFileSync(cssSrcPath, 'utf8').replace(/\r\n/g, '\n');
fs.writeFileSync(cssDistPath, cssContent, 'utf8');

const indexDistPath = path.join(distDir, 'index.html');
if (fs.existsSync(indexDistPath)) {
  const assetHash = crypto
    .createHash('sha1')
    .update(bundleContent)
    .update(cssContent)
    .digest('hex')
    .slice(0, 8);
  const indexHtml = fs.readFileSync(indexDistPath, 'utf8')
    .replace(/styles\.css(?:\?v=[a-f0-9]+)?/g, `styles.css?v=${assetHash}`)
    .replace(/app\.bundle\.js(?:\?v=[a-f0-9]+)?/g, `app.bundle.js?v=${assetHash}`);
  fs.writeFileSync(indexDistPath, indexHtml, 'utf8');
}

console.log(`[BUILD] Successfully bundled ${SOURCE_FILES.length} modules -> dist/app.bundle.js (${bundleContent.length} bytes)`);
console.log('[BUILD] Synchronized src/ui/styles.css -> dist/styles.css');
console.log('[BUILD] Syntax validation (vm.Script): PASS');
