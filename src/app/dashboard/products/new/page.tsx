import ProductForm from "@/components/ProductForm";

export const metadata = { title: "New product" };

export default function NewProduct() {
  return (
    <>
      <h1>New product</h1>
      <ProductForm />
    </>
  );
}
