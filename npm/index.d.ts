export type ClassValue = ClassValue[] | Record<string, any> | string | number | bigint | boolean | null | undefined

/**
 * Joins class names (strings, arrays, objects with conditions, falsy values) and drops the Tailwind CSS
 * classes that later ones override. Replaces `twMerge(clsx(...))`.
 *
 * @example cn('px-2 py-1', active && 'bg-blue-500', 'p-4') // 'bg-blue-500 p-4'
 */
export function cn(...inputs: ClassValue[]): string
