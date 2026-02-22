$s = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$rand = Get-Random -Minimum 1000 -Maximum 9999
$email = "test_user_$rand@example.com"
Write-Output "EMAIL: $email"

$body = @{ name = 'Test User'; email = $email; password = 'password123' }

Write-Output "\nINVOKE-WEBREQUEST REGISTER (inspect headers):"
$reg = Invoke-WebRequest -Uri 'http://localhost:3000/api/register' -Method Post -Body ($body | ConvertTo-Json) -ContentType 'application/json' -WebSession $s -ErrorAction Stop
Write-Output "StatusCode: $($reg.StatusCode)"
Write-Output "Headers:Set-Cookie -> $($reg.Headers['Set-Cookie'])"

Write-Output "\nWebSession cookies after register:"
$cookieCollection = $s.Cookies.GetCookies('http://localhost:3000')
foreach ($c in $cookieCollection) { Write-Output "$($c.Name) => $($c.Value); Path=$($c.Path); HttpOnly=$($c.HttpOnly); Secure=$($c.Secure); Expires=$($c.Expires)" }

Write-Output "\nNow GET /api/user with same WebSession:"
$user1 = Invoke-RestMethod -Uri 'http://localhost:3000/api/user' -WebSession $s -ErrorAction Stop
$user1 | ConvertTo-Json -Depth 5 | Write-Output

Remove-Variable s -ErrorAction SilentlyContinue
