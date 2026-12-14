param([switch]$Remove, [switch]$Check)
$ErrorActionPreference = 'Stop'
$root = Join-Path $env:LOCALAPPDATA 'TCGDiagnosticTabs'
$key = 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\local.tcgdiagnostics.tabcheck'
$manifest = Join-Path $root 'host.json'
$receipt = Join-Path $root 'installed.json'
$source = Join-Path $PSScriptRoot 'TabCheck.cs'
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Publish-TabJson($target, $data) {
    $tmp = $target + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
    try {
        [IO.File]::WriteAllText($tmp, ($data | ConvertTo-Json -Depth 4), $utf8)
        if ([IO.File]::Exists($target)) { [IO.File]::Replace($tmp,$target,($tmp + '.bak')); [IO.File]::Delete(($tmp + '.bak')) }
        else { [IO.File]::Move($tmp,$target) }
    } finally { if ([IO.File]::Exists($tmp)) { [IO.File]::Delete($tmp) } }
}
function Get-TabDigest($path) { return (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash }
if (Test-Path -LiteralPath $key) {
    if ((Get-Item -LiteralPath $key).GetValue('') -ne $manifest) { throw 'A different registration owns this name. No changes made.' }
}
if ($Check) {
    if (!(Test-Path -LiteralPath $key) -or ![IO.File]::Exists($manifest)) { throw 'Run Install-Tab-Check.cmd first.' }
    $config = [IO.File]::ReadAllText($manifest) | ConvertFrom-Json
    if (![IO.File]::Exists($config.path)) { throw 'Registered host missing. Run Install-Tab-Check.cmd.' }
    $queue = Join-Path $env:LOCALAPPDATA 'DiagnosticTabBridge\v2'
    [void][IO.Directory]::CreateDirectory($queue)
    $nonce = [guid]::NewGuid().ToString('N')
    $req = Join-Path $queue ($nonce + '.req')
    $reply = Join-Path $queue ($nonce + '.res')
    $temp = Join-Path $queue ($nonce + '.tmp')
    try {
        [IO.File]::WriteAllText($temp,($nonce + ':ping'),$utf8)
        [IO.File]::Move($temp,$req)
        for ($i=0; $i -lt 60; $i++) {
            Start-Sleep -Milliseconds 100
            if ([IO.File]::Exists($reply) -and [IO.File]::ReadAllText($reply) -ceq ($nonce + ':pong')) {
                Write-Host 'PASS - Chrome and Diagnostic Tab Bridge exchanged a reply.' -ForegroundColor Green
                return
            }
        }
        throw 'No reply. Open Chrome and click the Diagnostic Tab Bridge icon or reload the extension.'
    } finally {
        foreach ($file in @($temp,$req,$reply)) { if ([IO.File]::Exists($file)) { [IO.File]::Delete($file) } }
    }
}
function Clear-OldTabHosts([string]$keep) {
    if (![IO.Directory]::Exists($root)) { return }
    foreach ($f in (Get-ChildItem -LiteralPath $root -File -Filter 'TabCheck*.exe')) {
        if ($f.Name -notmatch '^TabCheck(?:-[0-9a-f]{32})?\.exe$' -or $f.FullName -eq $keep) { continue }
        try { [IO.File]::Delete($f.FullName) }
        catch { Write-Host "Previous helper still in use. Keeping $($f.Name) for later cleanup." -ForegroundColor Yellow }
    }
}
if ($Remove) {
    if (Test-Path -LiteralPath $key) { Remove-Item -LiteralPath $key }
    foreach ($p in @($manifest,$receipt)) { if ([IO.File]::Exists($p)) { [IO.File]::Delete($p) } }
    Clear-OldTabHosts ''
    Write-Host 'Registration removed. If a helper was busy, disable the extension and run removal again.'
    exit 0
}
[void][IO.Directory]::CreateDirectory($root)
$sourceHash = Get-TabDigest $source
$exe = $null
if ([IO.File]::Exists($receipt)) {
    try {
        $saved = [IO.File]::ReadAllText($receipt) | ConvertFrom-Json
        if ($saved.source -eq $sourceHash -and $saved.name -match '^TabCheck-[0-9a-f]{32}\.exe$') {
            $candidate = Join-Path $root $saved.name
            if ([IO.File]::Exists($candidate) -and (Get-TabDigest $candidate) -eq $saved.sha256) { $exe = $candidate }
        }
    } catch { Write-Host 'Rebuilding in a new file.' }
}
if ($exe) { Write-Host 'Identical helper already built. Reusing verified executable.' }
else {
    $compiler = Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (![IO.File]::Exists($compiler)) { $compiler = Join-Path $env:windir 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
    $exe = Join-Path $root ('TabCheck-' + [guid]::NewGuid().ToString('N') + '.exe')
    & $compiler /nologo /target:exe /langversion:5 "/out:$exe" $source
    if ($LASTEXITCODE -ne 0 -or ![IO.File]::Exists($exe)) { throw 'Compilation failed. The previous registration is unchanged.' }
    if ((Get-TabDigest $source) -ne $sourceHash) { throw 'Source changed during installation. Please retry.' }
}
$settings = [ordered]@{ name='local.tcgdiagnostics.tabcheck'; description='Diagnostic Tab Bridge'; path=$exe; type='stdio'; allowed_origins=@('chrome-extension://nojmebggbggbdijejcgjmjfihaojmkli/') }
$record = [ordered]@{ source=$sourceHash; name=[IO.Path]::GetFileName($exe); sha256=(Get-TabDigest $exe) }
Publish-TabJson $manifest $settings
if (!(Test-Path -LiteralPath $key)) { New-Item -Path $key -Force | Out-Null }
Set-Item -LiteralPath $key -Value $manifest
Publish-TabJson $receipt $record
Clear-OldTabHosts $exe
Write-Host 'Installed. Reload the existing extension or load Extension once. Then run Check-Tab-Connection.cmd.' -ForegroundColor Green
