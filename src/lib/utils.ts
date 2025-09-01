
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(value: number | string | undefined | null, allowDecimal: boolean = false): string {
  if (value === undefined || value === null) return '';
  let stringValue = String(value).replace(/[^0-9.]/g, '');
  
  if (!allowDecimal) {
    stringValue = stringValue.split('.')[0];
  }
  
  // Handle cases where user types "," instead of "."
  stringValue = stringValue.replace(/,/g, '.');

  const parts = stringValue.split('.');
  const integerPart = parts[0];
  const decimalPart = parts[1];

  const formattedIntegerPart = new Intl.NumberFormat('id-ID').format(Number(integerPart));

  if (allowDecimal) {
      if (decimalPart !== undefined) {
          return `${formattedIntegerPart},${decimalPart}`;
      }
      return formattedIntegerPart;
  }
  
  return formattedIntegerPart;
}

export function parseFormattedNumber(value: string | undefined | null): number {
  if (!value) return 0;
  // Remove thousand separators (dots in 'id-ID' locale) and then replace comma decimal separator with a dot.
  return Number(String(value).replace(/\./g, '').replace(',', '.'));
}
