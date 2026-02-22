$rand = Get-Random -Minimum 1000 -Maximum 9999
$email = "test_user_$rand@example.com"
Write-Output "EMAIL: $email"

$body = @{
  name = 'Test User'
  email = $email
  password = 'password123'
} | ConvertTo-Json


Write-Output "\nREGISTER RESPONSE (headers + body):"
curl.exe -i -c cookies.txt -H "Content-Type: application/json" --data-raw "$body" http://localhost:3000/api/register

Write-Output "\nCOOKIES.TXT CONTENTS:"
if (Test-Path cookies.txt) { Get-Content cookies.txt | Write-Output } else { Write-Output "(no cookies file)" }

Write-Output "\nUSER AFTER REGISTER (with cookie):"
curl.exe -i -b cookies.txt http://localhost:3000/api/user

Remove-Item cookies.txt -ErrorAction SilentlyContinue
