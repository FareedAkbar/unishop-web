"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RxCrossCircled } from "react-icons/rx";
import { HiArrowNarrowLeft } from "react-icons/hi";
import { AiOutlineEye } from "react-icons/ai";
import type DataCart from "~/types/book";
import StockStatusTag from "~/components/ui-components/StockStatusTag";
import Button from "~/components/ui-components/Button";
import { useAuthContext } from "~/Context/AuthContext";
import { useToast } from "~/hooks/use-toast";
import dynamic from "next/dynamic";

const Player = dynamic(
  () => import("@lottiefiles/react-lottie-player").then((mod) => mod.Player),
  { ssr: false },
);

const hasHtmlTags = (value: string) => /<\/?[a-z][\s\S]*>/i.test(value);

const sanitizeDetailHtml = (html: string): string => {
  if (typeof window === "undefined") {
    return html
      .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
      .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
      .replace(/\son\w+\s*=\s*(['"]).*?\1/gi, "");
  }

  const doc = new DOMParser().parseFromString(html, "text/html");
  const blockedTags = ["script", "iframe", "object", "embed", "style", "link", "meta"];
  blockedTags.forEach((tag) => {
    doc.querySelectorAll(tag).forEach((el) => el.remove());
  });

  doc.body.querySelectorAll("*").forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (
        name.startsWith("on") ||
        ((name === "href" || name === "src") && val.startsWith("javascript:"))
      ) {
        el.removeAttribute(attr.name);
      }
    });
  });

  return doc.body.innerHTML;
};

const getPlainTextPreview = (value: string): string => {
  if (typeof window !== "undefined" && hasHtmlTags(value)) {
    const doc = new DOMParser().parseFromString(value, "text/html");
    return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
  }
  return value.replace(/<\/?[^>]+(>|$)/g, " ").replace(/\s+/g, " ").trim();
};

const renderItemDetail = (detail: string) => {
  if (hasHtmlTags(detail)) {
    return (
      <div
        className="space-y-2 [&_em]:italic [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-2 [&_p]:text-sm [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:pl-5"
        dangerouslySetInnerHTML={{ __html: sanitizeDetailHtml(detail) }}
      />
    );
  }

  return <div className="whitespace-pre-line">{detail}</div>;
};

const CompareProductsPage = () => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [compareProducts, setCompareProducts] = useState<DataCart[]>([]);
  const [selectedDetailProduct, setSelectedDetailProduct] =
    useState<DataCart | null>(null);
  const router = useRouter();
  const { setProductForDetail, cartItems, addCartItems, removeCartItems } = useAuthContext();
  const { toast } = useToast();

  useEffect(() => {
    const stored = localStorage.getItem("compare-products");
    if (stored) {
      try {
        setCompareProducts(JSON.parse(stored) as DataCart[]);
      } catch (e) {
        console.error(e);
      }
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!selectedDetailProduct) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedDetailProduct(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedDetailProduct]);

  const isItemInCart = (itemId: number) => {
    const newItems: DataCart[] =
      typeof cartItems === "string"
        ? (JSON.parse(cartItems) as DataCart[])
        : cartItems!;
    return newItems?.findIndex(
      (cartItem: DataCart) => cartItem.item_id === itemId,
    ) > -1;
  };

  const removeFromCompare = (itemId: number, title: string) => {
    const updated = compareProducts.filter((p) => p.item_id !== itemId);
    setCompareProducts(updated);
    localStorage.setItem("compare-products", JSON.stringify(updated));
    toast({
      variant: "success",
      title: "Removed",
      description: `${title} has been removed from comparison.`,
    });
  };

  const goToDetail = async (item: DataCart) => {
    await setProductForDetail(item);
    router.push(`/product-details?category=${item.category}`);
  };

  const attributes = [
    { label: "Image", key: "image" },
    { label: "Title", key: "title" },
    { label: "Price", key: "price" },
    { label: "Author", key: "author" },
    { label: "ISBN/SKU", key: "sku" },
    { label: "Language", key: "book_language" },
    { label: "Pages", key: "pages" },
    { label: "Publisher", key: "publisher" },
    { label: "Edition", key: "edition" },
    { label: "Shelf Location", key: "shelf_location" },
    { label: "Stock Status", key: "stock" },
    { label: "Description", key: "description" },
    { label: "Actions", key: "actions" },
  ];

  if (!isLoaded) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
      </div>
    );
  }

  if (compareProducts.length === 0) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-4">
        <Player
          autoplay
          loop
          src="/assets/gifs/emptywishlist.json"
          className="h-64 w-64"
        />
        <h2 className="mt-4 text-xl font-bold text-gray-800 dark:text-white">
          No Products to Compare
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400 max-w-sm">
          Add up to 5 products to your comparison list from the product detail pages to see them compared here.
        </p>
        <button
          onClick={() => router.back()}
          className="mt-6 flex items-center gap-2 rounded-md bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600 transition-colors"
        >
          <HiArrowNarrowLeft size={18} />
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="w-full mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-500 dark:text-gray-400 dark:hover:text-red-500 font-medium transition-colors"
        >
          <HiArrowNarrowLeft size={20} />
          Back
        </button>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white sm:text-3xl">
          Product Comparison ({compareProducts.length}/5)
        </h1>
      </div>

      {/* Comparison Grid/Table Container */}
      <div className="w-full overflow-x-auto rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-sm scrollbar-thin">
        <table className="w-full border-collapse text-left min-w-[600px]">
          <tbody>
            {attributes.map((attr) => (
              <tr
                key={attr.key}
                className="border-b border-gray-100 dark:border-slate-700 last:border-0"
              >
                {/* Attribute Name Column */}
                <td className="sticky left-0 z-30 bg-gray-50 dark:bg-slate-900 p-4 font-bold text-sm text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-slate-700 w-32 sm:w-44 flex-shrink-0">
                  {attr.label}
                </td>

                {/* Product Values Columns */}
                {compareProducts.map((prod) => {
                  const productTitle = prod.book_title ?? prod.item_name ?? "Product";
                  return (
                    <td
                      key={`${prod.item_id}-${attr.key}`}
                      className="p-4 border-r border-gray-100 dark:border-slate-700 last:border-0 align-top max-w-xs text-sm text-gray-600 dark:text-gray-300"
                    >
                      {attr.key === "image" && (
                        <div className="relative flex flex-col items-center gap-4">
                          {/* Close Button to remove column */}
                          <button
                            onClick={() => removeFromCompare(prod.item_id, productTitle)}
                            className="absolute -top-2 -right-2 z-10 text-red-500 hover:text-red-700 bg-white dark:bg-slate-800 rounded-full p-1 shadow transition-colors"
                            aria-label={`Remove ${productTitle} from comparison`}
                          >
                            <RxCrossCircled className="text-xl" />
                          </button>
                          <div
                            onClick={() => goToDetail(prod)}
                            className="cursor-pointer overflow-hidden rounded-md border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 h-32 w-28 relative flex items-center justify-center p-2 hover:scale-[1.02] transition-transform"
                          >
                            {prod?.object_path || (prod?.media && prod?.media.length > 0) ? (
                              <Image
                                src={
                                  prod?.object_path
                                    ? `https://ipos-storage.s3.amazonaws.com/${prod.object_path}`
                                    : `https://ipos-storage.s3.amazonaws.com/${prod.media[0]?.object_path}`
                                }
                                alt={productTitle}
                                fill
                                sizes="(max-width: 120px) 100vw"
                                className="object-contain p-1"
                              />
                            ) : (
                              <>
                                <Image
                                  src="/assets/images/products/img light.png"
                                  alt={productTitle}
                                  fill
                                  sizes="(max-width: 120px) 100vw"
                                  className="object-contain p-1 dark:hidden"
                                />
                                <Image
                                  src="/assets/images/products/img.png"
                                  alt={productTitle}
                                  fill
                                  sizes="(max-width: 120px) 100vw"
                                  className="object-contain p-1 hidden dark:block"
                                />
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {attr.key === "title" && (
                        <span
                          onClick={() => goToDetail(prod)}
                          className="font-semibold text-gray-800 dark:text-white hover:text-red-500 dark:hover:text-red-500 cursor-pointer transition-colors block"
                        >
                          {productTitle}
                        </span>
                      )}

                      {attr.key === "price" && (
                        <span className="font-bold text-red-500 dark:text-red-400">
                          $
                          {prod.variations?.[0]?.items_variable_items_sale_price
                            ? prod.variations[0].items_variable_items_sale_price.toFixed(2)
                            : prod.item_sale_price?.toFixed(2) ?? "0.00"}
                        </span>
                      )}

                      {attr.key === "author" && (
                        <span>
                          {prod.author_first_name || prod.author_last_name
                            ? `${prod.author_first_name ?? ""} ${prod.author_last_name ?? ""}`.trim()
                            : "-"}
                        </span>
                      )}


                      {attr.key === "sku" && (
                        <span>
                          {prod.variations?.[0]?.items_variable_items_sku_number ??
                            prod.SKU ??
                            "-"}
                        </span>
                      )}


                      {attr.key === "book_language" && (
                        <span className="capitalize">{prod.book_language ?? "-"}</span>
                      )}

                      {attr.key === "pages" && (
                        <span>{prod.pages ?? "-"}</span>
                      )}

                      {attr.key === "publisher" && (
                        <span>{prod.publisher?.publisher_name ?? "-"}</span>
                      )}

                      {attr.key === "edition" && (
                        <span>{prod.edition ?? "-"}</span>
                      )}

                      {attr.key === "shelf_location" && (
                        <span>{prod.shelf_location ?? "-"}</span>
                      )}

                      {attr.key === "stock" && (
                        <div className="flex items-center gap-1.5">
                          <StockStatusTag
                            quantity={prod.variations?.[0]?.stock?.quantity ?? prod.stock?.quantity}
                            lowestLevel={prod.variations?.[0]?.stock?.lowest_level ?? prod.stock?.lowest_level}
                            allowSpecialOrder={prod.allow_special_order}
                            size="xs"
                          />
                        </div>
                      )}

                      {attr.key === "description" && (
                        prod.detail && prod.detail.trim().length > 0 ? (
                          <div className="flex w-full max-w-[180px] sm:max-w-[240px] md:max-w-[280px] items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <span className="min-w-0 flex-1 truncate">
                              {getPlainTextPreview(prod.detail)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedDetailProduct(prod)}
                              aria-label={`View full description for ${productTitle}`}
                              title="View full description"
                              className="flex-shrink-0 rounded p-1 text-gray-600 transition-colors hover:bg-gray-100 hover:text-red-500 dark:text-gray-300 dark:hover:bg-slate-800 dark:hover:text-red-400"
                            >
                              <AiOutlineEye className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            No description available.
                          </span>
                        )
                      )}

                      {attr.key === "actions" && (
                        <div className="flex flex-col gap-2">
                          {(prod.variations?.[0]?.items_variable_items_sale_price ??
                            (prod.item_sale_price &&
                              ((prod.stock?.quantity && prod.stock?.quantity > 0) ||
                                prod.allow_special_order === 1))) ? (
                            !isItemInCart(prod.item_id) ? (
                              <Button
                                title="Add to Cart"
                                className="w-full text-xs py-1.5"
                                onClick={async () => {
                                  if (prod.variations?.[0]) {
                                    await setProductForDetail(prod);
                                    router.push(`/product-details`);
                                  } else {
                                    await addCartItems(prod);
                                    toast({
                                      variant: "success",
                                      title: "Added to Cart",
                                      description: `${prod.book_title ?? prod.item_name} has been added to your cart.`,
                                    });
                                  }
                                }}
                              />
                            ) : (
                              <Button
                                title="Remove from Cart"
                                variant="secondary"
                                className="w-full text-xs py-1.5"
                                onClick={async () => {
                                  await removeCartItems(prod);
                                  toast({
                                    variant: "destructive",
                                    title: "Removed from Cart",
                                    description: `${prod.book_title ?? prod.item_name} has been removed from your cart.`,
                                  });
                                }}
                              />
                            )
                          ) : (
                            <span className="text-xs text-red-500 font-semibold">Out of Stock</span>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedDetailProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setSelectedDetailProduct(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-detail-modal-title"
        >
          <div
            className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:max-w-xl md:max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-gray-200 px-4 py-3 dark:border-slate-700 sm:px-6 sm:py-4">
              <h2
                id="compare-detail-modal-title"
                className="text-base font-bold text-gray-900 dark:text-white sm:text-lg"
              >
                {selectedDetailProduct.book_title ??
                  selectedDetailProduct.item_name ??
                  "Product Details"}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedDetailProduct(null)}
                aria-label="Close description modal"
                className="flex-shrink-0 rounded-full p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-red-500 dark:text-gray-400 dark:hover:bg-slate-800 dark:hover:text-red-400"
              >
                <RxCrossCircled className="text-2xl" />
              </button>
            </div>
            <div className="overflow-y-auto px-4 py-4 text-sm leading-relaxed text-gray-700 dark:text-gray-300 sm:px-6 sm:py-5">
              {selectedDetailProduct.detail
                ? renderItemDetail(selectedDetailProduct.detail)
                : "No description available."}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompareProductsPage;
