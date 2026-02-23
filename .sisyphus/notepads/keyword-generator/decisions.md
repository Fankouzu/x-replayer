## Architectural Decisions
- Chose to access private members of LLMClient (client, model) as per task instructions for direct OpenAI SDK usage.
- Used JSON object response format for LLM to ensure structured output.
- Implemented a robust validation function to ensure high-quality search keywords.
