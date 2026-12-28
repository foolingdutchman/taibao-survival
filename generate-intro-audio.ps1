[CmdletBinding()]
param(
  [string]$Voice = 'zh-CN-YunxiNeural',
  [string]$Rate = '-4%',
  [string]$Pitch = '-10Hz'
)

$python = Get-Command python -ErrorAction Stop
& $python.Source (Join-Path $PSScriptRoot 'generate-intro-audio.py') "--voice=$Voice" "--rate=$Rate" "--pitch=$Pitch"
if ($LASTEXITCODE -ne 0) {
  throw "Male narration generation failed."
}
