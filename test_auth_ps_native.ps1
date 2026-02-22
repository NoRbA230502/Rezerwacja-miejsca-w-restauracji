$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$rand = Get-Random -Minimum 1000 -Maximum 9999
$email = "test_user_$rand@example.com"
Write-Output "EMAIL: $email"

$body = @{ name = 'Test User'; email = $email; password = 'password123' }

Write-Output "\nREGISTER RESPONSE:"
$reg = Invoke-RestMethod -Uri 'http://localhost:3000/api/register' -Method Post -Body ($body | ConvertTo-Json) -ContentType 'application/json' -WebSession $s -ErrorAction Stop
$reg | ConvertTo-Json -Depth 5 | Write-Output

Write-Output "\nUSER AFTER REGISTER:"
$user1 = Invoke-RestMethod -Uri 'http://localhost:3000/api/user' -WebSession $s -ErrorAction Stop
$user1 | ConvertTo-Json -Depth 5 | Write-Output

Write-Output "\nLOGOUT RESPONSE:"
$lo = Invoke-RestMethod -Uri 'http://localhost:3000/api/logout' -Method Post -WebSession $s -ErrorAction Stop
$lo | ConvertTo-Json -Depth 5 | Write-Output

Write-Output "\nUSER AFTER LOGOUT:"
$user2 = Invoke-RestMethod -Uri 'http://localhost:3000/api/user' -WebSession $s -ErrorAction Stop
$user2 | ConvertTo-Json -Depth 5 | Write-Output
