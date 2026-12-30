import {
  Bike, BookOpen, Brush, Camera, Code, Coffee, Droplets, Dumbbell, Flower2, Footprints, Heart, House, Languages, MessagesSquare,
  Moon, Music, Palette, Pencil, Phone, Plane, Scissors, Sprout, Sun, Target, Utensils, Wallet, type LucideIcon,
} from 'lucide-react'
import { categoryOf } from '../domain/categories'
import type { Habit } from '../domain/types'

export const ICONS: Record<string, LucideIcon> = {
  sprout: Sprout, book: BookOpen, moon: Moon, languages: Languages, chat: MessagesSquare, target: Target, pencil: Pencil,
  code: Code, dumbbell: Dumbbell, walk: Footprints, bike: Bike, flower: Flower2, scissors: Scissors, water: Droplets, food: Utensils,
  sun: Sun, heart: Heart, coffee: Coffee, phone: Phone, home: House, plane: Plane, music: Music, palette: Palette, brush: Brush,
  camera: Camera, wallet: Wallet,
}

export const Glyph = ({ name }: { name: string }) => {
  const Shape = ICONS[name] ?? Sprout
  return <Shape strokeWidth={2} aria-hidden="true" />
}

export const HabitIcon = ({ habit }: { habit: Habit }) => (
  <span className={`tile g-${categoryOf(habit)}`}>
    <Glyph name={habit.icon} />
  </span>
)
