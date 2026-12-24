export type DeviceStatus = { presence: 'none' | 'lost' | 'connected'; hasBet: boolean; isAnswerDone: boolean }

export type OnlineGame = { devices: DeviceStatus[]; showEntry: () => void }

const PRESENCE_LABELS = { none: 'On paper', lost: 'Disconnected' }

export const betLabel = ({ presence, hasBet }: DeviceStatus) => {
  if (hasBet) return 'Bet placed'
  return presence === 'connected' ? 'Choosing a bet' : PRESENCE_LABELS[presence]
}

export const answerLabel = ({ presence, isAnswerDone }: DeviceStatus) => {
  if (isAnswerDone) return 'Finished'
  return presence === 'connected' ? 'Not finished' : PRESENCE_LABELS[presence]
}
