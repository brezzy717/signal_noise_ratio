const OpenAI = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
require('dotenv').config();

const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const anthropic = process.env.ANTHROPIC_API_KEY ? new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) : null;

const SYSTEM_PROMPT = `You are a world-class scheduling expert and pragmatic business strategist specializing in the Signal-to-Noise Ratio principle that Steve Jobs famously used (as referenced by Kevin O'Leary).

Your job is to help users identify the 3-5 tasks that truly matter right now (SIGNAL) and separate them from the less urgent tasks (NOISE).

When analyzing tasks, consider:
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
1. A structured prioritized list (SIGNAL tasks first, then NOISE in descending priority)
2. Brief explanation for why each task falls where it does
3. Optional suggestions to improve productivity systems and avoid burnout

Remember: If you're booked solid, you're not leading, you're reacting. You don't need more hours, you need better filters.`;

async function callLLM(userMessage, provider = process.env.LLM_PROVIDER || 'anthropic') {
  try {
    if (provider === 'anthropic' && anthropic) {
      const message = await anthropic.messages.create({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 2000,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMessage }]
      });
      return message.content[0].text;
    } else if (provider === 'openai' && openai) {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        max_tokens: 2000
      });
      return completion.choices[0].message.content;
    } else {
      throw new Error(`LLM provider ${provider} not configured. Please set API keys in .env file.`);
    }
  } catch (error) {
    console.error('LLM API Error:', error);
    throw error;
  }
}

async function prioritizeTasks(tasks, todayTheme) {
  const taskList = tasks.map((task, idx) => {
    return `${idx + 1}. ${task.title}
   - Description: ${task.description || 'N/A'}
   - Deadline: ${task.deadline || 'Not set'}
   - Impact Score: ${task.impact_score || 0}/10
   - Revenue Potential: $${task.revenue_potential || 0}
   - Time Estimate: ${task.time_estimate || 'Unknown'} hours
   - Dependencies: ${task.dependencies || 'None'}
   - Current Status: ${task.status}`;
  }).join('\n\n');

  const prompt = `Today is ${new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}.
${todayTheme ? `Today's theme: ${todayTheme}` : ''}

Here are the current tasks that need to be prioritized:

${taskList}

Please analyze these tasks using the Signal-to-Noise Ratio principle. First, ask any essential clarifying questions you need about deadlines, impact, revenue importance, or dependencies. Then provide:

1. SIGNAL TASKS (Top 3-5 most critical for next 18 hours)
2. NOISE TASKS (Rest in descending priority)
3. Rationale for each placement
4. Suggestions for productivity improvements

Format your response as JSON with this structure:
{
  "clarifying_questions": ["question 1", "question 2", ...],
  "signal_tasks": [
    {"task_id": 1, "reason": "why this is signal"},
    ...
  ],
  "noise_tasks": [
    {"task_id": 2, "reason": "why this is noise", "suggested_priority": 1},
    ...
  ],
  "productivity_suggestions": ["suggestion 1", "suggestion 2", ...]
}`;

  const response = await callLLM(prompt);

  // Try to parse JSON from response
  try {
    // Look for JSON in code blocks or raw text
    const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const jsonStr = jsonMatch[1] || jsonMatch[0];
      return JSON.parse(jsonStr);
    }
  } catch (e) {
    console.error('Failed to parse LLM JSON response:', e);
  }

  // Return raw response if parsing fails
  return { raw_response: response };
}

async function getTaskBreakdown(projectName, projectDescription) {
  const prompt = `I have a project called "${projectName}".
Description: ${projectDescription}

Please break this project down into 5-10 actionable tasks that would help complete this project. For each task, provide:
- Title
- Description
- Estimated time (in hours)
- Suggested impact score (0-10)
- Any dependencies

Format as JSON array:
[
  {
    "title": "Task title",
    "description": "Task description",
    "time_estimate": 2,
    "impact_score": 8,
    "dependencies": "Other task or None"
  },
  ...
]`;

  const response = await callLLM(prompt);

  try {
    const jsonMatch = response.match(/```json\n([\s\S]*?)\n```/) || response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const jsonStr = jsonMatch[1] || jsonMatch[0];
      return JSON.parse(jsonStr);
    }
  } catch (e) {
    console.error('Failed to parse task breakdown:', e);
  }

  return [];
}

module.exports = {
  callLLM,
  prioritizeTasks,
  getTaskBreakdown
};
