import { Prisma } from '@prisma/client';

export function toDecimal(value: string | number | Prisma.Decimal): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function calculateTotalPrice(
  unitPrice: string | number | Prisma.Decimal,
  tickets: number,
): Prisma.Decimal {
  return toDecimal(unitPrice).mul(tickets).toDecimalPlaces(2);
}

export function formatMoney(value: string | number | Prisma.Decimal): string {
  return toDecimal(value).toFixed(2);
}
