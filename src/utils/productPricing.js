export function getProductDiscount(product) {
  const salePrice = Number(product?.salePrice)
  const originalPrice = Number(product?.originalPrice ?? product?.price)
  const discountPercent = Number(product?.discountPercent)

  if (
    !Number.isFinite(salePrice) ||
    !Number.isFinite(originalPrice) ||
    !Number.isFinite(discountPercent) ||
    salePrice < 0 ||
    salePrice >= originalPrice ||
    originalPrice <= 0 ||
    discountPercent <= 0
  ) {
    return null
  }

  return {
    salePrice,
    originalPrice,
    discountPercent: Math.round(discountPercent),
    savings: originalPrice - salePrice,
  }
}
