#!/bin/bash

# Zenie App Setup Script
# This script helps set up the development environment

echo "🚀 Setting up Zenie App..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 18+ first."
    exit 1
fi

echo "✅ Node.js version: $(node --version)"
echo ""

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "⚠️  Firebase CLI is not installed."
    echo "Installing Firebase CLI globally..."
    npm install -g firebase-tools
else
    echo "✅ Firebase CLI is installed"
fi

echo ""
echo "📦 Installing frontend dependencies..."
cd frontend
npm install

echo ""
echo "📦 Installing Cloud Functions dependencies..."
cd ../functions
npm install

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Copy frontend/.env.example to frontend/.env"
echo "2. Fill in your Firebase configuration in frontend/.env"
echo "3. Run 'firebase login' to authenticate with Firebase"
echo "4. Run 'firebase emulators:start' to start local emulators"
echo "5. In another terminal, run 'cd frontend && npm run dev' to start the app"
echo ""
echo "📖 See FIREBASE_SETUP.md for detailed instructions"
