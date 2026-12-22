import { ProductRepository } from "../../domain/product/ProductRepository";
import { ProductCache } from "./ProductCache";
import { CachedResult, ProductOutput, toProductOutput } from "./ProductOutput";

export interface ProductListQuery {
  q?: string;
  page: number;
  pageSize: number;
}

export interface ProductPage {
  items: ProductOutput[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export class ListProductsUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly cache: ProductCache
  ) {}

  async execute(): Promise<CachedResult<ProductOutput[]>>;
  async execute(query: ProductListQuery): Promise<CachedResult<ProductPage>>;
  async execute(
    query?: ProductListQuery
  ): Promise<CachedResult<ProductOutput[] | ProductPage>> {
    const listed = await this.loadList();
    if (!query) {
      return listed;
    }

    const term = query.q?.trim().toLowerCase() ?? "";
    const filtered = term
      ? listed.data.filter(
          (product) =>
            product.name.toLowerCase().includes(term) ||
            product.description.toLowerCase().includes(term)
        )
      : listed.data;
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
    const start = (query.page - 1) * query.pageSize;

    return {
      data: {
        items: filtered.slice(start, start + query.pageSize),
        page: query.page,
        pageSize: query.pageSize,
        total,
        totalPages,
      },
      source: listed.source,
    };
  }

  private async loadList(): Promise<CachedResult<ProductOutput[]>> {
    const cached = await this.cache.getList();
    if (cached) {
      return { data: cached, source: "cache" };
    }

    const products = await this.products.findAll();
    const output = products.map(toProductOutput);
    await this.cache.setList(output);

    return { data: output, source: "database" };
  }
}
