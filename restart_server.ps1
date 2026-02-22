$port = 3000
$listener = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1

if ($listener) {
  $processId = $listener.OwningProcess
  if ($processId) {
    Write-Output "Stopping process listening on port $port (PID $processId)"
    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
  }
}

Start-Process -FilePath 'node' -ArgumentList 'server.js' -WorkingDirectory 'c:\Users\nskal\Desktop\ResBook-main' -WindowStyle Hidden
Start-Sleep -Seconds 1
Write-Output 'Server restart attempted.'
