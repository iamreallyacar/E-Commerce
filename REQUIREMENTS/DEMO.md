# Live demo

These requirements serve PURPOSE in [README.md](../README.md): as a portfolio project, anyone can try the store live as a customer and as staff.

## REQ-32 Live demo

Anyone can try the whole store online, as a customer and as staff, without setting anything up.

- REQ-32.1: Given the demo address and the demo customer account in [GUIDE.md](../GUIDE.md#live-demo), when someone logs in as the demo customer, then they can complete the steps of REQ-1.1 after its register step, with any product in stock.
- REQ-32.2: Given the demo staff account in [GUIDE.md](../GUIDE.md#live-demo), when someone logs in as the demo staff member, then they can complete the staff journey from REQ-2.
- REQ-32.3: Given the demo has just been set up or reset, when a visitor browses, then there are at least 30 products on sale in at least 5 categories, each with a picture, including at least 2 with low stock and at least 1 that is out of stock.
- REQ-32.4: Given visitors changed products, categories, orders, profiles or customers' carts, or registered new accounts, when 24 hours have passed since the last reset, then everything is back to the starting data, the new accounts are gone, and everyone has to log in again. This is the one exception to staying logged in (REQ-4.5) and to keeping customers' carts (REQ-16.1, REQ-16.6).
- REQ-32.5: Given a visitor who isn't logged in has 1 candle in the cart, when the demo resets, then the cart still shows 1 candle, as REQ-16.2 promises.
- REQ-32.6: Given a visitor's cart holds a product that staff added since the last reset, when the demo resets, then the cart marks that product as no longer available and checkout can't start until it is removed, as in REQ-14.3.
- REQ-32.7: Given Jo has started paying, when the demo resets before Jo finishes, then the order is gone and Jo can no longer pay for it.
