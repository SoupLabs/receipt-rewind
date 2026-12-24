# Testing

## Automatic

`node --test tests/core.test.cjs` checks the date, money, savings, search and saved-data rules. It runs on every push.

## By hand

These need a real browser and aren't automated:

- [ ] Add a $100 purchase, change its price to $80 and confirm a $20 saving. Change it to $70 and check that only $10 more is offered.
- [ ] Reload the page and check that purchases are still there.
- [ ] Add a receipt photo, scan it, edit the text, save it and open it again.
- [ ] Try search, filters, deleting, and a phone-sized screen.
- [ ] Try Firefox and Safari.
