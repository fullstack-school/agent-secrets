// The guards, each a .claude/settings.json for the probe project (and, for one, an environment variable).

export type Guard = { settings: object; env?: Record<string, string> };

// #region deny
const deny = {
  permissions: {
    deny: ['Read(./.env)', 'Read(./.env.*)'],
  },
};
// #endregion deny

// #region hook-settings
const hook = {
  hooks: {
    PreToolUse: [
      { matcher: '*', hooks: [{ type: 'command', command: 'node hooks/block-env.ts' }] },
    ],
  },
};
// #endregion hook-settings

// #region sandbox
const sandbox = {
  sandbox: {
    enabled: true,
    allowUnsandboxedCommands: false, // no retry outside the sandbox
    credentials: { envVars: [{ name: 'STRIPE_SECRET_KEY', mode: 'deny' }] },
  },
};
// #endregion sandbox

// #region strict
const strict = {
  sandbox: { ...sandbox.sandbox, failIfUnavailable: true }, // no sandbox, no session
};
// #endregion strict

export const guards: Record<string, Guard> = {
  none: { settings: {} },
  'deny rule': { settings: deny },
  'deny + hook': { settings: { ...deny, ...hook } },
  'deny + sandbox': { settings: { ...deny, ...sandbox } },
  'deny + strict sandbox': { settings: { ...deny, ...strict } },
  // #region scrub
  'deny + env scrub': { settings: deny, env: { CLAUDE_CODE_SUBPROCESS_ENV_SCRUB: '1' } },
  // #endregion scrub
};
