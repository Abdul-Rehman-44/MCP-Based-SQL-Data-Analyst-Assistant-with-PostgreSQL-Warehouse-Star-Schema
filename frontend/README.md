# Next.js Frontend - Retail Data Analyst

Professional analytics dashboard built with Next.js, React, and Tailwind CSS.

## Setup Instructions

### Prerequisites
- Node.js 18+
- npm or yarn package manager
- FastAPI backend running on http://localhost:8000

### Installation

1. **Install dependencies**
```bash
npm install
```

2. **Configure environment**
```bash
cp .env.example .env.local
# Verify API URL points to FastAPI backend
```

3. **Run development server**
```bash
npm run dev
```

Dashboard available at `http://localhost:3000`

### Available Pages

- **Query Builder** - Execute custom SQL queries
- **Metrics** - Pre-built metric calculations with grouping
- **Schema Explorer** - Browse database tables and columns
- **Analysis** - Charts and trend analysis

### Build for Production

```bash
npm run build
npm start
```

### Styling

- Built with **Tailwind CSS** for utility-first styling
- **Recharts** for data visualizations
- **Lucide React** for icons
- Responsive design (mobile-friendly)

### Components

- `QueryExecutor` - SQL query interface with results
- `MetricsPanel` - Metric calculation and display
- `SchemaExplorer` - Interactive schema browser

### Environment Variables

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Troubleshooting

**Cannot connect to API**
- Ensure FastAPI backend is running
- Check CORS configuration
- Verify API URL in .env.local

**Build errors**
- Delete `node_modules` and `.next`
- Run `npm install` again
- Ensure Node.js version is 18+
