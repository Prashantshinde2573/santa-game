import wishlistJson from './wishlist.json';

/**
 * Loads the wishlist configuration from wishlist.json.
 * Optional URL query params (?name=...&g1=...&g2=...&g3=...) let HR/teams
 * personalize the booth per employee without rebuilding if desired.
 */
export function getWishlistConfig() {
  const baseGifts = Array.isArray(wishlistJson.gifts) ? wishlistJson.gifts.slice(0, 3) : [];
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;

  const employeeName = params?.get('name')?.trim() || wishlistJson.employeeName || 'Employee Name';
  const deliveryAddress = wishlistJson.deliveryAddress || '';
  const mobile = wishlistJson.mobile || '';

  const gifts = baseGifts.map((gift, index) => {
    const customName = params?.get(`g${index + 1}`)?.trim();
    const customDesc = params?.get(`d${index + 1}`)?.trim();
    const customLink = params?.get(`l${index + 1}`)?.trim();

    return {
      id: index,
      name: customName || gift.name || `Gift ${index + 1}`,
      description: customDesc || gift.description || 'Christmas wishlist surprise',
      image: gift.image || `/assets/gift-${index + 1}.svg`,
      link: customLink ?? gift.link ?? '',
    };
  });

  while (gifts.length < 3) {
    const idx = gifts.length;
    gifts.push({
      id: idx,
      name: `Gift ${idx + 1}`,
      description: 'Christmas wishlist surprise',
      image: `/assets/gift-${idx + 1}.svg`,
      link: '',
    });
  }

  return { employeeName, deliveryAddress, mobile, gifts };
}
