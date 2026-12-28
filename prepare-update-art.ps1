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

$root=$PSScriptRoot
$manifest=[ordered]@{}
function Pack-Image($key,$path,$height,$bounds=$null,$whiteKey=$false,$jpeg=$false) {
 $source=[System.Drawing.Bitmap]::FromFile((Join-Path $root $path))
 try {
  if($whiteKey) {
   $clean=New-Object System.Drawing.Bitmap $source.Width,$source.Height,([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
   $g=[System.Drawing.Graphics]::FromImage($clean)
   $attr=New-Object System.Drawing.Imaging.ImageAttributes
   $attr.SetColorKey([System.Drawing.Color]::FromArgb(245,245,245),[System.Drawing.Color]::White)
   $g.DrawImage($source,(New-Object System.Drawing.Rectangle 0,0,$source.Width,$source.Height),0,0,$source.Width,$source.Height,[System.Drawing.GraphicsUnit]::Pixel,$attr)
   $attr.Dispose();$g.Dispose();$source.Dispose();$source=$clean
  }
  if($null -eq $bounds){$bounds=[ArtBounds]::Find($source)}
  $width=[Math]::Max(1,[int][Math]::Round($bounds.Width*$height/$bounds.Height))
  $target=New-Object System.Drawing.Bitmap $width,$height,([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g=[System.Drawing.Graphics]::FromImage($target)
  $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.DrawImage($source,(New-Object System.Drawing.Rectangle 0,0,$width,$height),$bounds,[System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $stream=New-Object System.IO.MemoryStream
  if($jpeg){
   $codec=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders()|Where-Object {$_.MimeType -eq 'image/jpeg'}
   $ep=New-Object System.Drawing.Imaging.EncoderParameters 1
   $ep.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality),([long]85)
   $target.Save($stream,$codec,$ep);$ep.Dispose();$mime='jpeg'
  } else {$target.Save($stream,[System.Drawing.Imaging.ImageFormat]::Png);$mime='png'}
  $manifest[$key]="data:image/$mime;base64,"+[Convert]::ToBase64String($stream.ToArray())
  $stream.Dispose();$target.Dispose()
 } finally {$source.Dispose()}
}
function Pack-Frames($prefix,$paths,$height) {
 $union=[System.Drawing.Rectangle]::Empty
 foreach($p in $paths){
  $im=[System.Drawing.Bitmap]::FromFile((Join-Path $root $p))
  try {$union=[System.Drawing.Rectangle]::Union($union,[ArtBounds]::Find($im))} finally {$im.Dispose()}
 }
 for($i=0;$i -lt $paths.Count;$i++){Pack-Image "${prefix}_$($i+1)" $paths[$i] $height $union}
}
foreach($body in @('full_bully','empty_bully')){
 $paths=@(1..4|ForEach-Object {"assets/characters/sleep/$body/${body}_{0:D2}.png" -f $_})
 Pack-Frames "sleep_$body" $paths 160
}
foreach($name in @('dust','glowworm','grass_shake')){
 $paths=@(1..4|ForEach-Object {"assets/effects/$name/${name}_{0:D2}.png" -f $_})
 Pack-Frames "fx_$name" $paths 96
}
foreach($name in @('bbq','cook_tea','fire_burning')){
 $paths=@(1..4|ForEach-Object {"assets/items/$name/${name}_{0:D2}.png" -f $_})
 Pack-Frames "camp_$name" $paths 160
}
foreach($name in @('simple','solid')){
 Pack-Image "camp_$name" "assets/shelters/shelter_$name.png" 280
 $count=if($name -eq 'simple'){4}else{8}
 $paths=@(1..$count|ForEach-Object {"assets/shelters/shelter_${name}_building/building_{0:D2}.png" -f $_})
 Pack-Frames "build_$name" $paths 260
}
foreach($name in @('raw_meat','meat','fruit_tea')){Pack-Image "item_$name" "assets/items/$name.png" 112}
foreach($name in @('attack','bag','defend','dodge','escape','sleep','leave','full','life','map','note','pen','power','shelter','thirsty')){
 Pack-Image "ui_$name" "assets/ui/icon_$name.png" 64
}
Pack-Image 'opening_bg' 'assets/opening/bg.png' 1000 $null $false $true
foreach($name in @('start_button','taibao_actor','taibao_name','word_banner')){
 Pack-Image "opening_$name" "assets/opening/$name.png" 600 $null $true
}
$json=$manifest|ConvertTo-Json -Compress
[IO.File]::WriteAllText((Join-Path $root 'update-art.js'),"window.GAME_UPDATE_ART = $json;",(New-Object Text.UTF8Encoding $false))
Write-Output "已生成 $($manifest.Count) 项素材。"

