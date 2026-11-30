import { useEffect, useRef, useState } from 'react'
import { Bot, LoaderCircle, MessageCircle, Send, UserRound, X } from 'lucide-react'
import { Chat_API } from '../utils/constant'
import { Input } from './ui/input'
import { Button } from './ui/button'

const SUGGESTIONS = ['How do I book a bus?', 'Can I cancel a ticket?', 'How can I track my bus?']

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([
    { type: 'bot', text: 'Hello, I’m TripTix Assistant. What can I help you with?' },
  ])
  const chatRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages, loading])

  useEffect(() => {
    if (isOpen) inputRef.current?.focus()
  }, [isOpen])

  const handleAsk = async (event, suggestion) => {
    event?.preventDefault()
    if (loading) return
    const text = (suggestion || message).trim()
    if (!text) return

    setMessage('')
    setMessages((current) => [...current, { type: 'user', text }])
    setLoading(true)

    try {
      const response = await fetch(Chat_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ message: text }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok || data.success === false) {
        throw new Error(data.message || 'The assistant is unavailable right now. Please try again.')
      }
      if (!data.reply) throw new Error('The assistant returned an empty reply. Please try again.')
      setMessages((current) => [...current, { type: 'bot', text: data.reply }])
    } catch (error) {
      const detail = error instanceof TypeError
        ? 'Could not reach TripTix. Check that the server is running and try again.'
        : error.message || 'Something went wrong. Please try again.'
      setMessages((current) => [...current, { type: 'bot', text: detail, error: true }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="chat-widget-root fixed bottom-5 right-5 z-50">
      {isOpen ? (
        <section className="chat-panel" role="dialog" aria-modal="false" aria-label="TripTix Assistant">
          <header className="chat-header">
            <span className="chat-header-icon"><Bot size={18} aria-hidden="true" /></span>
            <div className="chat-header-copy">
              <strong>TripTix Assistant</strong>
              <span>Travel help, when you need it</span>
            </div>
            <Button type="button" variant="ghost" size="icon" className="chat-close" onClick={() => setIsOpen(false)} aria-label="Close chat">
              <X size={18} aria-hidden="true" />
            </Button>
          </header>

          <div className="chat-messages" ref={chatRef} aria-live="polite" aria-relevant="additions text">
            {messages.map((item, index) => (
              <div key={`${item.type}-${index}`} className={`chat-message-row ${item.type === 'user' ? 'is-user' : ''}`}>
                <span className={`chat-avatar ${item.type === 'user' ? 'is-user' : ''}`} aria-hidden="true">
                  {item.type === 'user' ? <UserRound size={15} /> : <Bot size={15} />}
                </span>
                <p className={`chat-message ${item.type === 'user' ? 'is-user' : ''} ${item.error ? 'has-error' : ''}`}>
                  {item.text}
                </p>
              </div>
            ))}
            {loading && (
              <div className="chat-message-row" role="status" aria-label="Assistant is replying">
                <span className="chat-avatar" aria-hidden="true"><Bot size={15} /></span>
                <p className="chat-message chat-typing"><span /><span /><span /></p>
              </div>
            )}
          </div>

          <div className="chat-suggestions" aria-label="Suggested questions">
            {SUGGESTIONS.map((suggestion) => (
              <button key={suggestion} type="button" onClick={(event) => handleAsk(event, suggestion)} disabled={loading}>
                {suggestion}
              </button>
            ))}
          </div>

          <form className="chat-composer" onSubmit={handleAsk}>
            <Input
              ref={inputRef}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              type="text"
              placeholder="Ask about your trip…"
              aria-label="Message TripTix Assistant"
              maxLength={2000}
              disabled={loading}
            />
            <Button type="submit" size="icon" className="chat-send" disabled={loading || !message.trim()} aria-label="Send message">
              {loading ? <LoaderCircle className="animate-spin" size={17} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
            </Button>
          </form>
        </section>
      ) : (
        <Button type="button" className="chat-launcher" size="icon" onClick={() => setIsOpen(true)} aria-label="Open chat assistant">
          <MessageCircle size={22} aria-hidden="true" />
        </Button>
      )}
    </div>
  )
}

export default ChatBot
