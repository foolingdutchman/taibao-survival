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

# 动物动作、操作图标和肉类图片打包。
$ErrorActionPreference='Stop'
$root=Join-Path $PSScriptRoot 'assets'
$manifest=[ordered]@{}
function Export-AnimalFrame($key,$path,$height,$bounds=$null) {
 if (!(Test-Path -LiteralPath $path)) {return}
 $source=[System.Drawing.Bitmap]::FromFile($path)
 try {
  if($null -eq $bounds){$bounds=[ArtBounds]::Find($source)}
  $width=[Math]::Max(1,[int][Math]::Round($bounds.Width*$height/$bounds.Height))
  $target=New-Object System.Drawing.Bitmap $width,$height,([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g=[System.Drawing.Graphics]::FromImage($target)
  $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($source,(New-Object System.Drawing.Rectangle 0,0,$width,$height),$bounds,[System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $stream=New-Object System.IO.MemoryStream
  $target.Save($stream,[System.Drawing.Imaging.ImageFormat]::Png)
  $manifest[$key]='data:image/png;base64,'+[Convert]::ToBase64String($stream.ToArray())
  $stream.Dispose();$target.Dispose()
 } finally {$source.Dispose()}
}
foreach($id in @('rabbit','wolf','boar','snake','scorpion','crocodile')) {
 $dir=Join-Path $root "animals/$id"
 $groups=[ordered]@{}
 foreach($state in @('idle','attack','run')) {
  $folder= switch($state) {
   'idle' {'idle'}
   'attack' {if(Test-Path -LiteralPath (Join-Path $dir 'attack')){'attack'}else{'atttack'}}
   'run' {'run_away'}
  }
  $frames=@()
  foreach($n in 1..4) {
   $number='{0:D2}' -f $n
   $stem=if($state -eq 'run'){if($id -eq 'scorpion'){'run_awy'}else{'run_away'}}else{$state}
   $path=Join-Path $dir "$folder/${stem}_$number.png"
   if(Test-Path -LiteralPath $path){$frames+=@($path)}
  }
  $groups[$state]=$frames
 }
 $bounds=$null
 foreach($path in @($groups.Values | ForEach-Object {$_})) {
  $source=[System.Drawing.Bitmap]::FromFile($path)
  try {
   $b=[ArtBounds]::Find($source)
   $bounds=if($null -eq $bounds){$b}else{[System.Drawing.Rectangle]::Union($bounds,$b)}
  } finally {$source.Dispose()}
 }
 if($null -eq $bounds){continue}
 $bounds.Inflate(2,2)
 foreach($state in $groups.Keys) {
  $frames=$groups[$state]
  for($i=0;$i -lt $frames.Count;$i++){
   $number='{0:D2}' -f ($i+1)
   Export-AnimalFrame "${id}_${state}_$number" $frames[$i] 192 $bounds
  }
 }
 if($groups['idle'].Count){$manifest["animal_$id"]=$manifest["${id}_idle_01"]}
}
foreach($action in @('dodge','defend','escape','attack')) {
 Export-AnimalFrame "ui_$action" (Join-Path $root "ui/images/icon_$action.png") 64
}
Export-AnimalFrame 'item_meat' (Join-Path $root 'items/meat.png') 112
$json=$manifest | ConvertTo-Json -Compress
[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'animals-art.js'),'window.GAME_ANIMAL_ART = '+$json+';',(New-Object System.Text.UTF8Encoding $false))
Write-Output "已生成 $($manifest.Count) 项动物和图标素材。"
