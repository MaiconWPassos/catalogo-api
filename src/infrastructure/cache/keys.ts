export const cacheKeys = {
  product: (id: number) => `product:${id}`,
  productList: "products:list",
  authSession: (jti: string) => `auth:session:${jti}`,
};
