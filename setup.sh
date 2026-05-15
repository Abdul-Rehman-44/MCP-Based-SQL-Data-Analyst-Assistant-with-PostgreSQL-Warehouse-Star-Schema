#!/bin/bash
# Retail Data Analyst - Quick Setup Script
# This script helps set up environment files and install dependencies

set -e

echo "=========================================="
echo "Retail Data Analyst - Project Setup"
echo "=========================================="
echo ""

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo "Checking prerequisites..."
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}✗ Python 3 not found${NC}"
    echo "  Install from: https://www.python.org/downloads/"
    exit 1
fi
echo -e "${GREEN}✓ Python 3 found: $(python3 --version)${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js not found${NC}"
    echo "  Install from: https://nodejs.org/"
    exit 1
fi
echo -e "${GREEN}✓ Node.js found: $(node --version)${NC}"

if ! command -v psql &> /dev/null; then
    echo -e "${YELLOW}⚠ PostgreSQL client not found${NC}"
    echo "  Note: Make sure PostgreSQL server is running on localhost:5432"
fi

echo ""
echo "=========================================="
echo "Backend Setup"
echo "=========================================="
echo ""

# Backend setup
if [ ! -f "backend/.env" ]; then
    echo "Creating backend/.env from template..."
    cp backend/.env.example backend/.env
    echo -e "${GREEN}✓ Created backend/.env${NC}"
    echo -e "${YELLOW}⚠ Edit backend/.env and set:${NC}"
    echo "  - DB_PASSWORD: your PostgreSQL password"
    echo "  - GROQ_API_KEY: your Groq API key from https://console.groq.com/keys"
else
    echo -e "${GREEN}✓ backend/.env already exists${NC}"
fi

# Install Python dependencies
if [ ! -d "backend/venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv backend/venv
    echo -e "${GREEN}✓ Virtual environment created${NC}"
else
    echo -e "${GREEN}✓ Virtual environment already exists${NC}"
fi

echo "Installing Python dependencies..."
source backend/venv/bin/activate 2>/dev/null || . backend/venv/Scripts/activate 2>/dev/null
pip install --upgrade pip > /dev/null 2>&1
pip install -q -r backend/requirements.txt
echo -e "${GREEN}✓ Python dependencies installed${NC}"

echo ""
echo "=========================================="
echo "Frontend Setup"
echo "=========================================="
echo ""

# Frontend setup
if [ ! -f "frontend/.env.local" ]; then
    echo "Creating frontend/.env.local from template..."
    cp frontend/.env.example frontend/.env.local
    echo -e "${GREEN}✓ Created frontend/.env.local${NC}"
else
    echo -e "${GREEN}✓ frontend/.env.local already exists${NC}"
fi

# Install Node dependencies
if [ ! -d "frontend/node_modules" ]; then
    echo "Installing Node.js dependencies..."
    cd frontend
    npm install > /dev/null 2>&1
    cd ..
    echo -e "${GREEN}✓ Node.js dependencies installed${NC}"
else
    echo -e "${GREEN}✓ Node.js dependencies already installed${NC}"
fi

echo ""
echo "=========================================="
echo "Setup Complete!"
echo "=========================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Update credentials:"
echo -e "   ${YELLOW}editor backend/.env${NC}"
echo "   • Set DB_PASSWORD to your PostgreSQL password"
echo "   • Set GROQ_API_KEY to your Groq API key"
echo ""
echo "2. Start the backend:"
echo -e "   ${YELLOW}source backend/venv/bin/activate${NC}"
echo -e "   ${YELLOW}cd backend && python main.py${NC}"
echo "   • Backend will run on http://localhost:8000"
echo "   • API docs available at http://localhost:8000/docs"
echo ""
echo "3. In another terminal, start the frontend:"
echo -e "   ${YELLOW}cd frontend && npm run dev${NC}"
echo "   • Frontend will run on http://localhost:3000"
echo ""
echo "4. Open your browser to http://localhost:3000"
echo ""
echo -e "${GREEN}Happy analyzing!${NC}"
