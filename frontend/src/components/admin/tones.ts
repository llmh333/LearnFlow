/** One colour per subject, the same on its card and its chart. */
export const TONES = {
  revenue: {
    tile: 'bg-green-100 text-green-700 dark:bg-green-400/15 dark:text-green-300',
    mark: 'text-green-600 dark:text-green-500',
  },
  pro: {
    tile: 'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
    mark: 'text-amber-600 dark:text-amber-500',
  },
  users: {
    tile: 'bg-blue-100 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300',
    mark: 'text-blue-600 dark:text-blue-500',
  },
  study: {
    tile: 'bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300',
    mark: 'text-violet-600 dark:text-violet-500',
  },
}

export type Tone = keyof typeof TONES
