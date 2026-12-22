import { database } from "@/environment";

export interface ListedCategory {
  id: string;
  name: string;
  onSaleCount: number;
}

export async function listCategories(): Promise<ListedCategory[]> {
  const db = database();
  const categories = await db.category.findMany({
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      _count: {
        select: {
          products: { where: { onSale: true, variants: { some: { onSale: true } } } },
        },
      },
    },
  });
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    onSaleCount: category._count.products,
  }));
}

export async function categoryById(categoryId: string): Promise<ListedCategory | null> {
  const db = database();
  const category = await db.category.findUnique({
    where: { id: categoryId },
    select: {
      id: true,
      name: true,
      _count: {
        select: {
          products: { where: { onSale: true, variants: { some: { onSale: true } } } },
        },
      },
    },
  });
  if (category === null) {
    return null;
  }
  return {
    id: category.id,
    name: category.name,
    onSaleCount: category._count.products,
  };
}
