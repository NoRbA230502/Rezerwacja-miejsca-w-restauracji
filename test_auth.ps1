$rand = Get-Random -Minimum 1000 -Maximum 9999
$email = "test_user_$rand@example.com"
Write-Output "EMAIL: $email"

$body = @{
  name = 'Test User'
  email = $email
  password = 'password123'
} | ConvertTo-Json


Write-Output "\nREGISTER RESPONSE:"
curl.exe -s -c cookies.txt -H 'Content-Type: application/json' -d $body http://localhost:3000/api/register

Write-Output "\nUSER AFTER REGISTER:"
curl.exe -s -b cookies.txt http://localhost:3000/api/user

Write-Output "\nLOGOUT RESPONSE:"
curl.exe -s -b cookies.txt -X POST http://localhost:3000/api/logout

Write-Output "\nUSER AFTER LOGOUT:"
curl.exe -s -b cookies.txt http://localhost:3000/api/user

Remove-Item cookies.txt -ErrorAction SilentlyContinue
