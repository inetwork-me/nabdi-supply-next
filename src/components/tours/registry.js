/*
 * Every guided tour, in nav order (v1.2). Each module owns its list in `src/components/tours/flows/<module>.js`; add one
 * import and one spread here per module (one line each, so builders can work in parallel). See docs/tours.md.
 */
import { RFQ_TOURS } from './flows/rfq'

export const TOURS = [
  ...RFQ_TOURS,
]

export const tourById = (id) => TOURS.find((t) => t.id === id)
