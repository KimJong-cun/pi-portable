$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (Test-Path "$HOME\.pi\agent") { throw 'Back up and move ~/.pi/agent first. Nothing changed.' }
function CheckExit { if ($LASTEXITCODE -ne 0) { throw "Command failed: $LASTEXITCODE" } }
function InstallMissing($command,$id) {
    if (!(Get-Command $command -ErrorAction SilentlyContinue)) {
        winget install --exact --id $id --source winget
        CheckExit
        $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:Path
    }
}
InstallMissing node.exe OpenJS.NodeJS.LTS
InstallMissing git.exe Git.Git
if ([int](node -p 'parseInt(process.versions.node)') -lt 24) { throw 'Upgrade Node.js to 24+ first.' }
$env:PI_CODEX_BASE_URL = Read-Host 'HTTPS API base URL (no key)'
if ($env:PI_CODEX_BASE_URL -notmatch '^https://[^@?#\s]+$') { throw 'Invalid HTTPS URL' }
if (!(Get-Command python.exe -ErrorAction SilentlyContinue) -or (Get-Command python.exe).Source -like '*\WindowsApps\python.exe') {
    winget install --exact --id Python.Python.3.13 --source winget
    CheckExit
    $env:Path = "$env:LOCALAPPDATA\Programs\Python\Python313;" + [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:Path
}
python.exe --version
CheckExit
npm.cmd install -g '@earendil-works/pi-coding-agent@1.10.0' '@officecli/officecli@1.0.165' 'memory-brain@0.1.0' 'pyright@1.1.414' 'typescript@6.0.3' 'typescript-language-server@6.1.0' 'bash-language-server@5.8.1' 'vscode-langservers-extracted@4.10.0'
CheckExit
$bin = npm.cmd prefix -g
CheckExit
$userPath = [Environment]::GetEnvironmentVariable('Path','User')
if (($userPath -split ';') -notcontains $bin -and ($env:Path -split ';') -notcontains $bin) {
    [Environment]::SetEnvironmentVariable('Path', "$bin;$userPath", 'User')
}
$env:Path = "$bin;$env:Path"
if (!(Get-Command rtk.exe -ErrorAction SilentlyContinue)) {
    $tmp = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString()))
    try {
        $zip = Join-Path $tmp.FullName 'rtk.zip'
        Invoke-WebRequest 'https://github.com/rtk-ai/rtk/releases/download/v1.4.0/rtk-x86_64-pc-windows-msvc.zip' -OutFile $zip -UseBasicParsing
        if ((Get-FileHash $zip).Hash -ne 'cf37502dbbc57591600469164729770d8669ce59beaa15862e6a92f4c3644ee4') { throw 'RTK checksum mismatch' }
        Expand-Archive $zip -DestinationPath $tmp.FullName
        Copy-Item (Get-ChildItem $tmp.FullName -Recurse -Filter rtk.exe | Select-Object -First 1).FullName $bin
    } finally { Remove-Item $tmp.FullName -Recurse -Force }
}
rtk.exe --version
CheckExit
officecli.cmd --version
CheckExit
Get-Command memory-brain.cmd,pi.cmd,ssh.exe | Select-Object Name
npm.cmd install -g --install-links --ignore-scripts --no-audit --no-fund .
CheckExit
node install.mjs
CheckExit
$env:PI_CODEX_API_KEY = [Net.NetworkCredential]::new('',(Read-Host 'API Key (session only)' -AsSecureString)).Password
pi.cmd
CheckExit
