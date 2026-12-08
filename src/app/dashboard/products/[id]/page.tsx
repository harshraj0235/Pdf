import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import ProductForm from "@/components/ProductForm";
import { storageDriver } from "@/lib/storage";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const product = await db.product.findFirst({ where: { id, sellerId: user.id } });
  if (!product) notFound();
  return (
    <>
      <h1>Edit product</h1>
      <ProductForm product={product} directUploadUserId={storageDriver() === "blob" ? user.id : null} />
    </>
  );
}
