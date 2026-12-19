import { createClient } from '@/lib/supabase/server'
import { formatDate } from '@/lib/format'
import { Section } from '@/components/ui/misc'
import { AdminNoteForm } from './admin-actions'

export async function AdminNotes({ entity, entityId }: { entity: string; entityId: string }) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('admin_notes')
    .select('id, note, created_at, profiles(full_name)')
    .eq('entity', entity)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: false })
    .limit(50)
  const notes = (data ?? []) as unknown as { id: number; note: string; created_at: string; profiles: { full_name: string } | null }[]
  return (
    <Section title="Internal notes" description="Visible to staff only.">
      <AdminNoteForm entity={entity} entityId={entityId} />
      {notes.length > 0 && (
        <ul className="mt-4 space-y-3">
          {notes.map((n) => (
            <li key={n.id} className="rounded-xl bg-sand/40 p-3 text-sm">
              <p className="whitespace-pre-line">{n.note}</p>
              <p className="mt-1 text-xs text-muted">{n.profiles?.full_name ?? 'Staff'} · {formatDate(n.created_at, true)}</p>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
