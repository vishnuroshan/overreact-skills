export interface CodeLine {
  text: string
  /** True for a line the rule makes unnecessary. */
  isOverreaction?: boolean
}

export const CODE_BEFORE: readonly CodeLine[] = [
  { text: 'function Welcome({ user }: WelcomeProps) {' },
  { text: '  try {', isOverreaction: true },
  { text: "    const name = user?.profile?.name ?? 'Guest'", isOverreaction: true },
  { text: '    return <h1>Hello, {name}</h1>' },
  { text: '  } catch (error) {', isOverreaction: true },
  { text: '    console.error(error)', isOverreaction: true },
  { text: '    return null', isOverreaction: true },
  { text: '  }', isOverreaction: true },
  { text: '}' },
]

export const CODE_AFTER: readonly CodeLine[] = [
  { text: 'function Welcome({ user }: WelcomeProps) {' },
  { text: '  return <h1>Hello, {user.profile.name}</h1>' },
  { text: '}' },
]
