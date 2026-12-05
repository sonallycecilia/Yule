import { Link } from 'react-router'
import type { Entry } from '../api/types.ts'
import { phaseKey } from '../lib/codes.ts'
import { shortDate } from '../lib/format.ts'
import { PHASE_SHORT } from '../lib/lunar.ts'
import Card from './Card.tsx'
import Tag from './Tag.tsx'

/** “3 dez · Minguante em Escorpião” */
export const entryMeta = (e: Entry) =>
  `${shortDate(new Date(e.entryDate))} · ${PHASE_SHORT[phaseKey(e.moon.phase)]} em ${e.moon.signName}`

/** Card de uma entrada, que leva à página da entrada. */
export default function EntryCard({ entry }: { entry: Entry }) {
  return (
    <Link to={`/diario/${entry.id}`} className="group">
      <Card as="article" className="flex h-full flex-col gap-2 transition-colors group-hover:bg-ametista-suave">
        <p className="rotulo">{entryMeta(entry)}</p>
        <h3 className="font-serif text-subtitulo text-luar">{entry.title}</h3>
        {entry.content && <p className="line-clamp-3 text-corpo-pequeno text-nevoa">{entry.content}</p>}
        {entry.tags.length > 0 && (
          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            {entry.tags.map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
          </div>
        )}
      </Card>
    </Link>
  )
}
