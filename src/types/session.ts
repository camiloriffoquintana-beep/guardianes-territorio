export interface FacilitatorSession {
  id: string
  code: string
  name: string
  facilitatorId: string
  organizationId?: string | null
  createdAt: string
  expiresAt: string
  isActive: boolean
  participantCount: number
}

export interface ActiveSession {
  id: string
  code: string
  name: string
  expiresAt: string
}
