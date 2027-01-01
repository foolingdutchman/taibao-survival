[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$target = Join-Path $root 'dist-toy'

if (Test-Path $target) {
  Remove-Item -LiteralPath $target -Recurse -Force
}
New-Item -ItemType Directory -Path $target | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'bilibili-cover.png') -Destination (Join-Path $target 'cover.png')

$runtimeFiles = @(
  'index.html',
  'toy-platform.js',
  'localization.js',
  'game-audio.js',
  'game-text.json',
  'game-text-data.js',
  'art-assets.js',
  'animals-art.js',
  'shelter-art.js',
  'environment-art.js',
  'mountains-art.js',
  'biome-art.js',
  'update-art.js',
  'update-art-1.js',
  'update-art-2.js',
  'update-art-3.js',
  'audio-pack-0.js',
  'audio-pack-1.js',
  'audio-pack-2.js',
  'audio-pack-3.js',
  'audio-pack-4.js',
  'audio-pack-5.js',
  'audio-pack-6.js',
  'audio-pack-7.js',
  'animals.js',
  'resources.js',
  'survival.js',
  'actions.js',
  'camp-flow.js',
  'map.js',
  'map-art.js',
  'biomes.js',
  'animals.css',
  'map-art.css'
)

foreach ($file in $runtimeFiles) {
  Copy-Item -LiteralPath (Join-Path $root $file) -Destination $target
}

$targetAssets = Join-Path $target 'assets'
New-Item -ItemType Directory -Force -Path $targetAssets | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'assets\processed') -Destination (Join-Path $targetAssets 'processed') -Recurse
Write-Host "Prepared Bilibili Toy runtime at $target"
