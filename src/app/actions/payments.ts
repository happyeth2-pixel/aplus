'use server'

import crypto from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireRole } from '@/lib/auth'
import { getSettings } from '@/lib/settings'
import { optStr, str } from '@/lib/format'
import { SITE_URL } from '@/lib/env'
import { chapaInitialize, chapaPhone, isChapaConfigured } from '@/lib/chapa'
import type { ActionState, Profile } from '@/lib/types'

type Supabase = Awaited<ReturnType<typeof createClient>>
type Due = { amount: number; purpose: string; invoiceId: string | null; label: string } | { error: string }

/**
 * What the user owes for this item. Always computed on the server from
 * settings or the invoice — never taken from the form.
 */
async function amountDue(profile: Profile, supabase: Supabase, form: FormData): Promise<Due> {
  const { registration } = await getSettings()
  const purpose = str(form, 'purpose')
  const invoiceId = str(form, 'invoice_id') || null

  if (invoiceId) {
    if (profile.role !== 'parent') return { error: 'Only the family can pay this invoice.' }
    // parent_invoices only returns the caller's own invoices.
    const { data: inv } = await supabase.from('parent_invoices').select('id, reference, kind, total, paid_amount, status').eq('id', invoiceId).maybeSingle()
    if (!inv || inv.status !== 'issued') return { error: 'This invoice is not open for payment.' }
    const { data: pending } = await supabase.from('payments').select('id').eq('invoice_id', invoiceId).eq('status', 'pending')
    if (pending?.length) return { error: 'You already submitted a payment for this invoice. It is being verified by our office.' }
    const amount = Math.round((Number(inv.total) - Number(inv.paid_amount)) * 100) / 100
    if (!(amount > 0)) return { error: 'Nothing is due on this invoice.' }
    return { amount, purpose: inv.kind === 'placement_fee' ? 'placement_fee' : 'tuition', invoiceId, label: `Invoice ${inv.reference}` }
  }

  let amount = 0
  if (purpose === 'tutor_registration' && profile.role === 'tutor' && registration.tutor_fee_enabled) amount = registration.tutor_fee_amount
  else if (purpose === 'parent_registration' && profile.role === 'parent' && registration.parent_fee_enabled) amount = registration.parent_fee_amount
  if (!(amount > 0)) return { error: 'No payment is due for this item.' }

  const { data: existing } = await supabase.from('payments').select('id').eq('payer_id', profile.id).eq('purpose', purpose).in('status', ['pending', 'approved'])
  if (existing?.length) return { error: 'You already submitted this payment. It is being verified by our office.' }
  return { amount, purpose, invoiceId: null, label: 'Registration fee' }
}

/**
 * A user reports a manual payment (bank transfer, mobile money, cash).
 * The payment always starts as "pending" until an admin verifies it.
 */
export async function submitPayment(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await requireRole(['tutor', 'parent'])
  const supabase = await createClient()
  const due = await amountDue(profile, supabase, form)
  if ('error' in due) return { error: due.error }

  const { data: method } = await supabase.from('payment_methods').select('*').eq('id', Number(str(form, 'method_id'))).eq('is_active', true).eq('kind', 'manual').maybeSingle()
  if (!method) return { error: 'Choose a payment method.', fieldErrors: { method_id: 'Required' } }

  const txRef = optStr(form, 'transaction_ref')?.slice(0, 80) ?? null
  const proofPath = optStr(form, 'proof_path')
  const fieldErrors: Record<string, string> = {}
  if (method.requires_reference && !txRef) fieldErrors.transaction_ref = 'Enter the transaction / reference number'
  if (method.requires_proof && !proofPath) fieldErrors.proof = 'Upload a screenshot or photo of the receipt'
  if (proofPath && (!proofPath.startsWith(`${profile.id}/`) || proofPath.includes('..'))) fieldErrors.proof = 'Invalid file'
  if (Object.keys(fieldErrors).length) return { error: 'Please complete the highlighted fields.', fieldErrors }

  const { error } = await supabase.from('payments').insert({
    payer_id: profile.id,
    created_by: profile.id,
    purpose: due.purpose,
    amount: due.amount,
    invoice_id: due.invoiceId,
    method_id: method.id,
    transaction_ref: txRef,
    proof_path: proofPath,
    payer_note: optStr(form, 'payer_note')?.slice(0, 500) ?? null,
  })
  if (error) {
    if (error.code === '23505') return { error: 'This transaction reference was already used.', fieldErrors: { transaction_ref: 'Already used' } }
    console.error('submitPayment', error.message)
    return { error: 'Could not submit payment.' }
  }
  revalidatePath('/', 'layout')
  return { ok: true, message: 'Payment submitted. Our office will verify it and notify you.' }
}

/**
 * Starts an online payment and sends the user to the gateway's checkout.
 * Nothing is marked paid here: the payment is recorded only after the
 * server verifies the transaction with the gateway (lib/chapa).
 */
export async function startOnlinePayment(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await requireRole(['tutor', 'parent'])
  if (!isChapaConfigured()) return { error: 'Online payment is not available. Please use another payment method.' }
  const supabase = await createClient()
  const due = await amountDue(profile, supabase, form)
  if ('error' in due) return { error: due.error }
  const { data: method } = await supabase.from('payment_methods').select('id').eq('id', Number(str(form, 'method_id'))).eq('is_active', true).eq('kind', 'online').maybeSingle()
  if (!method) return { error: 'Online payment is not available. Please use another payment method.' }

  const { site } = await getSettings()
  const txRef = `APT-${crypto.randomUUID()}`
  const admin = createAdminClient()
  const { error } = await admin.from('online_checkouts').insert({
    tx_ref: txRef,
    payer_id: profile.id,
    purpose: due.purpose,
    invoice_id: due.invoiceId,
    method_id: method.id,
    amount: due.amount,
  })
  if (error) {
    console.error('online checkout insert', error.message)
    return { error: 'Could not start the payment. Please try again.' }
  }
  const [firstName, ...rest] = profile.full_name.split(' ')
  const res = await chapaInitialize({
    txRef,
    amount: due.amount,
    firstName,
    lastName: rest.join(' '),
    phone: chapaPhone(profile.phone),
    callbackUrl: `${SITE_URL}/api/payments/chapa`,
    returnUrl: `${SITE_URL}/pay/return?tx=${encodeURIComponent(txRef)}`,
    title: site.name,
    description: due.label,
  })
  if ('error' in res) {
    await admin.from('online_checkouts').update({ status: 'failed' }).eq('tx_ref', txRef)
    return { error: res.error }
  }
  redirect(res.checkoutUrl)
}
