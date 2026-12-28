[CmdletBinding(DefaultParameterSetName='Scan')]
param(
 [Parameter(Mandatory=$true,ParameterSetName='Scan')][string]$ProjectPath,
 [Parameter(Mandatory=$true,ParameterSetName='Scan')][ValidateLength(1,80)][string]$Alias,
 [Parameter(ParameterSetName='Scan')][ValidateLength(0,80)][string]$Device='',
 [Parameter(ParameterSetName='Scan')][ValidateLength(0,80)][string]$Account='',
 [Parameter(ParameterSetName='Scan')][string]$OutputPath,
 [Parameter(ParameterSetName='Scan')][string]$StateDirectory=(Join-Path $env:LOCALAPPDATA 'PersonalWorkspaceCollector'),
 [Parameter(Mandatory=$true,ParameterSetName='Discover')][string]$DiscoverRoot,
 [Parameter(ParameterSetName='Discover')][ValidateRange(0,4)][int]$Depth=2
)
$ErrorActionPreference='Stop'
function Test-ProjectMarker([string]$Path) {
 foreach($marker in @('.git','package.json','pyproject.toml','Cargo.toml','go.mod','pom.xml','build.gradle')) {
  if(Test-Path -LiteralPath (Join-Path $Path $marker)){return $true}
 }
 return $false
}
if($PSCmdlet.ParameterSetName -eq 'Discover'){
 $root=(Resolve-Path -LiteralPath $DiscoverRoot).Path
 $todo=New-Object System.Collections.Queue
 $todo.Enqueue(@{Path=$root;Level=0})
 $skip=@('node_modules','.git','.next','dist','build','vendor','target','venv','.venv','AppData','bin','obj')
 $limit=1000;$visited=0
 while($todo.Count -and $visited -lt $limit){
  $entry=$todo.Dequeue();$visited++
  if(Test-ProjectMarker $entry.Path){[pscustomobject]@{ProjectPath=$entry.Path;Git=(Test-Path -LiteralPath (Join-Path $entry.Path '.git'))};continue}
  if($entry.Level -ge $Depth){continue}
  foreach($dir in Get-ChildItem -LiteralPath $entry.Path -Directory -ErrorAction SilentlyContinue){
   if($dir.Name.StartsWith('.') -or $dir.Name -in $skip -or ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint)){continue}
   $todo.Enqueue(@{Path=$dir.FullName;Level=$entry.Level+1})
  }
 }
 if($todo.Count){Write-Warning 'Discovery limit reached; narrow the root and rerun.'}
 return
}
foreach($value in @($Alias,$Device,$Account)){if($value -match '[<>@/\\\x00-\x1f]' -or $value -match 'https?:'){throw 'Use short labels only, not paths, email addresses or URLs.'}}
$root=(Resolve-Path -LiteralPath $ProjectPath).Path
if(-not (Test-Path -LiteralPath $root -PathType Container)){throw 'ProjectPath must be a directory.'}
if(-not (Test-ProjectMarker $root)){throw 'No supported project marker found at this root.'}
# Keep the private random identity seed on this PC only; the report contains a one-way per-checkout identifier.
New-Item -ItemType Directory -Force -Path $StateDirectory | Out-Null
$keyPath=Join-Path $StateDirectory 'identity.key'
if(-not (Test-Path -LiteralPath $keyPath)){
 $key=New-Object byte[] 32; $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
 try{$rng.GetBytes($key)}finally{$rng.Dispose()}
 try{$stream=[IO.File]::Open($keyPath,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None);try{$stream.Write($key,0,$key.Length)}finally{$stream.Dispose()}}catch [IO.IOException]{if(-not (Test-Path -LiteralPath $keyPath)){throw}}
}
$key=[IO.File]::ReadAllBytes($keyPath)
if($key.Length -ne 32){throw 'Local collector identity is invalid. Keep the original identity file to preserve matching.'}
$hmac=New-Object Security.Cryptography.HMACSHA256
try{$hmac.Key=$key;$sourceId='src-'+([BitConverter]::ToString($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($root.ToLowerInvariant()))).Replace('-','').ToLowerInvariant())}finally{$hmac.Dispose()}
function Get-Fingerprint([string]$Value) {
 $mac=New-Object Security.Cryptography.HMACSHA256
 try{$mac.Key=$key;return 'fp-'+([BitConverter]::ToString($mac.ComputeHash([Text.Encoding]::UTF8.GetBytes($Value))).Replace('-','').ToLowerInvariant())}finally{$mac.Dispose()}
}
$quality=[ordered]@{readme=$false;lockfile=$false;ci=$false;lint=$false;typecheck=$false;build=$false}
$allowed=@('@angular/core','@nestjs/core','@playwright/test','@prisma/client','angular','cypress','eslint','express','fastify','jest','next','playwright','prisma','react','typescript','vitest','vue')
$manifests=0;$features=@();$testScript=$false
$dirs=@($root)
foreach($dir in Get-ChildItem -LiteralPath $root -Directory | Where-Object {$_.Name -in @('app','apps','web','frontend','backend','server','api','packages','services','document-service') -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint)}){
 $dirs+=@($dir.FullName)
 if($dir.Name -in @('apps','packages','services')){$dirs+=@(Get-ChildItem -LiteralPath $dir.FullName -Directory | Where-Object {-not $_.Name.StartsWith('.') -and $_.Name -ne 'node_modules' -and -not ($_.Attributes -band [IO.FileAttributes]::ReparsePoint)} | Select-Object -First 100 -ExpandProperty FullName)}
}
foreach($dir in $dirs){
 foreach($name in @('README.md','README','README.rst')){if(Test-Path -LiteralPath (Join-Path $dir $name) -PathType Leaf){$quality.readme=$true}}
 foreach($name in @('package-lock.json','pnpm-lock.yaml','yarn.lock','bun.lock','bun.lockb','poetry.lock','uv.lock','Cargo.lock')){if(Test-Path -LiteralPath (Join-Path $dir $name) -PathType Leaf){$quality.lockfile=$true}}
 $manifestPath=Join-Path $dir 'package.json'
 if(Test-Path -LiteralPath $manifestPath -PathType Leaf){
  try{
   if((Get-Item -LiteralPath $manifestPath).Length -gt 1048576){throw 'Manifest exceeds size limit.'}
   $manifest=Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
   $manifests++
   $deps=@($manifest.dependencies.PSObject.Properties.Name)+@($manifest.devDependencies.PSObject.Properties.Name)
   $features+=@($allowed|Where-Object {$_ -in $deps})
   $scripts=@($manifest.scripts.PSObject.Properties.Name)
   if($scripts -match '^test(:|$)'){$testScript=$true}
   if($scripts -match '^lint(:|$)'){$quality.lint=$true}
   if($scripts -match '^(typecheck|type-check|check:types)(:|$)'){$quality.typecheck=$true}
   if($scripts -match '^build(:|$)'){$quality.build=$true}
  }catch{Write-Warning 'One package manifest could not be parsed.'}
 }
}
$workflowDir=Join-Path $root '.github/workflows'
if(Test-Path -LiteralPath $workflowDir -PathType Container){$quality.ci=[bool](Get-ChildItem -LiteralPath $workflowDir -File | Where-Object {$_.Extension -in @('.yml','.yaml')} | Select-Object -First 1)}
foreach($name in @('.gitlab-ci.yml','azure-pipelines.yml','Jenkinsfile')){if(Test-Path -LiteralPath (Join-Path $root $name) -PathType Leaf){$quality.ci=$true}}
$git=$false;$lastCommitDate=$null;$trackedChanges=$null;$commitFingerprint=$null;$statusFingerprint=$null
if((Get-Command git -ErrorAction SilentlyContinue) -and (Test-Path -LiteralPath (Join-Path $root '.git'))){
 $inside=& git -C $root -c core.fsmonitor=false rev-parse --is-inside-work-tree 2>$null
 $git=($LASTEXITCODE -eq 0 -and $inside -eq 'true')
 if($git){
  $lastCommitDate=& git -C $root -c core.fsmonitor=false log -1 --format=%cs 2>$null
  if($LASTEXITCODE -ne 0){$lastCommitDate=$null}
  $status=@(& git -C $root -c core.fsmonitor=false --no-optional-locks status --porcelain --untracked-files=no 2>$null)
  if($LASTEXITCODE -eq 0){$trackedChanges=$status.Count;$statusFingerprint=Get-Fingerprint ('status:'+($status -join [Environment]::NewLine))}
  $head=& git -C $root -c core.fsmonitor=false rev-parse --verify HEAD 2>$null
  if($LASTEXITCODE -eq 0 -and $head -match '^[a-f0-9]{40,64}$'){$commitFingerprint=Get-Fingerprint ('head:'+$head)}
 }
}
$data=[pscustomobject]@{
 schema='workspace-local-scan-v3'
 commitFingerprint=$commitFingerprint;statusFingerprint=$statusFingerprint;quality=$quality
 sourceId=$sourceId;alias=$Alias;device=$Device;account=$Account
 date=(Get-Date -Format 'yyyy-MM-dd');scannedAt=[DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ss.fffZ')
 git=$git;lastCommitDate=$lastCommitDate;trackedChanges=$trackedChanges
 manifestCount=$manifests;detectedTools=@($features|Sort-Object -Unique)
 testScriptDeclared=$testScript;testsExecuted=$false
 dockerComposePresent=[bool](Test-Path -LiteralPath (Join-Path $root 'docker-compose.yml'))
}
$json=$data|ConvertTo-Json -Depth 4
if($OutputPath){
 if(Test-Path -LiteralPath $OutputPath){throw 'Output file already exists. Pick a new file name.'}
 $json|Set-Content -LiteralPath $OutputPath -Encoding UTF8
}else{$json}
