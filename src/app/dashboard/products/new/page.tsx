import ProductForm from "@/components/ProductForm";
import { requireUser } from "@/lib/auth";
import { storageDriver } from "@/lib/storage";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const user = await requireUser();
  return (
    <>
      <h1>New product</h1>
      <ProductForm directUploadUserId={storageDriver() === "blob" ? user.id : null} />
    </>
  );
}
