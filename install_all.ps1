# Install Root Dependencies
Write-Host "Installing Root Dependencies..." -ForegroundColor Green
npm install

# Install Backend Dependencies
Write-Host "`nInstalling Backend Dependencies..." -ForegroundColor Green
npm install --prefix backend

# Install Frontend Dependencies
Write-Host "`nInstalling Frontend Dependencies..." -ForegroundColor Green
npm install --prefix frontend

Write-Host "`nInstallation Complete!" -ForegroundColor Cyan
