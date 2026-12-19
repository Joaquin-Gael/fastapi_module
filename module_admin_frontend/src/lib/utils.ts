import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Une clases de Tailwind resolviendo conflictos (mismo helper que la docs). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
