# 将环境原图缩小并嵌入游戏资源包。运行 .\prepare-environment.ps1 更新资源。
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$entries = [ordered]@{
 env_grass = @('assets/enviornment/overview_grassland.png',768,$false)
 env_forest = @('assets/enviornment/overview_forest.png',768,$false)
 env_river = @('assets/enviornment/overview_river_bank.png',768,$false)
 env_mountain = @('assets/enviornment/overview_mantain.png',768,$false)
 env_bushes = @('assets/enviornment/midview_bushes.png',384,$false)
 env_grass_tile = @('assets/terrain/seamless_grassland_tile.png',512,$true)
 env_ground_tile = @('assets/terrain/seamless_ground_tile.png',512,$true)
 env_stone_tile = @('assets/terrain/seamless_brickstone_tile (1).png',512,$true)
 env_bg_mountain = @('assets/backgrounds/mantains.png',1024,$false)
}
$manifest = [ordered]@{}
foreach ($key in $entries.Keys) {
 $entry=$entries[$key]
 $source=[System.Drawing.Image]::FromFile((Join-Path $PSScriptRoot $entry[0]))
 try {
  $width=[int]$entry[1];$height=[int][Math]::Round($source.Height*$width/$source.Width)
  $target=New-Object System.Drawing.Bitmap $width,$height,([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g=[System.Drawing.Graphics]::FromImage($target)
  $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($source,0,0,$width,$height);$g.Dispose()
  $stream=New-Object System.IO.MemoryStream
  if ($entry[2]) {
   $codec=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
   $options=New-Object System.Drawing.Imaging.EncoderParameters 1
   $options.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality),([long]87)
   $target.Save($stream,$codec,$options);$options.Dispose();$mime='image/jpeg'
  } else {
   $target.Save($stream,[System.Drawing.Imaging.ImageFormat]::Png);$mime='image/png'
  }
  $manifest[$key]='data:'+$mime+';base64,'+[Convert]::ToBase64String($stream.ToArray())
  $stream.Dispose();$target.Dispose()
 } finally {$source.Dispose()}
}
$mountain = @{env_bg_mountain=$manifest['env_bg_mountain']}
$manifest.Remove('env_bg_mountain')
$encoding=New-Object System.Text.UTF8Encoding $false
$json=$manifest | ConvertTo-Json -Compress
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'environment-art.js'),'Object.assign(window.GAME_ART,'+$json+');',$encoding)
$mountainJson=$mountain | ConvertTo-Json -Compress
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'mountains-art.js'),'Object.assign(window.GAME_ART,'+$mountainJson+');',$encoding)
