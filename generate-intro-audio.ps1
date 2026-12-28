[CmdletBinding()]
param(
  [string]$VoiceName = 'Microsoft Huihui Desktop'
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$text = [System.IO.File]::ReadAllText(
  (Join-Path $root 'game-text.json'),
  [System.Text.UTF8Encoding]::new($false)
) | ConvertFrom-Json
$outputDir = Join-Path $root 'assets\processed'
$ffmpeg = Get-Command ffmpeg -ErrorAction Stop

Add-Type -AssemblyName System.Speech
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voiceNames = $voice.GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name }
if ($voiceNames -notcontains $VoiceName) {
  throw "Voice '$VoiceName' is not installed. Available voices: $($voiceNames -join ', ')"
}
$voice.SelectVoice($VoiceName)
$voice.Rate = -1
$voice.Volume = 100

$lines = @($text.meta.introLine1, $text.meta.introLine2)
for ($index = 0; $index -lt $lines.Count; $index++) {
  $wav = Join-Path ([System.IO.Path]::GetTempPath()) ("taibao-intro-$index.wav")
  $mp3 = Join-Path $outputDir "intro-line-$($index + 1).mp3"
  try {
    $voice.SetOutputToWaveFile($wav)
    $voice.Speak($lines[$index])
    $voice.SetOutputToNull()
    & $ffmpeg.Source -y -loglevel error -i $wav -codec:a libmp3lame -q:a 4 $mp3
    if ($LASTEXITCODE -ne 0) {
      throw "ffmpeg failed while generating $mp3"
    }
    Write-Host "Generated $(Split-Path -Leaf $mp3)"
  }
  finally {
    Remove-Item -LiteralPath $wav -Force -ErrorAction SilentlyContinue
  }
}
$voice.Dispose()
