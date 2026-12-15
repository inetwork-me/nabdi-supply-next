'use client'

// Help centre (Figma 156:2910 · 768 156:3733 · EN 161:14475; map §4). Page top → Search card → Topics (3 / 2 per row)
// → [FAQ (696) | side 400: Contact + My tickets]. With ?q=: hits → Results card `_proposed` (Topics + FAQ hidden, the
// side column stays); 0 hits → No results (159:7686: search card + Empty only). The ticket sheet opens from ?ticket=1.
import { HelpPageTop, ContactCard, FaqCard, NoResultsCard, ResultsCard, SearchCard, TicketsCard, TopicGrid } from './help-parts'
import { TicketSheet } from './ticket-sheet'
import { ToursCard } from '@/components/tours/entry-points'

export function HelpHomeView({ data }) {
  const searching = data.results != null
  const empty = searching && data.results.length === 0
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <HelpPageTop />
      <SearchCard q={data.q ?? ''} popular={data.popular} />
      {empty ? (
        <NoResultsCard q={data.q} />
      ) : (
        <>
          {!searching && <TopicGrid topics={data.topics} />}
          {!searching && <ToursCard />}
          <div className="grid items-stretch gap-4 lg:gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <div className="min-w-0">
              {searching ? <ResultsCard q={data.q} results={data.results} /> : <FaqCard faq={data.faq} />}
            </div>
            <aside className="flex min-w-0 flex-col gap-4 lg:gap-6">
              <ContactCard contact={data.contact} />
              <TicketsCard tickets={data.tickets} />
            </aside>
          </div>
        </>
      )}
      <TicketSheet form={data.ticketForm} />
    </div>
  )
}
