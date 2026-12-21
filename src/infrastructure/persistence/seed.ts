import { prisma } from "./prisma";

const DEFAULT_PRODUCTS = [
  {
    name: "Teclado mecânico",
    description: "Switch marrom, layout ABNT2",
    price: 349.9,
  },
  {
    name: "Mouse sem fio",
    description: "Sensor óptico e bateria recarregável",
    price: 129.9,
  },
  {
    name: 'Monitor 27"',
    description: "IPS 144Hz com ajuste de altura",
    price: 1499,
  },
];

export async function seedProducts(): Promise<void> {
  const count = await prisma.product.count();

  if (count === 0) {
    await prisma.product.createMany({
      data: DEFAULT_PRODUCTS,
    });
  }
}
