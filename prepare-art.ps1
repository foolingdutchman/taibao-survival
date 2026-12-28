# 从原始 PNG 生成游戏使用的轻量图片包。运行方式为 .\prepare-art.ps1
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference = 'Stop'
$drawingReferences = @((Get-ChildItem (Join-Path $PSHOME 'ref') -Filter *.dll | ForEach-Object FullName)) + @([System.Drawing.Bitmap].Assembly.Location)
$gdiReference = Join-Path (Split-Path ([System.Drawing.Bitmap].Assembly.Location)) 'System.Private.Windows.GdiPlus.dll'
if (Test-Path $gdiReference) {$drawingReferences += $gdiReference}
$coreReference = Join-Path (Split-Path ([System.Drawing.Bitmap].Assembly.Location)) 'System.Private.Windows.Core.dll'
if (Test-Path $coreReference) {$drawingReferences += $coreReference}
Add-Type -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class ArtBounds {
 public static Rectangle Find(Bitmap source) {
  using (var b = new Bitmap(source.Width, source.Height, PixelFormat.Format32bppArgb)) {
   using (var g = Graphics.FromImage(b)) g.DrawImageUnscaled(source, 0, 0);
   var data = b.LockBits(new Rectangle(0,0,b.Width,b.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
   try {
    int stride = Math.Abs(data.Stride);
    byte[] bytes = new byte[stride*b.Height];
    Marshal.Copy(data.Scan0,bytes,0,bytes.Length);
    int l=b.Width,t=b.Height,r=-1,bot=-1;
    for(int y=0;y<b.Height;y++) for(int x=0;x<b.Width;x++) {
     if(bytes[y*stride+x*4+3]<20) continue;
     l=Math.Min(l,x);r=Math.Max(r,x);t=Math.Min(t,y);bot=Math.Max(bot,y);
    }
    return r<0 ? new Rectangle(0,0,b.Width,b.Height) : Rectangle.FromLTRB(l,t,r+1,bot+1);
   } finally {b.UnlockBits(data);}
  }
 }
}
'@ -ReferencedAssemblies $drawingReferences
$root = $PSScriptRoot
$out = Join-Path $root 'assets/processed'
New-Item -ItemType Directory -Force -Path $out | Out-Null
$manifest = [ordered]@{}
function Export-Art($key, $relative, $height, $opaque=$false, $shared=$null) {
 $source = [System.Drawing.Bitmap]::FromFile((Join-Path $root $relative))
 try {
  $bounds = if ($null -ne $shared) {$shared} elseif ($opaque) {New-Object System.Drawing.Rectangle 0,0,$source.Width,$source.Height} else {[ArtBounds]::Find($source)}
  if (!$opaque -and $null -eq $shared) {
   $bounds.Inflate(2,2)
   $bounds = [System.Drawing.Rectangle]::Intersect($bounds,(New-Object System.Drawing.Rectangle 0,0,$source.Width,$source.Height))
  }
  $width = [Math]::Max(1,[int][Math]::Round($bounds.Width * $height / $bounds.Height))
  $target = New-Object System.Drawing.Bitmap $width,$height,([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($target)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($source,(New-Object System.Drawing.Rectangle 0,0,$width,$height),$bounds,[System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $ext = if ($opaque) {'jpg'} else {'png'}
  $filename = "$key.$ext"
  $path = Join-Path $out $filename
  if ($opaque) {
   $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object {$_.MimeType -eq 'image/jpeg'}
   $parameters = New-Object System.Drawing.Imaging.EncoderParameters 1
   $parameters.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality),([long]84)
   $target.Save($path,$codec,$parameters)
   $parameters.Dispose()
  } else {$target.Save($path,[System.Drawing.Imaging.ImageFormat]::Png)}
  $target.Dispose()
  $mime = if ($opaque) {'image/jpeg'} else {'image/png'}
  $manifest[$key] = 'data:'+$mime+';base64,'+[Convert]::ToBase64String([IO.File]::ReadAllBytes($path))
 } finally {$source.Dispose()}
}
function Shared-Bounds($paths) {
 $union = [System.Drawing.Rectangle]::Empty
 foreach ($p in $paths) {
  $im = [System.Drawing.Bitmap]::FromFile((Join-Path $root $p))
  try {$b=[ArtBounds]::Find($im);$union=[System.Drawing.Rectangle]::Union($union,$b)} finally {$im.Dispose()}
 }
 $union.Inflate(3,3)
 return $union
}
$walk = @(1..8 | ForEach-Object {'assets/characters/move/role_walk_{0:D2}.png' -f $_})
$walkBounds = Shared-Bounds $walk
for ($i=0;$i -lt $walk.Count;$i++) {Export-Art "walk_$($i+1)" $walk[$i] 152 $false $walkBounds}
$emptyWalk = @(1..8 | ForEach-Object {'assets/characters/move/role_emptybully_walk_{0:D2}.png' -f $_})
$emptyBounds = Shared-Bounds $emptyWalk
for ($i=0;$i -lt $emptyWalk.Count;$i++) {Export-Art "walk_empty_$($i+1)" $emptyWalk[$i] 152 $false $emptyBounds}
foreach ($body in @('fullbully','emptybully')) {
 foreach ($expression in @('disappointed','fear','happy','hungrey','injured','satisfied','sleepy','suprised','thirsty','wonder')) {
  Export-Art "avatar_${body}_$expression" "assets/characters/avatar/${body}_avatar/$expression.png" 192
 }
}
$pigs = @(1..4 | ForEach-Object {'assets/animals/wild-pig_{0:D2}.png' -f $_})
$pigBounds = Shared-Bounds $pigs
for ($i=0;$i -lt $pigs.Count;$i++) {Export-Art "pig_$($i+1)" $pigs[$i] 144 $false $pigBounds}
1..6 | ForEach-Object {Export-Art "tree_$_" ('assets/enviornment/tree_{0:D2}.png' -f $_) 380}
@('bush','fern','flower','grass','rocks_01','rocks_02','rocks_03') | ForEach-Object {Export-Art $_ "assets/enviornment/$_.png" 116}
@('fruit','grass_leaves','rock','water','wood') | ForEach-Object {Export-Art "item_$_" "assets/items/$_.png" 112}
@('shelter_simple','shelter_solid') | ForEach-Object {Export-Art $_ "assets/shelters/$_.png" 260}
@('bag','full','life','map','note','pen','power','shelter','thirsty') | ForEach-Object {Export-Art "ui_$_" "assets/ui/icon_$_.png" 52}
@('sky','mantains','trees') | ForEach-Object {Export-Art "bg_$_" "assets/backgrounds/$_.png" 380 $true}
@('grass_land_tile','ground_tile','river_bank_tile','road_tile') | ForEach-Object {Export-Art $_ "assets/terrain/$_.png" 220 $true}
$json = $manifest | ConvertTo-Json -Compress
[IO.File]::WriteAllText((Join-Path $root 'art-assets.js'),"window.GAME_ART = $json;",(New-Object System.Text.UTF8Encoding $false))
Write-Output "已生成 $($manifest.Count) 项素材。"
