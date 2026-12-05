# Builds ../leswa-ivr-share.zip with the source and audio, leaving out the
# folders that must not ship: node_modules, dist, .audio-original and .env.
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$project = Split-Path -Parent $root
$zip = Join-Path $project 'leswa-ivr-share.zip'
$stage = Join-Path $env:TEMP 'leswa-ivr-pack'
$dest = Join-Path $stage 'leswa-ivr'

if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Path $dest -Force | Out-Null

$skip = @('node_modules', 'dist', '.audio-original', '.env')
Get-ChildItem $root -Force | Where-Object { $skip -notcontains $_.Name } | ForEach-Object {
  Copy-Item $_.FullName -Destination $dest -Recurse -Force
}

if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path $dest -DestinationPath $zip -CompressionLevel Optimal
Write-Output ("{0} ({1:N1} MB)" -f $zip, ((Get-Item $zip).Length / 1MB))
