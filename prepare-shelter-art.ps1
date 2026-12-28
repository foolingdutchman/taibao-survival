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

# 庇护所搭建帧、坐姿帧和锤子使用同一打包方式。
$root = $PSScriptRoot
$manifest = [ordered]@{}
function Export-CampArt($key, $relative, $height, $shared = $null) {
 $source = [System.Drawing.Bitmap]::FromFile((Join-Path $root $relative))
 try {
  $bounds = if ($null -ne $shared) {$shared} else {[ArtBounds]::Find($source)}
  $width = [Math]::Max(1,[int][Math]::Round($bounds.Width * $height / $bounds.Height))
  $target = New-Object System.Drawing.Bitmap $width,$height,([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($target)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($source,(New-Object System.Drawing.Rectangle 0,0,$width,$height),$bounds,[System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $stream = New-Object System.IO.MemoryStream
  $target.Save($stream,[System.Drawing.Imaging.ImageFormat]::Png)
  $manifest[$key] = 'data:image/png;base64,' + [Convert]::ToBase64String($stream.ToArray())
  $stream.Dispose(); $target.Dispose()
 } finally {$source.Dispose()}
}
function Get-CampBounds($paths) {
 $union = [System.Drawing.Rectangle]::Empty
 foreach ($path in $paths) {
  $source = [System.Drawing.Bitmap]::FromFile((Join-Path $root $path))
  try {
   $bounds = [ArtBounds]::Find($source)
   $union = [System.Drawing.Rectangle]::Union($union,$bounds)
  } finally {$source.Dispose()}
 }
 return $union
}
foreach ($type in @('simple','solid')) {
 $paths = @(1..4 | ForEach-Object {'assets/shelters/shelter_' + $type + '_building/building_{0:D2}.png' -f $_})
 $bounds = Get-CampBounds $paths
 for ($i=0;$i -lt $paths.Count;$i++) {Export-CampArt "build_${type}_$($i+1)" $paths[$i] 260 $bounds}
 Export-CampArt "camp_$type" "assets/shelters/shelter_$type.png" 280
}
foreach ($body in @('full_bully','empty_bully')) {
 $paths = @(1..4 | ForEach-Object {"assets/characters/seat/$body/${body}_{0:D2}.png" -f $_})
 $bounds = Get-CampBounds $paths
 for ($i=0;$i -lt $paths.Count;$i++) {Export-CampArt "seat_${body}_$($i+1)" $paths[$i] 160 $bounds}
}
Export-CampArt 'camp_hamer' 'assets/items/hamer.png' 80
$json = $manifest | ConvertTo-Json -Compress
[IO.File]::WriteAllText((Join-Path $root 'shelter-art.js'),"window.GAME_SHELTER_ART = $json;",(New-Object Text.UTF8Encoding $false))
Write-Output "已生成 $($manifest.Count) 项庇护所素材。"

