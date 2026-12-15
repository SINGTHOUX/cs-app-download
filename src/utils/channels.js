// ช่องทางการปล่อยแอป: Production (ใช้งานจริง) และ UAT (ทดสอบ)
export const CHANNELS = [
  {
    id: 'production',
    label: 'Production',
    summary: 'Live version for customer work',
  },
  {
    id: 'uat',
    label: 'UAT',
    summary: 'Test build before release',
  },
]

export const DEFAULT_CHANNEL = 'production'

export function isChannel(id) {
  return CHANNELS.some((c) => c.id === id)
}

export function getChannel(id) {
  return CHANNELS.find((c) => c.id === id) ?? CHANNELS[0]
}
