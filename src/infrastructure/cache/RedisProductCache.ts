import { ProductCache } from "../../application/product/ProductCache";
import { ProductOutput } from "../../application/product/ProductOutput";
import { cacheKeys } from "./keys";
import { redis } from "./redis";

export class RedisProductCache implements ProductCache {
  constructor(private readonly ttlSeconds: number) {}

  async getList(): Promise<ProductOutput[] | null> {
    return this.read<ProductOutput[]>(cacheKeys.productList);
  }

  async setList(products: ProductOutput[]): Promise<void> {
    await this.write(cacheKeys.productList, products);
  }

  async getById(id: number): Promise<ProductOutput | null> {
    return this.read<ProductOutput>(cacheKeys.product(id));
  }

  async setById(product: ProductOutput): Promise<void> {
    await this.write(cacheKeys.product(product.id), product);
  }

  async invalidate(id?: number): Promise<void> {
    const keys = [cacheKeys.productList];
    if (id !== undefined) {
      keys.push(cacheKeys.product(id));
    }
    await redis.del(keys);
  }

  private async read<T>(key: string): Promise<T | null> {
    const cached = await redis.get(key);
    if (!cached) {
      return null;
    }
    return JSON.parse(cached) as T;
  }

  private async write(key: string, value: unknown): Promise<void> {
    await redis.set(key, JSON.stringify(value), {
      EX: this.ttlSeconds,
    });
  }
}
