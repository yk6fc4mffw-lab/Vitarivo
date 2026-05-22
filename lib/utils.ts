import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
export const isoDate = (date = new Date()) => date.toISOString().slice(0, 10);
export const toDate = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`);
export const percent = (value: number, goal: number) => (goal ? Math.min(100, Math.round((value / goal) * 100)) : 0);
export const sum = <T,>(items: T[], picker: (item: T) => number) => items.reduce((total, item) => total + picker(item), 0);
export const fmt = (value: number, suffix = "") => `${new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value)}${suffix}`;
