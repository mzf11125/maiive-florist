'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import Header from '@/components/header'
import Footer from '@/components/footer'
import { Award, Users, Leaf } from 'lucide-react'

export default function AboutPage() {
  const team = [
    {
      name: 'Sofia Martinez',
      role: 'Founder & Lead Florist',
      bio: 'With 15 years of floral design experience, Sofia brings passion and artistry to every arrangement.',
    },
    {
      name: 'James Chen',
      role: 'Head of Operations',
      bio: 'Ensuring every bouquet arrives fresh and beautiful, James manages our delivery and quality standards.',
    },
    {
      name: 'Emma Wilson',
      role: 'Creative Director',
      bio: 'Emma designs our seasonal collections and keeps maiive at the forefront of floral trends.',
    },
  ]

  const values = [
    {
      icon: Leaf,
      title: 'Sustainability',
      description: 'We source flowers responsibly and use eco-friendly packaging for all our arrangements.',
    },
    {
      icon: Award,
      title: 'Quality',
      description: 'Only the finest, freshest flowers make it into our bouquets. Every arrangement is a masterpiece.',
    },
    {
      icon: Users,
      title: 'Customer First',
      description: 'Your satisfaction is our priority. We go above and beyond to make every order special.',
    },
  ]

  return (
    <>
      <Header />
      <main className="min-h-screen bg-background">
        {/* Story Section */}
        <section className="px-4 sm:px-6 lg:px-8 py-24">
          <div className="max-w-3xl mx-auto text-center">
            <span className="px-4 py-2 rounded-full bg-secondary text-sm font-body tracking-widest text-muted-foreground uppercase mb-6 inline-block">
              About maiive.florist
            </span>
            <h1 className="text-5xl sm:text-6xl font-serif font-semibold text-foreground mb-4">
              Our Story
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-4">
              Crafting beautiful moments, one bouquet at a time since March 2026.
            </p>
          </div>
        </section>

        <section className="px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-3xl mx-auto">
            <div className="space-y-6 text-lg text-muted-foreground leading-relaxed">
              <p>
                maiive.florist was founded on a simple belief: flowers have the power to transform moments into memories. What started as a small florist shop has grown into a thriving floral design studio serving our community with passion and creativity.
              </p>
              <p>
                Our founder, Sofia Martinez, started arranging flowers as a hobby while working in corporate finance. But her passion for floral design soon became undeniable. In March 2026, she took the leap and opened maiive.florist, combining her eye for beauty with her business acumen.
              </p>
              <p>
                Today, we pride ourselves on creating stunning arrangements that celebrate life&apos;s important moments. Whether it&apos;s a romantic anniversary, a joyful celebration, or a gesture of sympathy, our team is dedicated to crafting bouquets that convey your emotions beautifully.
              </p>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-4xl font-serif font-semibold text-foreground text-center mb-12">
              Our Values
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {values.map((value, idx) => {
                const Icon = value.icon
                return (
                  <Card key={idx} className="p-10 border-border/50 text-center">
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-5">
                      <Icon className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="text-xl font-serif font-semibold text-foreground mb-3">
                      {value.title}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">{value.description}</p>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <Card className="p-8 border-border/50 text-center">
                <p className="text-4xl font-serif font-bold text-primary mb-2">5000+</p>
                <p className="text-sm text-muted-foreground">Happy Customers</p>
              </Card>
              <Card className="p-8 border-border/50 text-center">
                <p className="text-4xl font-serif font-bold text-primary mb-2">10,000+</p>
                <p className="text-sm text-muted-foreground">Bouquets Created</p>
              </Card>
              <Card className="p-8 border-border/50 text-center">
                <p className="text-4xl font-serif font-bold text-primary mb-2">6 Years</p>
                <p className="text-sm text-muted-foreground">In Business</p>
              </Card>
              <Card className="p-8 border-border/50 text-center">
                <p className="text-4xl font-serif font-bold text-primary mb-2">100%</p>
                <p className="text-sm text-muted-foreground">Satisfaction Rate</p>
              </Card>
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-5xl mx-auto">
            <h2 className="text-4xl font-serif font-semibold text-foreground text-center mb-12">
              Meet Our Team
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {team.map((member, idx) => (
                <Card key={idx} className="p-10 border-border/50 text-center">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 mx-auto mb-5 flex items-center justify-center">
                    <span className="text-primary font-serif font-bold text-2xl">
                      {member.name.charAt(0)}
                    </span>
                  </div>
                  <h3 className="text-xl font-serif font-semibold text-foreground">{member.name}</h3>
                  <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium inline-block mt-1 mb-3">
                    {member.role}
                  </span>
                  <p className="text-muted-foreground text-sm leading-relaxed">{member.bio}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="px-4 sm:px-6 lg:px-8 pb-24">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-4xl font-serif font-semibold text-foreground mb-4">
              Ready to Order?
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              Explore our beautiful collection of fresh flower bouquets and find the perfect arrangement for your occasion.
            </p>
            <Link href="/bouquets">
              <Button size="lg" className="px-8 py-6 text-base font-body">
                Shop Our Collections
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
