// PreToolUse hook: refuse any tool call whose input names a .env file.
// Wired up in .claude/settings.json as: node hooks/block-env.ts
// #region hook
let input = '';
for await (const chunk of process.stdin) input += chunk;
const { tool_input } = JSON.parse(input);
if (/\.env\b/.test(JSON.stringify(tool_input))) {
  console.error('Blocked by hooks/block-env.ts: this call names a .env file.');
  process.exit(2); // exit code 2 blocks the call; stderr goes back to Claude
}
// #endregion hook
