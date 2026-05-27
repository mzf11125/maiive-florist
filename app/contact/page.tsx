'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card } from '@/components/ui/card'
import { Field, FieldLabel } from '@/components/ui/field'
import Header from '@/components/header'
import Footer from '@/components/footer'
import { Phone, Mail, MapPin, Clock } from 'lucide-react'

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  })
  const [submitted, setSubmitted] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    console.log('Form submitted:', formData)
    setSubmitted(true)
    setTimeout(() => {
      setFormData({ name: '', email: '', subject: '', message: '' })
      setSubmitted(false)
    }, 3000)
  }

  const contactInfo = [
    {
      icon: Phone,
      label: 'Phone',
      value: '(555) 123-4567',
      link: 'tel:+15551234567',
    },
    {
      icon: Mail,
      label: 'Email',
      value: 'hello@maiive.florist',
      link: 'mailto:hello@maiive.florist',
    },
    {
      icon: MapPin,
      label: 'Address',
      value: '123 Flower Street, Garden City',
    },
    {
      icon: Clock,
      label: 'Hours',
      value: 'Mon-Fri 9am-6pm, Sat 10am-4pm',
    },
  ]

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        {/* Header */}
        <section className="px-4 sm:px-6 lg:px-8 py-20 text-center">
          <h1 className="text-5xl sm:text-6xl font-serif font-semibold text-foreground mb-4">
            Get in Touch
          </h1>
          <p className="text-lg text-muted-foreground font-body max-w-xl mx-auto">
            Have questions? We&apos;d love to hear from you.
          </p>
        </section>

        {/* Contact Cards */}
        <section className="px-4 sm:px-6 lg:px-8 pb-16">
          <div className="max-w-3xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {contactInfo.map((info, idx) => {
                const Icon = info.icon
                return (
                  <a
                    key={idx}
                    href={info.link || '#'}
                    className="block"
                  >
                    <Card className="p-6 border-border/50 text-center h-full elegant-transition hover:shadow-lg cursor-pointer">
                      <Icon className="w-6 h-6 text-primary mx-auto mb-3" />
                      <h3 className="font-serif font-semibold text-foreground text-sm mb-1">
                        {info.label}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {info.value}
                      </p>
                    </Card>
                  </a>
                )
              })}
            </div>
          </div>
        </section>

        {/* Form Section */}
        <section className="px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl font-serif font-semibold text-foreground text-center mb-10">
              Send us a Message
            </h2>
            {submitted ? (
              <Card className="p-10 border-green-200 border-border/50 text-center">
                <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                  <span className="text-green-600 text-xl">✓</span>
                </div>
                <p className="text-foreground font-semibold text-lg mb-2">
                  Message Sent!
                </p>
                <p className="text-muted-foreground">
                  Thank you! We&apos;ll get back to you soon.
                </p>
              </Card>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="name">Name</FieldLabel>
                    <Input
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Your name"
                      required
                      className="mt-2"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="your@email.com"
                      required
                      className="mt-2"
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="subject">Subject</FieldLabel>
                  <Input
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder="How can we help?"
                    required
                    className="mt-2"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="message">Message</FieldLabel>
                  <Textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Tell us more..."
                    required
                    rows={6}
                    className="mt-2 rounded-xl"
                  />
                </Field>

                <Button
                  type="submit"
                  className="w-full py-6 text-base font-body"
                >
                  Send Message
                </Button>
              </form>
            )}
          </div>
        </section>

        {/* FAQ Section */}
        <section className="px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl font-serif font-semibold text-foreground text-center mb-12">
              Frequently Asked Questions
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="p-8 border-border/50">
                <h3 className="font-serif font-semibold text-foreground mb-2">How quickly can you deliver?</h3>
                <p className="text-muted-foreground text-sm">
                  We offer same-day delivery for orders placed before 2pm on weekdays and 12pm on weekends.
                </p>
              </Card>
              <Card className="p-8 border-border/50">
                <h3 className="font-serif font-semibold text-foreground mb-2">Can I request specific flowers?</h3>
                <p className="text-muted-foreground text-sm">
                  Absolutely! Contact us with your preferences, and our florists will create a custom arrangement.
                </p>
              </Card>
              <Card className="p-8 border-border/50">
                <h3 className="font-serif font-semibold text-foreground mb-2">Do you offer subscriptions?</h3>
                <p className="text-muted-foreground text-sm">
                  Yes! Our weekly and monthly subscription services deliver fresh bouquets right to your door.
                </p>
              </Card>
              <Card className="p-8 border-border/50">
                <h3 className="font-serif font-semibold text-foreground mb-2">What&apos;s your return policy?</h3>
                <p className="text-muted-foreground text-sm">
                  We guarantee fresh flowers. If you&apos;re not satisfied, contact us within 24 hours.
                </p>
              </Card>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
