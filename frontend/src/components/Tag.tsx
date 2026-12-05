import type { ReactNode } from 'react'

export default function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-sm bg-ametista-suave px-2 py-0.5 text-rotulo font-normal leading-5 text-luar">{children}</span>
}
