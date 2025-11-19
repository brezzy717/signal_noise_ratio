# ⚡ Signal-to-Noise Ratio - Productivity App

A Steve Jobs-inspired productivity application that helps you separate signal from noise. Based on the Signal-to-Noise Ratio principle that Kevin O'Leary described Steve Jobs using in the 90s.

> "If you're booked solid, you're not leading—you're reacting. You don't need more hours, you need better filters."

## 🎯 Features

### Core Functionality
- **3-5 Project Focus**: Manage your 3-5 most pressing projects
- **AI-Powered Task Breakdown**: Automatically generate actionable tasks from project descriptions
- **Daily Reconciliation**: AI analyzes and prioritizes tasks into SIGNAL (must-do in 18 hours) vs NOISE
- **Smart Prioritization**: LLM acts as a world-class scheduling expert and business strategist
- **Day Theming**: Theme each day (Monday = Money, Tuesday = Content, etc.)
- **White Space Scheduling**: Built-in buffer time to avoid reactive mode
- **Impact-Based Scoring**: Track tasks by revenue potential, impact score, and deadlines

### AI Integration
- Supports **Anthropic Claude** and **OpenAI GPT-4**
- Asks clarifying questions about deadlines, impact, revenue, and dependencies
- Provides productivity suggestions to avoid burnout
- Rationale for each task's priority placement

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v16 or higher)
- **npm** or **yarn**
- **Anthropic API Key** or **OpenAI API Key**

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd signal_noise_ratio
```

2. **Install dependencies**
```bash
npm run install-all
```
This installs both backend and frontend dependencies.

3. **Set up environment variables**
```bash
cp .env.example .env
```

Edit `.env` and add your API keys:
```env
# Server Configuration
PORT=5000
NODE_ENV=development

# LLM API Keys (choose one or both)
OPENAI_API_KEY=your_openai_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here

# Default LLM Provider (openai or anthropic)
LLM_PROVIDER=anthropic
```

4. **Run the application**

**Development mode (recommended):**
```bash
npm run dev
```
This runs both backend (port 5000) and frontend (port 3000) concurrently.

**Backend only:**
```bash
npm run server
```

**Frontend only:**
```bash
npm run client
```

5. **Access the application**
Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📖 How to Use

### 1. Add Your Projects

Start by adding 3-5 of your most important projects:
- Click **"Projects"** tab
- Click **"+ Add Project"**
- Fill in project name, description, and priority
- Enable **"Auto-generate tasks using AI"** to let the LLM break down your project into actionable tasks

### 2. Manage Tasks

- Navigate to **"All Tasks"** to see everything
- Add manual tasks or let AI generate them from projects
- Set deadlines, impact scores, revenue potential, and time estimates
- Track dependencies

### 3. Run Daily Reconciliation

Every morning (or anytime you need clarity):
- Go to **"Dashboard"**
- Click **"🤖 Run AI Reconciliation"**
- The AI will:
  - Ask clarifying questions about your tasks
  - Separate SIGNAL tasks (must-do in 18 hours) from NOISE
  - Provide rationale for each placement
  - Give productivity suggestions

### 4. Configure Preferences

- Go to **"Preferences"** tab
- Set your **day themes** (e.g., Monday = Money)
- Configure **work hours**
- Set **white space percentage** (recommended 20%)
- Choose your **LLM provider**

### 5. Focus on Signal

Each day:
- Check your **3-5 SIGNAL tasks** on the dashboard
- Complete those first
- NOISE tasks can wait or be delegated
- Run reconciliation again if priorities shift

## 🤖 AI Prompting Strategy

The app uses this system prompt for the LLM:

```
You are a world-class scheduling expert and pragmatic business strategist
specializing in the Signal-to-Noise Ratio principle that Steve Jobs famously used.

Your job is to help users identify the 3-5 tasks that truly matter right now
(SIGNAL) and separate them from the less urgent tasks (NOISE).

Consider:
1. Time sensitivity (must be done in next 18 hours?)
2. Revenue impact
3. Strategic importance
4. Dependencies (blocking other work?)
5. Deadline proximity

Before reorganizing, ask essential clarifying questions about:
- Deadlines
- Financial impact
- Dependencies
- Strategic importance

Then respond with:
1. Structured prioritized list (SIGNAL first, then NOISE)
2. Brief explanation for each placement
3. Suggestions to improve productivity and avoid burnout
```

## 📊 Database Schema

The app uses **SQLite** with the following tables:

- **projects**: Your 3-5 main projects
- **tasks**: All tasks (linked to projects or standalone)
- **user_preferences**: Day themes, work hours, LLM settings
- **daily_reconciliations**: Historical record of AI prioritizations

## 🔧 Project Structure

```
signal_noise_ratio/
├── server/
│   ├── index.js          # Express API server
│   ├── database.js       # SQLite database setup
│   └── llm.js            # LLM integration (Claude/GPT-4)
├── client/
│   ├── src/
│   │   ├── components/   # React components
│   │   │   ├── Dashboard.js
│   │   │   ├── Projects.js
│   │   │   ├── Tasks.js
│   │   │   └── Preferences.js
│   │   ├── App.js
│   │   ├── App.css
│   │   └── api.js        # API client
│   └── package.json
├── data/                 # SQLite database (auto-created)
├── package.json
├── .env                  # Your API keys (don't commit!)
└── README.md
```

## 🌟 Key Concepts

### Signal vs Noise

**SIGNAL Tasks:**
- Must be done in the next 18 hours
- High revenue impact
- Blocking other critical work
- Strategic importance
- Clear, immediate deadlines

**NOISE Tasks:**
- Can wait
- Lower priority
- Nice-to-have
- No immediate deadline
- Minimal revenue impact

### Day Theming

Theme your days to batch similar work:
- **Monday**: Money (revenue-generating activities)
- **Tuesday**: Content (creation, marketing)
- **Wednesday**: Admin (operations, paperwork)
- **Thursday**: Partnerships (meetings, networking)
- **Friday**: Strategy (planning, reviewing)
- **Saturday**: Learning (skill development)
- **Sunday**: Planning (week ahead prep)

### White Space

Schedule unbooked time (20% recommended) for:
- Unexpected opportunities
- Deep thinking
- Strategic planning
- Handling emergencies without stress

## 🔄 Automatic Daily Reconciliation

The app includes a **cron job** that runs at **6 AM daily** to automatically:
- Fetch all pending tasks
- Run AI prioritization
- Update signal/noise labels
- Save reconciliation history

You can also trigger this manually anytime from the dashboard.

## 🛠️ API Endpoints

### Projects
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Create project (with optional AI task generation)
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Tasks
- `GET /api/tasks` - Get all tasks (supports filters)
- `POST /api/tasks` - Create task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task

### Reconciliation
- `POST /api/reconcile` - Run AI reconciliation
- `GET /api/reconcile/today` - Get today's reconciliation

### Preferences
- `GET /api/preferences` - Get user preferences
- `PUT /api/preferences` - Update preferences

### Stats
- `GET /api/stats` - Get dashboard statistics

## 📝 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Backend server port | `5000` |
| `NODE_ENV` | Environment (development/production) | `development` |
| `OPENAI_API_KEY` | OpenAI API key | - |
| `ANTHROPIC_API_KEY` | Anthropic API key | - |
| `LLM_PROVIDER` | Which LLM to use (openai/anthropic) | `anthropic` |

## 🚢 Production Deployment

### Build for Production

```bash
# Build frontend
cd client && npm run build

# Set environment
export NODE_ENV=production

# Run server
npm start
```

The Express server will serve the built React app from `client/build`.

### Deployment Checklist
- [ ] Set `NODE_ENV=production`
- [ ] Configure API keys in environment
- [ ] Ensure database directory is writable
- [ ] Set up reverse proxy (nginx) if needed
- [ ] Configure domain and SSL
- [ ] Set up backup for SQLite database

## 🤝 Contributing

This is a personal productivity tool, but feel free to fork and customize for your needs!

## 📄 License

MIT

## 🙏 Credits

Inspired by:
- **Steve Jobs'** Signal-to-Noise Ratio principle
- **Kevin O'Leary's** description of Jobs' productivity system
- The philosophy: "You don't need more hours, you need better filters"

## 📞 Support

For issues or questions, please create an issue on GitHub.

---

**Remember**: Focus on the signal, ignore the noise, and lead—don't react. ⚡
