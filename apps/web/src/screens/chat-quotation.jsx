import { useEffect, useRef, useState } from 'react'
import { Button, Input } from '../ui.jsx'
import { authService } from '../services/authService.js'
import { useNav } from '../nav.jsx'

export function ChatQuotation({ rfqId, vendorId, vendor, conversationId, onClose }) {
  const nav = useNav()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [version, setVersion] = useState(0)
  const [amount, setAmount] = useState('')
  const [scope, setScope] = useState('')
  const [description, setDescription] = useState('')
  const [quantity, setQuantity] = useState('1')
  const quoteSaved = useRef(false)
  useEffect(() => {
    let active = true
    setData(null); setError('')
    authService.listRfqQuotes(rfqId).then(result => {
      if (!active) return
      if (!result.ok) setError(result.message || 'Could not load this request.')
      else setData(result)
    }).catch(() => { if (active) setError('Could not load this request.') })
    return () => { active = false }
  }, [rfqId, version])
  const submit = async () => {
    if (busy || !data) return
    const price = Number(amount)
    const qty = Number(quantity)
    if (!amount.trim() || !Number.isFinite(price) || price < 0 || !Number.isSafeInteger(Math.round(price * 100)) || !/^\d+(\.\d{1,2})?$/.test(amount.trim()) || (data.rfq.kind === 'goods' && (!description.trim() || !Number.isSafeInteger(qty) || qty < 1 || !Number.isSafeInteger(Math.round(price * 100) * qty)))) {
      setError('Enter a valid price and, for goods, an item and whole quantity.'); return
    }
    const unit = Math.round(price * 100)
    const body = { currency: 'INR', totalMinor: data.rfq.kind === 'goods' ? unit * qty : unit, ...(scope.trim() && { scope: scope.trim() }), ...(data.rfq.kind === 'goods' && { lines: [{ description: description.trim(), quantity: qty, unitPriceMinor: unit, lineTotalMinor: unit * qty }] }) }
    setBusy(true); setError('')
    try {
      if (!quoteSaved.current) {
        const result = await authService.submitQuote(rfqId, { vendorId, ...body })
        if (!result.ok) {
          setError(result.message || 'Could not send the quotation.')
          return
        }
        quoteSaved.current = true
      }
      const message = await authService.sendConversationMessage(conversationId, `Quotation submitted\nRequest ID: ${rfqId}`)
      if (!message.ok) {
        setError('The quotation was saved. Retry to add it to this conversation.')
        return
      }
      setVersion(value => value + 1)
    } catch { setError('Could not send the quotation. Check the request before retrying.') }
    finally { setBusy(false) }
  }
  const accept = async quote => {
    if (busy || !window.confirm('Accept this quotation? The agreed terms will be recorded.')) return
    setBusy(true); setError('')
    try {
      const result = await authService.acceptQuote(rfqId, quote.id)
      if (!result.ok) setError(result.message || 'Could not accept the quotation.')
      else setVersion(value => value + 1)
    } catch { setError('Could not accept the quotation. Check its status before retrying.') }
    finally { setBusy(false) }
  }
  return <section className="vv-chat-quotation" aria-label="Quotation request">
    <div className="vv-chat-quotation-head"><h2>{data?.rfq?.requirements?.title || 'Quotation request'}</h2><button type="button" onClick={onClose} aria-label="Close quotation">×</button></div>
    {error && <p role="alert">{error}</p>}
    {!data && !error && <p>Loading request…</p>}
    {data && <>
      <p>{data.rfq.requirements?.scope || data.rfq.requirements?.description}</p>
      <p>Status: {data.rfq.state}</p>
      {data.quotes.map(quote => <div className="vv-chat-quotation-card" key={quote.id}><strong>{quote.currency} {(quote.totalMinor / 100).toFixed(2)}</strong><p>{quote.scope || 'Scope not provided'}</p><p>Status: {quote.state}</p>{!vendor && data.rfq.state === 'open' && quote.state === 'submitted' && <Button size="sm" disabled={busy} onClick={() => accept(quote)}>Accept quotation</Button>}</div>)}
      {vendor && data.rfq.state === 'open' && !data.quotes.length && !data.rfq.requirements?.listingId && <div className="vv-chat-quotation-form">
        {data.rfq.kind === 'goods' && <><Input label="Item description" value={description} onChange={event => setDescription(event.target.value)} /><Input label="Quantity" type="number" min="1" value={quantity} onChange={event => setQuantity(event.target.value)} /></>}
        <Input label={data.rfq.kind === 'goods' ? 'Unit price (INR)' : 'Total price (INR)'} inputMode="decimal" value={amount} onChange={event => setAmount(event.target.value)} />
        <Input label="Scope and terms" textarea value={scope} onChange={event => setScope(event.target.value)} />
        <Button size="sm" disabled={busy || !vendorId} onClick={submit}>{busy ? 'Sending…' : 'Send quotation'}</Button>
      </div>}
      {vendor && data.rfq.requirements?.listingId && !data.quotes.length && <><p>Choose an available time slot for this listing when sending your quotation.</p><Button size="sm" onClick={() => nav.go('v_rfq', { id: rfqId })}>Open request details</Button></>}
    </>}
  </section>
}
