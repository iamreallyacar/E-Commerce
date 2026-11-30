# Requirements

What the current version must do for its users, one file per area. How requirements are written and checked is in [.agents/rules/workflow.md](../.agents/rules/workflow.md). Work that is not in the current version lives in [BACKLOG.md](BACKLOG.md).

## USERS

- Visitor: anyone using the store without being logged in, including someone trying the live demo.
- Customer: someone with a customer account. Customers buy products and follow their orders.
- Staff member: someone who works for Hoshizora Camp Supply and has a staff account. Staff manage products, categories and orders.

## WORDS

- The store: the whole app, as customers and staff see it.
- Stock: how many units of a product the shop has and hasn't sold yet.
- Available: how many units of a product a customer can add and buy: the stock minus the units held for other customers who are paying right now (see REQ-22).
- Low stock: 5 or fewer in stock, counting units held for customers who are paying.
- Start paying: pressing Pay on the review step of checkout. Unless something stops it (REQ-14.4, REQ-20.4), this creates the order as pending and holds its units (REQ-22).
- Prices: all prices are in Japanese yen, in whole yen, shown like ¥2,400. The lowest price a product can have is ¥50.
- Shipping address: a postcode of 7 digits written like 401-0301, a prefecture, a city and a street address, all required, plus an optional line for the building and room. Orders are sent to the customer's account name, and the store only ships within Japan.
- On sale: a product customers can see. Staff can take a product off sale and put it back (see REQ-26).

## FILES

- [USER-FLOWS.md](USER-FLOWS.md): the main customer and staff journeys from start to finish
- [ACCOUNTS.md](ACCOUNTS.md): registering, logging in, password safety, staff accounts and the profile page
- [CATALOGUE.md](CATALOGUE.md): browsing, search, filters and sorting, product pages and categories
- [CART.md](CART.md): changing the cart, stock limits, prices and keeping the cart between visits
- [CHECKOUT.md](CHECKOUT.md): the checkout steps, test payments, holding stock while paying and the confirmation
- [ORDERS.md](ORDERS.md): order history and order statuses
- [ADMIN.md](ADMIN.md): staff tools for products, categories and orders, and the overview
- [QUALITY.md](QUALITY.md): error messages and using the store on phones and computers
- [DEMO.md](DEMO.md): the live demo anyone can try
