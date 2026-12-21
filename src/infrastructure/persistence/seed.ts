import { ScryptPasswordHasher } from "../auth/ScryptPasswordHasher";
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

export const DEFAULT_ADMIN = {
  login: "admin",
  username: "Administrador",
  password: "admin123",
};

export async function seedAdminUser(): Promise<void> {
  const count = await prisma.adminUser.count();

  if (count === 0) {
    const hasher = new ScryptPasswordHasher();
    await prisma.adminUser.create({
      data: {
        login: DEFAULT_ADMIN.login,
        username: DEFAULT_ADMIN.username,
        password: await hasher.hash(DEFAULT_ADMIN.password),
      },
    });
  }
}

export async function seedProducts(): Promise<void> {
  const count = await prisma.product.count();

  if (count === 0) {
    await prisma.product.createMany({
      data: DEFAULT_PRODUCTS,
    });
  }
}

export async function seedDatabase(): Promise<void> {
  await seedAdminUser();
  await seedProducts();
}
