export const PACKAGE_MANAGERS = ['npm', 'pnpm', 'yarn', 'bun'] as const

export type PackageManager = (typeof PACKAGE_MANAGERS)[number]

export const INSTALL_COMMANDS = {
  npm: 'npx overreact-skills',
  pnpm: 'pnpm dlx overreact-skills',
  yarn: 'yarn dlx overreact-skills',
  bun: 'bunx overreact-skills',
} as const satisfies Record<PackageManager, string>

export const PLUGIN_COMMANDS = [
  'claude plugin marketplace add vishnuroshan/overreact-skills',
  'claude plugin install overreact@vishnuroshan',
] as const
