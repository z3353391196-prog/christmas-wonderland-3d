import os
import zipfile

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST_DIR = os.path.join(BASE_DIR, 'dist')
OUT_ROOT = os.path.join(BASE_DIR, 'release')

SERVER_PS1 = r"""$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
try { $Host.UI.RawUI.WindowTitle = '冬日圣诞奇境 - 离线服务运行中（浏览期间请勿关闭）' } catch {}

$rootDir = Join-Path $PSScriptRoot 'app'
if (-not (Test-Path $rootDir)) {
    Write-Host ''
    Write-Host '【提示】找不到 app 文件夹！' -ForegroundColor Red
    Write-Host '请先右键压缩包 -> 选择「全部解压缩」解压到桌面文件夹，再双击运行！' -ForegroundColor Yellow
    Write-Host ''
    Read-Host '按回车键退出'
    exit 1
}

$fullRoot = [System.IO.Path]::GetFullPath($rootDir)

# 内置轻量多线程 C# 静态文件服务器（零外部依赖，支持浏览器 60+ 并发 GLB/WebP/WASM 秒开，绝不卡死）
$csCode = @'
using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;

public class OfflineStaticServer {
    private static readonly Dictionary<string, string> Mime = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase) {
        {".html", "text/html; charset=utf-8"},
        {".htm",  "text/html; charset=utf-8"},
        {".js",   "application/javascript; charset=utf-8"},
        {".mjs",  "application/javascript; charset=utf-8"},
        {".css",  "text/css; charset=utf-8"},
        {".json", "application/json; charset=utf-8"},
        {".svg",  "image/svg+xml"},
        {".png",  "image/png"},
        {".jpg",  "image/jpeg"},
        {".jpeg", "image/jpeg"},
        {".webp", "image/webp"},
        {".gif",  "image/gif"},
        {".ico",  "image/x-icon"},
        {".wasm", "application/wasm"},
        {".glb",  "model/gltf-binary"},
        {".gltf", "model/gltf+json"},
        {".mp3",  "audio/mpeg"},
        {".wav",  "audio/wav"},
        {".woff", "font/woff"},
        {".woff2","font/woff2"}
    };

    private HttpListener _listener;
    private string _root;
    public int Port { get; private set; }

    public bool Start(string rootDir, int startPort, int endPort) {
        _root = Path.GetFullPath(rootDir);
        if (!_root.EndsWith(Path.DirectorySeparatorChar.ToString())) {
            _root += Path.DirectorySeparatorChar;
        }
        for (int p = startPort; p <= endPort; p++) {
            var l = new HttpListener();
            l.Prefixes.Add("http://127.0.0.1:" + p + "/");
            try {
                l.Start();
                _listener = l;
                Port = p;
                ThreadPool.QueueUserWorkItem(_ => AcceptLoop());
                return true;
            } catch {
                try { l.Close(); } catch {}
            }
        }
        return false;
    }

    private void AcceptLoop() {
        while (_listener != null && _listener.IsListening) {
            try {
                var ctx = _listener.GetContext();
                ThreadPool.QueueUserWorkItem(_ => Handle(ctx));
            } catch {
                break;
            }
        }
    }

    private void Handle(HttpListenerContext ctx) {
        var req = ctx.Request;
        var res = ctx.Response;
        try {
            res.KeepAlive = false;
            string rel = Uri.UnescapeDataString(req.Url.AbsolutePath.TrimStart('/'));
            if (string.IsNullOrWhiteSpace(rel)) rel = "index.html";
            rel = rel.Replace('/', Path.DirectorySeparatorChar);
            string full = Path.GetFullPath(Path.Combine(_root, rel));
            if (!full.StartsWith(_root, StringComparison.OrdinalIgnoreCase)) {
                res.StatusCode = 403;
                res.Close();
                return;
            }
            if (Directory.Exists(full)) full = Path.Combine(full, "index.html");
            if (!File.Exists(full)) {
                byte[] msg = Encoding.UTF8.GetBytes("404 Not Found");
                res.StatusCode = 404;
                res.ContentLength64 = msg.Length;
                res.OutputStream.Write(msg, 0, msg.Length);
                res.Close();
                return;
            }
            string ext = Path.GetExtension(full);
            string ct;
            if (!Mime.TryGetValue(ext, out ct)) ct = "application/octet-stream";
            byte[] data = File.ReadAllBytes(full);
            res.StatusCode = 200;
            res.ContentType = ct;
            res.Headers["Cache-Control"] = "no-cache";
            res.ContentLength64 = data.Length;
            res.OutputStream.Write(data, 0, data.Length);
            res.Close();
        } catch {
            try { res.Abort(); } catch {}
        }
    }

    public void Stop() {
        try { if (_listener != null) { _listener.Stop(); _listener.Close(); } } catch {}
    }
}
'@

Add-Type -TypeDefinition $csCode -Language CSharp

$server = New-Object OfflineStaticServer
if (-not $server.Start($fullRoot, 5173, 5210)) {
    Write-Host '错误：无法在本地启动服务（端口 5173-5210 均被占用）。' -ForegroundColor Red
    Read-Host '按回车键退出'
    exit 1
}

$url = "http://127.0.0.1:$($server.Port)/"

# 自动把网址复制到剪贴板，万一系统拦截弹窗直接 Ctrl+V 即可打开
try { Set-Clipboard -Value $url } catch {}

Write-Host ''
Write-Host '============================================================' -ForegroundColor Yellow
Write-Host '  冬日圣诞奇境已就绪！正在为你打开浏览器...' -ForegroundColor Green
Write-Host "  访问地址（已自动复制）：$url" -ForegroundColor Cyan
Write-Host ''
Write-Host '  【游玩小贴士】' -ForegroundColor Yellow
Write-Host '  1. 推荐打开电脑声音 + 浏览器按 F11 全屏体验最佳！'
Write-Host '  2. 游玩期间请保留本黑色窗口（可最小化），看完直接关掉即可。'
Write-Host '  3. 如果浏览器未自动弹出，打开 Edge / Chrome 直接粘贴地址回车！'
Write-Host '============================================================' -ForegroundColor Yellow
Write-Host ''

# 多重兜底强制拉起浏览器（优先 Edge / Chrome，其次系统默认协议，彻底杜绝双击无反应）
$opened = $false
$browserCandidates = @(
    "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles (x86)\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)

foreach ($exe in $browserCandidates) {
    if (Test-Path $exe) {
        try {
            Start-Process -FilePath $exe -ArgumentList $url
            $opened = $true
            break
        } catch {}
    }
}

if (-not $opened) {
    try {
        Start-Process $url
        $opened = $true
    } catch {}
}

if (-not $opened) {
    try {
        Start-Process 'explorer.exe' -ArgumentList $url
    } catch {}
}

try {
    while ($true) {
        Start-Sleep -Seconds 1
    }
} finally {
    $server.Stop()
}
"""

README_TXT = """【冬日圣诞奇境 - Windows 离线打开说明】

1. 请先右键压缩包 -> 选择「全部解压缩」解压到电脑桌面或任意文件夹（不要在压缩包预览窗口里直接双击！）。
2. 解压后，双击运行里面的：点我打开圣诞树.bat
   （注意：不要直接双击 app 文件夹里的 index.html，浏览器安全策略会拦截本地 3D 模型！）
3. 如弹出 Windows 安全提醒，点击「更多信息」->「仍要运行」即可（纯本地静态网页，不联网、不上传任何数据）。
4. Edge / Chrome 浏览器会自动弹出并进入圣诞奇境；网址也会自动复制到剪贴板，若未弹出只需在浏览器地址栏按 Ctrl+V 回车即可！
5. 游玩期间请不要关闭弹出的黑色小窗口（可最小化），看完直接关闭黑框即可。

【游玩亮点速览】
- 记得打开电脑声音（含雪地/石板脚步声、教堂回音铜钟、门铃、八音盒音乐与烟花声效）+ 按 F11 全屏！
- 🎁 盲盒店 / 👗 服装屋：走近推门或点底栏直达 360° 精装 3D 室内，拆 3D 角色盲盒、扭发光扭蛋机、解锁 9 张奇境主题漫画卡！
- 🚡 缆车上城堡 / 🏰 城堡大厅：真实坐进透明缆车飞越冰湖攀向童话城堡，步入 48 支漂浮蜡烛大礼堂！
- 🎡 坐摩天轮 / 💎 水晶宫内：和小伙伴真实坐在透明玻璃吊舱升至 44m 看丝绸烟花，或步入 360° 雕刻冰晶舞厅！
- 🍠 烤薯/集市 & 💬 角色互动：买吃热烤红薯、烤肠、黄油啤酒、烟花、平安果，找噜噜（「他噜噜的！」）等 12 位小伙伴聊天送礼！
"""

# 关键修复：先 pushd "%~dp0" 切换到脚本所在目录，再用纯 ASCII 相对路径 ".\server.ps1" 启动，
# 彻底避免 Windows GBK/UTF-8 编码切换导致中文文件夹路径找不到 server.ps1 的问题！
BAT_TXT = (
    "@echo off\r\n"
    "pushd \"%~dp0\"\r\n"
    "chcp 65001 >nul\r\n"
    "title Christmas Wonderland\r\n"
    "powershell -NoProfile -ExecutionPolicy Bypass -File \".\\server.ps1\"\r\n"
    "if errorlevel 1 pause\r\n"
)


def main():
    # 1. Online static deploy ZIPs (pure POSIX / paths, zero backslashes)
    for name in ['christmastree.zip', 'christmas-tree-deploy.zip']:
        zp = os.path.join(OUT_ROOT, name)
        with zipfile.ZipFile(zp, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
            for root, _, files in os.walk(DIST_DIR):
                for fn in sorted(files):
                    abs_p = os.path.join(root, fn)
                    rel_p = os.path.relpath(abs_p, DIST_DIR).replace('\\', '/')
                    zf.write(abs_p, arcname=rel_p)

    # 2. Windows 1-click offline package
    offline_zip = os.path.join(OUT_ROOT, '冬日圣诞奇境-Windows双击即开.zip')
    prefix = '冬日圣诞奇境-Windows离线版'
    with zipfile.ZipFile(offline_zip, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        zf.writestr(f'{prefix}/server.ps1', ('\ufeff' + SERVER_PS1).encode('utf-8'))
        zf.writestr(f'{prefix}/使用说明.txt', ('\ufeff' + README_TXT).encode('utf-8'))
        zf.writestr(f'{prefix}/点我打开圣诞树.bat', BAT_TXT.encode('ascii'))
        for root, _, files in os.walk(DIST_DIR):
            for fn in sorted(files):
                abs_p = os.path.join(root, fn)
                rel_p = os.path.relpath(abs_p, DIST_DIR).replace('\\', '/')
                zf.write(abs_p, arcname=f'{prefix}/app/{rel_p}')

    for fn in ['christmastree.zip', 'christmas-tree-deploy.zip', '冬日圣诞奇境-Windows双击即开.zip']:
        zp = os.path.join(OUT_ROOT, fn)
        with zipfile.ZipFile(zp, 'r') as zf:
            names = zf.namelist()
            glbs = [n for n in names if n.endswith('.glb')]
            bad = [n for n in names if '\\' in n]
            non_ascii = [n for n in names if not n.isascii()]
            print(
                f'{fn}: {os.path.getsize(zp)/1048576:.2f} MB | files={len(names)} | '
                f'glbs={len(glbs)} | backslashes={len(bad)} | non_ascii={len(non_ascii)}'
            )


if __name__ == '__main__':
    main()
