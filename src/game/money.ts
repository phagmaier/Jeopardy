export const money = (amount: number) =>
  `${amount < 0 ? '−' : ''}$${Math.abs(amount).toLocaleString('en-US')}`

export const moneyChange = (amount: number) => `${amount > 0 ? '+' : ''}${money(amount)}`
