/** "7٬500 جنيه مصري / شهريًا" */
export const priceText = (price) => `${Number(price.amount).toLocaleString('ar-EG')} ${price.currency}${price.period ? ` / ${price.period}` : ''}`;
