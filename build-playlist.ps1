$rootPath = $PSScriptRoot.TrimEnd('\')
$assetsDir = Join-Path $rootPath "assets"
$outputFile = Join-Path $rootPath "playlists.js"

if (-not (Test-Path $assetsDir)) {
    Write-Host "Assets folder not found!" -ForegroundColor Red
    exit
}

# Verify FFmpeg availability
$ffmpegAvailable = Get-Command ffmpeg -ErrorAction SilentlyContinue

if (-not $ffmpegAvailable) {
    Write-Host "WARNING: ffmpeg is not installed or not in PATH. Skipping thumbnail auto-generation." -ForegroundColor Yellow
}

$ffprobeAvailable = Get-Command ffprobe -ErrorAction SilentlyContinue

# Allowed video extensions (case-insensitive)
$allowedExtensions = @(".mp4", ".webm", ".mkv", ".av1")

# Fetch all matching video files
$videoFiles = Get-ChildItem -Path $assetsDir -File -Recurse | Where-Object {
    $allowedExtensions -contains $_.Extension.ToLower()
}

function Convert-ToTitleCase ($text) {
    $text = $text -replace '[-_]', ' '
    return (Get-Culture).TextInfo.ToTitleCase($text)
}

function Get-RelativePathCustom ($basePath, $fullPath) {
    $basePathFormatted = $basePath.TrimEnd('\') + '\'
    if ($fullPath.StartsWith($basePathFormatted, [System.StringComparison]::OrdinalIgnoreCase)) {
        return $fullPath.Substring($basePathFormatted.Length)
    }
    return $fullPath
}

function Get-TrackBpm ($filePath, $ffmpegCmd) {
    if (-not $ffmpegCmd) { return $null }

    $tempRaw = [System.IO.Path]::GetTempFileName()
    try {
        # Decode up to 45s of mono 4kHz 16-bit PCM audio (skipping first 2s in case of intro silence)
        & ffmpeg -loglevel error -ss 2 -t 45 -i $filePath -vn -ac 1 -ar 4000 -f s16le $tempRaw -y 2>$null
        if (-not (Test-Path $tempRaw)) { return $null }

        $bytes = [System.IO.File]::ReadAllBytes($tempRaw)
        $sampleCount = [int]($bytes.Length / 2)
        if ($sampleCount -lt 16000) { return $null } # Shorter than 4 seconds or no audio stream

        # Compute RMS energy in 20ms windows (80 samples @ 4000Hz = 50 frames/sec)
        $winSize = 80
        $frameCount = [int]($sampleCount / $winSize)
        $energies = New-Object double[] $frameCount
        $totalEnergy = 0.0

        for ($f = 0; $f -lt $frameCount; $f++) {
            $sumSq = 0.0
            $baseOffset = $f * $winSize * 2
            for ($s = 0; $s -lt $winSize; $s++) {
                $sample = [System.BitConverter]::ToInt16($bytes, $baseOffset + ($s * 2))
                $sumSq += [double]$sample * [double]$sample
            }
            $rms = [Math]::Sqrt($sumSq / $winSize)
            $energies[$f] = $rms
            $totalEnergy += $rms
        }

        # Skip silent / ambient tracks with almost no audio
        if (($totalEnergy / $frameCount) -lt 150) { return $null }

        # Positive onset flux (catches kick/snare transients)
        $flux = New-Object double[] $frameCount
        for ($f = 1; $f -lt $frameCount; $f++) {
            $diff = $energies[$f] - $energies[$f - 1]
            $flux[$f] = if ($diff -gt 0) { $diff } else { 0.0 }
        }

        # Autocorrelation across lags for 75 BPM (lag 40) to 166 BPM (lag 18) at 50 fps
        $bestLag = 25 # 120 BPM fallback
        $bestScore = -1.0
        for ($lag = 18; $lag -le 40; $lag++) {
            $score = 0.0
            $limit = $frameCount - $lag
            for ($i = 0; $i -lt $limit; $i++) {
                $score += $flux[$i] * $flux[$i + $lag]
            }
            if ($score -gt $bestScore) {
                $bestScore = $score
                $bestLag = $lag
            }
        }

        return [int][Math]::Round(3000.0 / $bestLag)
    } catch {
        return $null
    } finally {
        if (Test-Path $tempRaw) { Remove-Item $tempRaw -Force -ErrorAction SilentlyContinue }
    }
}

$playlistItems = @()
$index = 1

foreach ($file in $videoFiles) {
    $parentDir = $file.Directory.FullName
    $baseName = $file.BaseName
    $expectedThumbPath = Join-Path $parentDir "FF_${baseName}.png"

    # Auto-generate thumbnail (5 seconds before video ends) if it doesn't exist
    if ($ffmpegAvailable -and -not (Test-Path $expectedThumbPath)) {
        Write-Host "Generating thumbnail for: $($file.Name)" -ForegroundColor Cyan
        
        # -sseof -5 seeks 5 seconds relative to the End Of File
        & ffmpeg -loglevel error -sseof -5 -i $file.FullName -vframes 1 -q:v 2 $expectedThumbPath -y
    }

    # Calculate web-friendly relative path (e.g., assets/Anime/video.mp4)
    $relPath = "assets/" + (Get-RelativePathCustom $assetsDir $file.FullName) -replace '\\', '/'

    # Determine Category based on subfolder
    $relFromAssets = Get-RelativePathCustom $assetsDir $parentDir
    if ($relFromAssets -and $relFromAssets -ne $parentDir) {
        $category = ($relFromAssets -replace '\\', '/' -split '/')[0]
    } else {
        $category = "General"
    }

    # Look for matching BGM or Thumbnail in the same folder
    $bgmFile = Get-ChildItem -Path $parentDir -Filter "BGM_${baseName}.mp3" | Select-Object -First 1
    $thumbFile = Get-ChildItem -Path $parentDir | Where-Object { 
        ($_.Name -eq "FF_${baseName}.png" -or $_.Name -eq "FF_${baseName}.jpg") 
    } | Select-Object -First 1

    $audioPath = if ($bgmFile) { "assets/" + (Get-RelativePathCustom $assetsDir $bgmFile.FullName) -replace '\\', '/' } else { $relPath }
    $thumbPath = if ($thumbFile) { "assets/" + (Get-RelativePathCustom $assetsDir $thumbFile.FullName) -replace '\\', '/' } else { $null }

    # Create a permanent, deterministic ID using an MD5 hash of the file path
    # This safely handles all Japanese/Chinese characters without collisions
    $md5 = [System.Security.Cryptography.MD5]::Create()
    $hashBytes = $md5.ComputeHash([System.Text.Encoding]::UTF8.GetBytes($relPath))
    $hashString = [System.BitConverter]::ToString($hashBytes).Replace('-', '').ToLower()
    $deterministicId = "asset_$hashString"

    # Get video duration rounded to 2 decimal places (e.g. 59.61)
    $durationSec = $null
    if ($ffprobeAvailable) {
        $rawDuration = & ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $file.FullName
        if ($rawDuration -match '^\d+(\.\d+)?$') {
            $durationSec = [Math]::Round([double]$rawDuration, 3)
        }
    }

    $audioSourceForBpm = if ($bgmFile) { $bgmFile.FullName } else { $file.FullName }
    $bpmValue = Get-TrackBpm $audioSourceForBpm $ffmpegAvailable

    # Build object
$item = [ordered]@{
        id       = $deterministicId
        name     = Convert-ToTitleCase $baseName
        category = Convert-ToTitleCase $category
        duration = $durationSec
        bpm      = $bpmValue
        video    = $relPath
        audio    = $audioPath
        isCustom = $false
    }

    if ($thumbPath) {
        $item["thumb"] = $thumbPath
    }

    $playlistItems += $item
    $index++
}

# Convert array to formatted JSON string (force array format even for 1 item)
$jsonContent = @($playlistItems) | ConvertTo-Json -Depth 5
$finalJsContent = "// Auto-generated playlist configuration`nconst defaultPlaylists = $jsonContent;`n"

# Output as UTF-8 file
[System.IO.File]::WriteAllText($outputFile, $finalJsContent, [System.Text.Encoding]::UTF8)

Write-Host "Successfully generated playlists.js with $($playlistItems.Count) wallpapers!" -ForegroundColor Green