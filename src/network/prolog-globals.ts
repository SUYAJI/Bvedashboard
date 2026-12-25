// Tau Prolog's source assigns a few names without declaring them, which a module does not allow.
// Declaring them on the global object first lets it load. This file is imported before it.
const UNDECLARED = [
  'tau_file_system',
  'tau_user_input',
  'tau_user_output',
  'tau_user_error',
  'nodejs_file_system',
  'nodejs_user_input',
  'nodejs_user_output',
  'nodejs_user_error',
];

for (const name of UNDECLARED) if (!(name in globalThis)) Object.assign(globalThis, { [name]: undefined });

// Outside Node it also reads `window` once, for its global scope. A worker has none, so it is given
// the worker's own scope under that name.
if (typeof window === 'undefined' && typeof process === 'undefined')
  Object.assign(globalThis, { window: globalThis });
