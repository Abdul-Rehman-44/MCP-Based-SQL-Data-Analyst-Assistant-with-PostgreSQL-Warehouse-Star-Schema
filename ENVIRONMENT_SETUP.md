# Environment Setup Guide

This guide explains how to set up environment variables for the Retail Data Analyst project.

## Overview

The project uses environment variables to manage sensitive credentials and configuration settings. Environment files are **never committed to git** for security reasons.

## Backend Setup (`backend/.env`)

### Step 1: Create the file
```bash
cd backend
cp .env.example .env
```

### Step 2: Update with your credentials

Edit `backend/.env` and replace placeholder values:

```env
# Replace with your PostgreSQL database password
DB_PASSWORD=your_actual_password_here

# Replace with your Groq API key (get from https://console.groq.com/keys)
GROQ_API_KEY=your_actual_groq_key_here
```

### Step 3: Verify connectivity

```bash
python main.py
# Should start without connection errors
# Visit http://localhost:8000/docs to verify
```

## Frontend Setup (`frontend/.env.local`)

### Step 1: Create the file
```bash
cd frontend
cp .env.example .env.local
```

### Step 2: Verify defaults

The default configuration should work for local development:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

If your backend runs on a different URL, update accordingly.

### Step 3: Run the frontend

```bash
npm install
npm run dev
# Visit http://localhost:3000
```

## Security Considerations

### ✅ Do's
- ✅ Store passwords in `.env` files (git-ignored)
- ✅ Use strong, unique passwords
- ✅ Store API keys in environment variables
- ✅ Commit `.env.example` with placeholder values
- ✅ Rotate credentials periodically

### ❌ Don'ts
- ❌ Never commit `.env` files to git
- ❌ Never hardcode credentials in source code
- ❌ Never share `.env` files via email or chat
- ❌ Never use test credentials in production

## Credential Locations

### PostgreSQL Password
- **File:** `backend/.env`
- **Variable:** `DB_PASSWORD`
- **Default:** (placeholder - replace with actual password)
- **Usage:** Database connection authentication

### Groq API Key
- **File:** `backend/.env`
- **Variable:** `GROQ_API_KEY`
- **Get from:** https://console.groq.com/keys (free tier available)
- **Usage:** AI/LLM capabilities on backend

### Frontend API URL
- **File:** `frontend/.env.local`
- **Variable:** `NEXT_PUBLIC_API_URL`
- **Default:** `http://localhost:8000`
- **Usage:** Routes API calls from browser to backend

## Troubleshooting

### Backend won't start
1. Check `DB_PASSWORD` is correct
2. Verify PostgreSQL is running: `psql -U postgres -c "SELECT 1"`
3. Verify database exists: `psql -U postgres -l | grep retail_dw_db`
4. Check logs for connection errors

### Frontend can't reach backend
1. Verify backend is running: `curl http://localhost:8000/health`
2. Check `NEXT_PUBLIC_API_URL` matches backend address
3. Verify CORS is configured correctly
4. Check browser console for network errors

### Groq API errors
1. Verify API key is valid
2. Check quota on https://console.groq.com
3. Verify key has necessary permissions
4. Check rate limits haven't been exceeded

## Using Environment Variables in Code

### Backend (Python)
```python
import os
from dotenv import load_dotenv

load_dotenv()  # Load from .env file

db_password = os.getenv("DB_PASSWORD")
groq_key = os.getenv("GROQ_API_KEY")
```

### Frontend (Next.js)
```typescript
// Public variables (NEXT_PUBLIC_ prefix) are available in browser
const apiUrl = process.env.NEXT_PUBLIC_API_URL;

// Private variables only available server-side
const secret = process.env.SECRET_KEY;
```

## Production Deployment

For production deployments:

1. **Never use `.env` files** - use cloud provider's secret management:
   - AWS Secrets Manager
   - Google Cloud Secret Manager
   - Azure Key Vault
   - Vercel Environment Variables
   - Heroku Config Vars

2. **Set variables at deployment time:**
   ```bash
   export DB_PASSWORD="production_password"
   export GROQ_API_KEY="production_key"
   npm run build && npm start
   ```

3. **Rotate credentials regularly** - change passwords/keys every 30-90 days

4. **Use separate credentials** for development vs production

## Reference

- [python-dotenv Documentation](https://python-dotenv.readthedocs.io/)
- [Next.js Environment Variables](https://nextjs.org/docs/basic-features/environment-variables)
- [Groq API Keys](https://console.groq.com/keys)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
