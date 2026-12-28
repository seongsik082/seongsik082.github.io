[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][string]$ProjectPath,
 [Parameter(Mandatory=$true)][string]$Alias,
 [string]$Device='',
 [string]$Account='',
 [Parameter(Mandatory=$true)][string]$ReportDirectory,
 [string]$StateDirectory=(Join-Path $env:LOCALAPPDATA 'PersonalWorkspaceCollector'),
 [ValidateRange(10,3600)][int]$IntervalSeconds=60,
 [ValidateRange(0,10000)][int]$MaxIterations=0
)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $ProjectPath).Path.TrimEnd('\')
$reports=[IO.Path]::GetFullPath($ReportDirectory).TrimEnd('\')
$state=[IO.Path]::GetFullPath($StateDirectory).TrimEnd('\')
foreach($path in @($reports,$state)){if($path.Equals($root,[StringComparison]::OrdinalIgnoreCase) -or $path.StartsWith($root+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Keep reports and identity outside the selected project repository.'}}
New-Item -ItemType Directory -Force -Path $reports | Out-Null
$scanner=Join-Path $PSScriptRoot 'Scan-WorkspaceProject.ps1'
$previous=$null
$i=0
Write-Host 'Watching local Git HEAD, tracked status and declared configuration. No network or project commands. Press Ctrl+C to stop.'
while($MaxIterations -eq 0 -or $i -lt $MaxIterations){
 try{
  $json=& $scanner -ProjectPath $root -Alias $Alias -Device $Device -Account $Account -StateDirectory $state
  $data=$json|ConvertFrom-Json
  $comparison=$data|Select-Object * -ExcludeProperty date,scannedAt|ConvertTo-Json -Depth 6 -Compress
  if($comparison -ne $previous){
   $name='workspace-scan-'+[DateTime]::UtcNow.ToString('yyyyMMdd-HHmmssfff')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,8)+'.json'
   $target=Join-Path $reports $name
   $temp=$target+'.tmp'
   $json|Set-Content -LiteralPath $temp -Encoding UTF8
   Move-Item -LiteralPath $temp -Destination $target
   $previous=$comparison
   Write-Host ('New local summary: '+$target)
  }
 }catch{Write-Warning 'Scan failed. Check the selected project and permissions; no report was published.'}
 $i++
 if($MaxIterations -eq 0 -or $i -lt $MaxIterations){Start-Sleep -Seconds $IntervalSeconds}
}
