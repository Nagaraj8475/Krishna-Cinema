# Serves this folder to your own computer only, then opens the cover page in the browser.
$root = [IO.Path]::GetFullPath($PSScriptRoot + '\')
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css'; '.json'='application/json'
            '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.webp'='image/webp'; '.txt'='text/plain' }
$server = $null
foreach ($port in 8123..8133) {
  try { $s = New-Object Net.HttpListener; $s.Prefixes.Add("http://localhost:$port/"); $s.Start(); $server = $s; break } catch {}
}
if (-not $server) { Write-Host 'Could not start: ports 8123 to 8133 are all busy.'; exit 1 }
$url = "http://localhost:$port/index.html"
Write-Host "Krishna Cinema Cover Page running at $url"
Write-Host 'Keep this window open while you watch. Close it to stop.'
Start-Process $url
while ($server.IsListening) {
  $ctx = $server.GetContext()
  try {
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if (-not $rel) { $rel = 'index.html' }
    $path = [IO.Path]::GetFullPath((Join-Path $root $rel))
    if ($path.StartsWith($root) -and (Test-Path -LiteralPath $path -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($path)
      $type = $types[[IO.Path]::GetExtension($path).ToLower()]
      if ($type) { $ctx.Response.ContentType = $type }
      $ctx.Response.AddHeader('Cache-Control','no-store, no-cache, must-revalidate')
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $ctx.Response.StatusCode = 404 }
  } catch {} finally { try { $ctx.Response.Close() } catch {} }
}
