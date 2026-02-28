# Zenie App Setup Script (PowerShell)
# This script helps set up the development environment

Write-Host "🚀 Setting up Zenie App..." -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js version: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js is not installed. Please install Node.js 18+ first." -ForegroundColor Red
    exit 1
}

Write-Host ""

# Check if Firebase CLI is installed
try {
    firebase --version | Out-Null
    Write-Host "✅ Firebase CLI is installed" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Firebase CLI is not installed." -ForegroundColor Yellow
    Write-Host "Installing Firebase CLI globally..." -ForegroundColor Yellow
    npm install -g firebase-tools
}

Write-Host ""
Write-Host "📦 Installing frontend dependencies..." -ForegroundColor Cyan
Set-Location frontend
npm install

Write-Host ""
Write-Host "📦 Installing Cloud Functions dependencies..." -ForegroundColor Cyan
Set-Location ../functions
npm install

Set-Location ..

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Copy frontend/.env.example to frontend/.env"
Write-Host "2. Fill in your Firebase configuration in frontend/.env"
Write-Host "3. Run 'firebase login' to authenticate with Firebase"
Write-Host "4. Run 'firebase emulators:start' to start local emulators"
Write-Host "5. In another terminal, run 'cd frontend && npm run dev' to start the app"
Write-Host ""
Write-Host "📖 See FIREBASE_SETUP.md for detailed instructions" -ForegroundColor Yellow
