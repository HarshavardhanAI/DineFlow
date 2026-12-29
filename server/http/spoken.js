const units = {
  en: 'rupees',
  ta: 'ரூபாய்',
  hi: 'रुपये',
  te: 'రూపాయలు',
  kn: 'ರೂಪಾಯಿ',
  ml: 'രൂപ',
  mr: 'रुपये',
  bn: 'টাকা',
  gu: 'રૂપિયા',
  pa: 'ਰੁਪਏ',
  od: 'ଟଙ୍କା',
}
const small =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
const tens = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function english(n) {
  if (n < 20) return small[n]
  const base = n < 100 ? 10 : n < 1000 ? 100 : 1000
  const head =
    base === 10
      ? tens[Math.floor(n / 10)]
      : english(Math.floor(n / base)) + (base === 100 ? ' hundred' : ' thousand')
  return head + (n % base ? ' ' + english(n % base) : '')
}
const taSmall =
  'பூஜ்ஜியம் ஒன்று இரண்டு மூன்று நான்கு ஐந்து ஆறு ஏழு எட்டு ஒன்பது பத்து பதினொன்று பன்னிரண்டு பதின்மூன்று பதினான்கு பதினைந்து பதினாறு பதினேழு பதினெட்டு பத்தொன்பது'.split(
    ' ',
  )
const taTens = '- - இருபது முப்பது நாற்பது ஐம்பது அறுபது எழுபது எண்பது தொண்ணூறு'.split(' ')
const hundreds = '- நூறு இருநூறு முந்நூறு நானூறு ஐந்நூறு அறுநூறு எழுநூறு எண்ணூறு தொள்ளாயிரம்'.split(
  ' ',
)
function tamil(n) {
  if (n < 20) return taSmall[n]
  const base = n < 100 ? 10 : 100
  const head = (base === 10 ? taTens : hundreds)[Math.floor(n / base)]
  if (!(n % base)) return head
  const link = head.replace(/து$/u, 'த்து').replace(/று$/u, 'ற்று').replace(/ம்$/u, 'த்து')
  return link + ' ' + tamil(n % base)
}

// Only change the speech payload. Keep the visible currency and kitchen arithmetic intact.
export function spokenText(text, language) {
  const lang = language.slice(0, 2)
  return text
    .replace(
      /(^|[^\p{L}\d])(\d+)\s*[×xX]\s*(?=\p{L})/gu,
      (_, prefix, q) => prefix + (q === '1' ? '' : q + ' '),
    )
    .replace(/\s+\+\s+/g, lang === 'ta' ? ' மற்றும் ' : lang === 'en' ? ' and ' : ', ')
    .replace(
      /(?:₹|INR\b|Rs\.?)\s*(\d+(?:,\d{3})*(?:\.\d+)?)(?:\s+(?:rupees?\b|ரூபாய்))?/gi,
      (_, price) => {
        const digits = price.replaceAll(',', '')
        const n = Number(digits)
        let value = digits
        if (Number.isInteger(n)) {
          if (lang === 'ta' && n < 1000) value = tamil(n)
          if (lang === 'en' && n < 1000000) value = english(n)
        }
        return value + ' ' + (lang === 'en' && n === 1 ? 'rupee' : units[lang])
      },
    )
}
