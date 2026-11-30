# System design

What the store does, seen only from the outside: through its web pages, the payment provider and the settings it is started with. How this layer is written and checked is in [.agents/rules/workflow.md](.agents/rules/workflow.md), and the requirements it serves are in [REQUIREMENTS/](REQUIREMENTS/README.md), whose WORDS are used here with the same meaning. In particular, available means the stock minus the units held for other customers, so units held by a customer's own pending order count as available to that customer everywhere in this document.

Each item has a SYS ID, the requirement criteria it serves, a one-sentence statement, and one or more checks. A constraint gives its reason instead of, or as well as, the criteria it serves. Messages in quotes are the exact text the store shows. Rules for what each entry accepts, and the message for each wrong entry, live in one place: SYS-40.

## BEHAVIOR

### SYS-1 Register

Serves: REQ-3.1, REQ-3.2, REQ-3.3, REQ-3.4, REQ-3.5, REQ-6.1.

A visitor who enters a name, an email address and a password that follow SYS-40, with an email no account uses, gets a new customer account and is logged in; otherwise no account is created and each wrong entry shows its message.

- Check: with no account for jo@example.com, register "Jo Lee", "jo@example.com", "kettle-tea-42". The store shows "Jo Lee" as logged in, and opening the staff overview shows "You don't have access to this page."
- Check: with jo@example.com registered, register with "JO@example.com". No account is created and the email entry shows "This email is already in use."
- Check: register with password "kettle4", then with email "jo@", then with an empty name. Each time no account is created and the entry shows its message from SYS-40.

### SYS-2 Log in

Serves: REQ-4.1, REQ-4.2, REQ-6.3.

A person who enters the email (ignoring capitals and spaces at both ends) and password of an account is logged in to it; anything else, including a badly formed or empty email, is refused with one message that doesn't say which part was wrong.

- Check: with an account for jo@example.com and password "kettle-tea-42", log in with "Jo@Example.com" and that password. The page shows "Jo Lee" as logged in.
- Check: log in with jo@example.com and "wrong-pass-1", then with nobody@example.com and "kettle-tea-42". Both times the person stays logged out and sees "The email or password is wrong." Logging in with "jo@" shows the same message.
- Check: log in with the staff account from the starting data (SYS-46). The staff overview opens.

### SYS-3 Stay logged in for 7 days

Serves: REQ-4.5, REQ-4.6.

A login lasts 7 days from the moment of logging in, whether or not the person uses the store in between, unless they log out first.

- Check: log in at a set time, then come back in the same browser 6 days later. The person is still logged in.
- Check: log in at a set time, use the store on day 6, then come back 7 days and 1 minute after logging in. Opening the profile shows the login page.

### SYS-4 Log out

Serves: REQ-4.3.

Logging out ends the login for good, so the browser, or anyone replaying a request from before the logout, is treated as a visitor afterwards.

- Check: log in as Jo and save the login cookie the browser was given, log out, then open the profile, and send a request for the order history carrying the saved cookie. Both show the login page or are refused as from a visitor.

### SYS-5 Lock out password guessing

Serves: REQ-5.2, REQ-5.3, REQ-5.4.

Reason for clearing the count on success: a person who mistypes a few times and then gets in starts fresh. After 10 failed logins for one email, compared ignoring capitals, from one internet connection, as seen by its network address, within 15 minutes, every login for that email from that address is refused with "Too many attempts. Try again in N minutes.", where N is the whole minutes left, rounded up, until 15 minutes after the 10th failure, while logins from other addresses are not affected and emails with no account are treated the same way.

- Check: from address A, fail 10 logins for jo@example.com within 15 minutes. The 10th already shows "Too many attempts. Try again in 15 minutes."
- Check: 4 minutes after the 10th failure, log in from A with the right password. It is refused with "Too many attempts. Try again in 11 minutes."
- Check: right after the previous check, log in as Jo from address B with the right password. Jo is logged in.
- Check: 15 minutes and 1 second after the 10th failure, log in from A with the right password. Jo is logged in.
- Check: from A, fail 9 logins for jo@example.com, log in with the right password, log out, then fail 1 more. That attempt gets "The email or password is wrong.", because a successful login clears the count.
- Check: from A, fail 5 logins for "Jo@Example.com" and 5 for "jo@example.com". The 10th shows the lockout message, because they count as one email.
- Check: from address A, fail 10 logins for jo@example.com, with the 10th at 03:55:00. At 04:05:00, after the demo reset (SYS-39), log in from A with the right password. It is refused with "Too many attempts. Try again in 5 minutes."
- Check: fail 10 logins from A for nobody@example.com, which has no account. The 10th and later attempts get the same lockout messages as for Jo, so the lockout doesn't show which emails have accounts.

### SYS-6 Passwords are never shown

Serves: REQ-5.1.

No page, message or reply from the store ever contains an account's password, for anyone, including staff.

- Check: register Jo with "kettle-tea-42", then log in as staff and open every staff page, including Jo's orders. The text "kettle-tea-42" appears in none of the pages or the replies behind them.

### SYS-7 Staff accounts

Serves: REQ-6.3, REQ-6.4, REQ-6.5.

Staff accounts come only from the starting data (SYS-46), no page makes or changes a staff account, and staff accounts can't shop.

- Check: logged in as staff, go through every staff page. There is no way to create a staff account or change an account's role.
- Check: logged in as staff, open a product page. There is no quantity or add-to-cart button and no link to a cart, checkout or profile. Opening the cart, checkout or profile pages directly shows "This page is for customer accounts."

### SYS-8 Profile

Serves: REQ-7.1, REQ-7.2, REQ-7.3, REQ-7.4.

A customer's profile shows their name, email and saved shipping address, and lets them change the name and the address, where an address with every entry empty means no saved address.

- Check: as Jo with no saved address, open the profile. It shows "Jo Lee", "jo@example.com" and "No address saved yet." The email can't be changed.
- Check: change the name to "Jo Park" and the address to postcode 401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3 and save. Logging out and in again, the profile shows "Jo Park" and "〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3", and the next checkout's address step is filled in with it.
- Check: with no saved address, change only the name to "Jo Park" and save. The profile shows "Jo Park" and "No address saved yet."
- Check: save with an empty name, then with postcode, prefecture and street filled in but city empty. Nothing is saved and the empty entry shows its message from SYS-40.

### SYS-9 Product list

Serves: REQ-8.1, REQ-8.2, REQ-8.3.

The product list shows only products on sale, 20 to a page, each with its name, first picture, price, and "Out of stock" when none are available.

- Check: with 45 products on sale, open pages 1, 2 and 3. They show 20, 20 and 5 products, 45 different products in all. Page 4 shows "Nothing on this page." and a link to page 1.
- Check: take "Candle Lantern" off sale, then browse, search for "candle" and open its category. It appears in none of them.
- Check: with "Titanium Mug" at 0 available, browse. It is listed and marked "Out of stock".

### SYS-10 Search by name

Serves: REQ-9.1, REQ-9.2, REQ-1.1.

A search shows the products on sale whose name contains the search text anywhere, ignoring capitals and spaces at both ends of the search, and an empty search shows every product on sale.

- Check: with "Titanium Mug" and "Candle Lantern" on sale, search for "MUG". Only "Titanium Mug" is shown.
- Check: search for "teapot" when no name contains it. The page shows "No products match your search."

### SYS-11 Filter and sort

Serves: REQ-10.1, REQ-10.2, REQ-10.3, REQ-10.4, REQ-10.5, REQ-10.6, REQ-10.7, REQ-12.1.

The product list can be narrowed to one category and to a price range that includes both ends, and sorted by newest (the default), price low to high, or price high to low, with products of the same price in newest-first order, and every choice is kept when moving between pages.

- Check: with Cooking and Shelter products, choose Cooking. Only Cooking products are shown.
- Check: with products at ¥1,000, ¥2,000, ¥2,400 and ¥6,000, ask for ¥2,000 to ¥2,400. Only the ¥2,000 and ¥2,400 products are shown.
- Check: with A at ¥1,000 added Monday and B at ¥2,400 added Tuesday: price low to high shows A then B; price high to low shows B then A; newest shows B then A; no sort chosen shows B then A.
- Check: with two products at ¥2,400, sort by price low to high. The one added later comes first.
- Check: with 25 matching products, choose a search, a category, a price range and price low to high, then go to page 2. Every product on page 2 matches all four choices, and the prices carry on rising from page 1.
- Check: ask for ¥3,000 to ¥2,000. The page shows "The lowest price can't be more than the highest." and lists no products.

### SYS-12 Categories list

Serves: REQ-12.1, REQ-27.1, REQ-27.2.

Everyone can see every category, in alphabetical order, including those with no products, and opening one shows the product list for that category.

- Check: with categories Cooking and Shelter, open the categories list. Both are listed. Opening Shelter shows only Shelter products on sale.

### SYS-13 Product page

Serves: REQ-11.1, REQ-11.2, REQ-11.3, REQ-8.2, REQ-26.2.

A product page shows the product's name, every picture in order, its description, its price, and either how many are available or "Out of stock", and offers a quantity and an add-to-cart button only when at least 1 is available.

- Check: open "Titanium Mug" at ¥2,400 with two pictures, a description and 3 available. The page shows the name, both pictures, the description, "¥2,400" and "3 available".
- Check: with 0 available, open it. It shows "Out of stock" and has no add-to-cart button.
- Check: open a product with no pictures. It shows "No picture available" where the picture would be.
- Check: open the page of a product that is off sale. It shows "This product is no longer available." Opening a product that doesn't exist shows "Product not found."

### SYS-14 Pictures that can't be loaded

Serves: REQ-11.3, REQ-26.1.

Reason: staff type picture addresses by hand and a picture's host can go away later, so a broken address must not leave a broken page. A picture whose web address can't be loaded is replaced by "No picture available", the same as a product with no pictures.

- Check: give a product the picture address https://example.invalid/towel.jpg, then open its product page and the product list. Both show "No picture available" in its place.

### SYS-15 Add to the cart

Serves: REQ-13.1, REQ-13.2, REQ-14.1, REQ-22.1, REQ-1.1.

Adding a quantity of a product to the cart puts it on that product's one line, and is refused with "Only N available." and no change when the line would then hold more than are available.

- Check: with an empty cart and 3 mugs available, add 2. The cart shows one line of 2 mugs.
- Check: with 1 mug in the cart, add 1 more from the product page. The cart shows one line of 2 mugs.
- Check: with 3 available and 2 in the cart, add 2. It is refused with "Only 3 available." and the cart shows 2.

### SYS-16 Change and remove cart lines

Serves: REQ-13.3, REQ-13.4, REQ-13.5.

A cart line's quantity can be changed to a whole number from 1 up to the number available, and a line can be removed.

- Check: with 2 mugs in the cart, change the quantity to 1. The cart shows 1.
- Check: with 1 mug, remove it. The cart shows "Your cart is empty."
- Check: with 2 mugs, change the quantity to 0, then -1, then 1.5. Each is refused with the message from SYS-40 and the cart shows 2.
- Check: with 3 available and 2 in the cart, change the quantity to 4. It is refused with "Only 3 available." and the cart shows 2.

### SYS-17 Cart shows current prices and problems

Serves: REQ-14.2, REQ-14.3, REQ-15.1, REQ-15.2, REQ-16.4, REQ-32.6.

The cart shows each line with the product's current price, quantity and line total, and the subtotal, and marks every line that can't be bought as it is, which stops checkout from starting until the line is fixed or removed.

- Check: with 2 mugs at ¥2,400 and 1 candle at ¥1,900, open the cart. It shows ¥4,800, ¥1,900 and a subtotal of ¥6,700.
- Check: with 1 mug in the cart, staff change its price from ¥2,400 to ¥2,800. Opening the cart shows ¥2,800.
- Check: with 2 mugs in Jo's cart, the number available drops to 1. The cart line says "Only 1 available." and checkout won't start. After lowering the quantity to 1, it starts.
- Check: with 1 mug in stock, Jo starts paying for it, leaves the payment page and opens the cart. The line shows no problem, because Jo's own held mug is available to Jo, and Jo can raise or lower the quantity within the stock and start checkout again.
- Check: with 0 available, the line says "Out of stock." With the candle taken off sale, or a product that no longer exists after a demo reset, its line says "No longer available." Checkout won't start in any of these cases until the line is removed.

### SYS-18 Prices sent in requests are ignored

Serves: REQ-15.3, REQ-15.4.

Every price, line total and order total comes from the store's own prices at the moment the customer starts paying, any price sent to the store in a request is ignored, and the order and the payment keep those prices afterwards.

- Check: with a mug at ¥2,400, start paying with a request changed by hand to say ¥100. The order and the payment page both show ¥2,400.
- Check: Jo starts paying for a mug at ¥2,400, then staff change the price to ¥2,800, then Jo pays. The payment is ¥2,400 and the order shows ¥2,400.

### SYS-19 Visitor cart is kept in the browser

Serves: REQ-16.2.

A visitor's cart is still there when they come back in the same browser, even after closing it, for at least 30 days after it last changed, a span chosen so a visitor can leave and think a purchase over.

- Check: as a visitor, add 1 candle, close the browser, and open the store in the same browser the next day. The cart shows 1 candle.
- Check: with the browser's clock moved 30 days on from the last change, open the store. The cart still shows 1 candle.

### SYS-20 Customer cart is kept by the store

Serves: REQ-16.1, REQ-16.6.

A logged-in customer's cart is the same in every browser they are logged in on, and is still there after they log out and log in again, on any browser.

- Check: as Jo on browser A, add 2 mugs, then log in as Jo on browser B. The cart shows 2 mugs.
- Check: log Jo out with 2 mugs in the cart, then log in again. The cart shows 2 mugs.

### SYS-21 Carts at login and logout

Serves: REQ-16.3, REQ-16.4, REQ-16.5, REQ-17.1, REQ-6.6.

When a visitor logs in or registers as a customer, every line of the browser's cart is added to the account's cart, adding quantities of the same product, and the browser's own cart is emptied; when a staff member logs in, the browser's cart is emptied, because staff can't shop; when a customer logs out, the browser shows an empty cart.

- Check: with 2 mugs in the visitor's cart, 1 mug and 1 candle in Jo's cart and 10 mugs available, log in as Jo. The cart shows 3 mugs and 1 candle.
- Check: with 2 mugs in the visitor's cart, 3 in Jo's cart and 4 available, log in as Jo. The cart shows 5 mugs and "Only 4 available."
- Check: as Jo with 2 mugs, log out. The cart in that browser shows "Your cart is empty."
- Check: as a visitor with 1 candle in the cart, log in as staff, then log out. The cart shows "Your cart is empty."

### SYS-22 Start checkout

Serves: REQ-17.1, REQ-17.2, REQ-14.2, REQ-14.3.

Checkout starts only for a logged-in customer whose cart has at least one line, no marked lines (SYS-17) and a subtotal Stripe can take (SYS-49); a visitor is sent to log in or register first and then comes back to checkout.

- Check: as a visitor with 1 candle, start checkout. The login page opens with a link to register. After logging in as Jo, the address step opens and the cart is joined as in SYS-21.
- Check: as Jo with an empty cart, start checkout. It doesn't start and the cart shows "Your cart is empty."

### SYS-23 Address step

Serves: REQ-18.1, REQ-18.2, REQ-18.3, REQ-18.4, REQ-18.5.

The address step starts filled in with the customer's saved address, takes an address that follows SYS-40, with the prefecture chosen from Japan's 47 and no country entry, and uses it only for this order.

- Check: as Jo with a saved address, start checkout. The address step shows it.
- Check: change the city to "Kofu" and continue. The review and the order show Kofu, and the profile still shows the old city.
- Check: as Jo with no saved address, leave the postcode empty and continue. The step doesn't continue and the postcode shows "Enter a postcode."
- Check: enter the postcode "12" and continue. The postcode shows "A postcode has 7 digits, like 401-0301."
- Check: open the prefecture choice. It lists exactly the 47 prefectures, and the step has no country entry.

### SYS-24 Review step

Serves: REQ-19.1, REQ-19.2.

The review step shows every line with name, quantity, price each and line total, the order total and the shipping address, adds no shipping charge or tax, and lets the customer go back to the address or the cart without paying.

- Check: with 2 mugs at ¥2,400 and an address, open the review. It shows "Titanium Mug", 2, ¥2,400, ¥4,800, a total of ¥4,800 and the address, and no shipping or tax line.
- Check: go back, change the quantity to 1 and the city to "Kofu", and return. The review shows 1 mug, ¥2,400 and Kofu, and no payment or order exists.

### SYS-25 Start paying

Serves: REQ-14.4, REQ-20.4, REQ-22.1, REQ-22.3.

Pressing Pay checks every line again and, if all can be bought, cancels the customer's earlier pending order, creates a pending order with an order number (SYS-43), holds its units and opens Stripe's payment page for its total; units held by the customer's own earlier pending order count as available to them; if any line can't be bought, Stripe can't start the new payment, or Stripe can't end the earlier order's payment page, nothing changes: no order is created, the earlier pending order and its payment page stay as they were, and the cart is kept.

- Check: with 1 mug available, Jo starts paying for 1. Another customer sees the mug as "Out of stock" and can't add it.
- Check: with Jo on the review step for 1 mug, another customer starts paying for the last mug, then Jo presses Pay. No order is created for Jo, and Jo is taken to the cart, whose line says "Out of stock."
- Check: with Stripe not answering, Jo presses Pay. Jo sees "Payment isn't possible right now. Your cart is kept, so please try again later.", no order exists and the available count hasn't changed.
- Check: Jo starts paying, goes back, changes the cart and starts paying again. The first order is cancelled, its payment page no longer takes payment, and only the second order's units are held.
- Check: with 1 mug available, Jo starts paying for it, goes back and presses Pay again. The second Pay succeeds, because the mug held by Jo's first order counts as available to Jo.
- Check: with Jo's first order pending, make Stripe refuse only the request to end its payment page, and press Pay again. Jo sees the message above, no second order exists, and the first order is still pending.
- Check: with Jo's first order pending, make Stripe unreachable and press Pay again. Jo sees the message above, and the first order is still pending with its mug held and its payment page still taking payment.

### SYS-26 Pay on Stripe's payment page

Serves: REQ-20.1, REQ-20.2, REQ-20.3, REQ-21.2, REQ-1.1.

The customer enters card details on Stripe's own payment page, in Stripe's test mode, where a test card that succeeds returns them to the confirmation, a declined card is refused and can be retried, and leaving the page returns them to the cart with the order still pending.

- Check: pay with 4242 4242 4242 4242, a future expiry date and any three-digit code. The confirmation opens (SYS-29).
- Check: pay with 4000 0000 0000 0002. The payment page says the card was declined and lets Jo try again, the order stays pending and the cart is kept.
- Check: pay with 4000 1234 5678 9017. The payment page refuses it, and no payment appears in Stripe.
- Check: press the payment page's back link. The cart opens with its lines kept, and the order is still pending.
- Check: close the payment page's tab instead, then open the store again. The cart has its lines and the order is still pending.

### SYS-27 Payment accepted

Serves: REQ-21.1, REQ-23.3.

When Stripe tells the store an order's payment has succeeded, the order becomes paid, the product stock drops by the order's quantities, and the customer's cart is emptied.

- Check: with 5 mugs in stock, Jo pays for 2 with the test card. Once Stripe's notice arrives, the order shows "Paid" in Jo's order history, the staff product list shows stock 3, and Jo's cart shows "Your cart is empty."

### SYS-28 Only Stripe's notice counts

Serves: REQ-21.1, REQ-21.2.

An order is marked paid only by a notice the store can verify came from Stripe, the same notice arriving more than once has the effect of one, and a notice about an order the store doesn't have changes nothing.

- Check: start paying, then open the confirmation address without paying, and send the store a payment notice that isn't signed by Stripe. The order stays pending.
- Check: send the same signed notice for a paid 2-mug order a second time. The stock drops by 2 once, not 4.
- Check: send a signed notice for an order number the store doesn't have. The store accepts it and nothing changes.

### SYS-29 Confirmation

Serves: REQ-23.1, REQ-23.2, REQ-1.1.

After paying, the customer sees their order's confirmation with its order number, lines, total, shipping address and status, which says "Paid" once the payment is accepted, "Your payment is being confirmed." when the customer completed the payment on Stripe's page but Stripe's notice hasn't arrived, "This order hasn't been paid yet." when the payment wasn't completed, and "This order was cancelled because it wasn't paid in time." if it was cancelled.

- Check: pay with the test card with Stripe's notice arriving at once. The confirmation shows the order number, the lines, the total, the address and "Paid".
- Check: pay with Stripe's notice held back. The confirmation shows "Your payment is being confirmed." and not "Paid". After the notice is let through, reloading shows "Paid".
- Check: start paying, leave the payment page without paying, and open the confirmation. It shows "This order hasn't been paid yet."

### SYS-30 Hold ends after 30 minutes

Serves: REQ-22.2, REQ-22.4.

An order still pending 30 minutes after its customer started paying is cancelled within the following minute, its units are available again and the cart keeps its lines; an order is cancelled, here or by SYS-25, only once Stripe confirms its payment page can no longer take payment, so a payment can never succeed for a cancelled order, and if Stripe reports the payment succeeded first, the order becomes paid instead.

- Check: Jo starts paying for the last mug and doesn't pay. At 29 minutes the mug is still "Out of stock" for others. By 31 minutes the order is cancelled, the mug shows 1 available, the payment page refuses payment, and Jo's cart still has the mug.
- Check: Jo completes the payment at 29 minutes with Stripe's notice held back. At 31 minutes the order is still pending and the mug still held. When the notice is let through, the order becomes paid.
- Check: with Stripe unreachable at 30 minutes, the order stays pending and the mug stays held. Once Stripe can be reached again, the order is cancelled or paid, whichever Stripe reports.

### SYS-31 Order history

Serves: REQ-24.1, REQ-24.5, REQ-1.1. The 20 to a page matches the catalogue (SYS-9), so no list grows without limit.

A customer's order history lists their paid, shipped and delivered orders, newest first, 20 to a page, each with its order number, date, status and total, and lists no pending or cancelled orders.

- Check: with Jo's orders from 3 March and 5 March, open the history. The 5 March order is first, and each line shows its number, date, status and total.
- Check: with a pending order and one cancelled under SYS-30, open the history. Neither is listed. With no listed orders the page shows "You have no orders yet."

### SYS-32 Orders keep what was bought

Serves: REQ-24.2, REQ-24.3, REQ-24.6.

An order keeps each line's product name, quantity and price, the customer's name and the shipping address as they were when the customer started paying, whatever changes later.

- Check: Jo opens a paid order. It shows each line's name, quantity and price paid, the total, the address and the status.
- Check: after Jo buys "Titanium Mug" at ¥2,400, staff rename it "Large Titanium Mug" at ¥2,800, and Jo changes the profile address from Fujikawaguchiko to Kofu. Jo's order and the staff order page still show "Titanium Mug", ¥2,400 and Fujikawaguchiko.

### SYS-33 Only your own orders

Serves: REQ-24.4.

A customer who opens an order that isn't theirs, by any means, sees "Order not found.", the same as for an order number that doesn't exist, and nothing of the order, while their own pending and cancelled orders open with the status messages of SYS-29 even though the order history doesn't list them.

- Check: as Jo, open the address of one of Sam's orders, and send a request for it written by hand. Both show "Order not found." and no part of Sam's order.

### SYS-34 Order status changes

Serves: REQ-25.1, REQ-25.2, REQ-25.3, REQ-25.4, REQ-25.5, REQ-25.6, REQ-2.2.

Staff can mark a paid order as shipped and a shipped order as delivered, and every other change is refused with "This order can't be marked as <status>." and the status kept, while pending, paid and cancelled are set only by SYS-25, SYS-27 and SYS-30.

- Check: mark a paid order shipped, then delivered. After each, the staff order page and the customer's history show the new status.
- Check: try every other change by sending requests directly: pending to paid, shipped or delivered; paid to delivered or cancelled; shipped to paid; anything from delivered or cancelled. Each is refused with that message and the status is unchanged.

### SYS-35 Staff product tools

Serves: REQ-26.1, REQ-26.2, REQ-26.3, REQ-26.4, REQ-26.5, REQ-26.6, REQ-26.7, REQ-26.8, REQ-2.1. Held units are shown so staff know the least stock they can set (REQ-26.7), and 20 to a page matches the catalogue.

Staff see every product, newest first, 20 to a page, with its price, stock, held units and whether it is on sale; they can add a product, which goes on sale at once, change one, and take it off sale or put it back, with every entry following SYS-40.

- Check: add "Cotton Camp Towel" with a description, ¥1,600, stock 10, category Cooking and one picture address. A visitor searching for "towel" finds it with that picture.
- Check: change its price to ¥1,800 and stock to 12. Its product page shows ¥1,800 and "12 available".
- Check: add "Kindling Bundle" at ¥50. It is saved and its product page shows "¥50".
- Check: save with an empty name, a price of 0, -1, 49 or 1600.5, a stock of -1 or 2.5, or no category. Nothing is saved and the wrong entry shows its message, with the other entries still filled in.
- Check: take "Candle Lantern", which is in past orders, off sale. Visitors see it as SYS-9, SYS-13 and SYS-17 describe, past orders still show it, and the staff list shows it marked "Off sale". Putting it back makes it findable and buyable again.
- Check: with Jo paying for a candle, take the candle off sale, then let Jo pay. The order becomes paid.
- Check: with 10 candles in stock and 2 held, set the stock to 1. It is refused with "2 are held for customers who are paying, so stock can't be less than 2."

### SYS-36 Staff category tools

Serves: REQ-27.1, REQ-27.2, REQ-27.3, REQ-27.4, REQ-27.5.

Staff can add, rename and delete categories, where a name follows SYS-40 and a category can be deleted only when no product, on sale or off, is in it.

- Check: add "Firewood". It appears in the visitors' categories list.
- Check: rename "Shelter", which has 4 products, to "Tents and Tarps". Visitors see "Tents and Tarps" with the same 4 products.
- Check: delete "Firewood", which is empty. It is gone.
- Check: delete "Shelter" with 4 products, one of them off sale. It is refused with "Move this category's 4 products to another category first."
- Check: with "Cooking" existing, add "cooking", then an empty name. Each is refused with its SYS-40 message.

### SYS-37 Staff order tools

Serves: REQ-28.1, REQ-28.2, REQ-28.3, REQ-2.2. The 20 to a page matches the catalogue.

Staff see every order with every status, newest first, 20 to a page, each with its order number, customer name, date, status and total, can show only one status, and can open an order to see its lines, total, shipping address, customer name and email, and the status changes SYS-34 allows.

- Check: with orders from Jo and Sam, open the orders list. Every order is listed, newest first, with those five details.
- Check: with pending, paid and shipped orders, choose Paid. Only paid orders are listed.
- Check: open one of Jo's orders. It shows each line's name, quantity and price paid, the total, the address, "Jo Lee" and "jo@example.com".

### SYS-38 Staff overview

Serves: REQ-29.1, REQ-29.2.

The overview shows the total and number of all paid, shipped and delivered orders, and lists the products on sale with 5 or fewer in stock, counting held units, fewest first.

- Check: with orders of ¥4,800 paid, ¥2,000 shipped, ¥1,200 delivered, ¥10,000 pending and ¥1,600 cancelled, open the overview. It shows revenue ¥8,000 from 3 orders.
- Check: with products on sale at stock 0, 3, 5 and 6 and an off-sale product at stock 1, open the overview. The low-stock list shows the 0, 3 and 5 products in that order and no others.

### SYS-39 Demo resets every day

Serves: REQ-32.4, REQ-32.5, REQ-32.6, REQ-32.7.

Once a day, the first time the store is used after 04:00 Japan time, whether by a visitor or by a notice from Stripe, and before the store answers, the demo goes back to its starting data (SYS-46): every product, category, order, profile and customer's cart is restored, accounts registered since are removed, everyone is logged out though a login lockout runs its full 15 minutes (SYS-5), and every open payment page stops taking payment, while carts of visitors who aren't logged in are kept as they are. Until that first use, a payment page opened before 04:00 can still take payment, though never more than 31 minutes after its customer started paying (SYS-30), and that payment is for an order the reset then removes, so it changes nothing (SYS-28).

- Check: change a product, a category, an order status, the demo customer's profile and cart, and register a new account. After 04:00, open any store page. All match the starting data, the new account can't log in, and a browser that was logged in shows the login page when it opens the profile.
- Check: as a visitor who isn't logged in, put 1 candle in the cart before the reset. After it, the cart still shows 1 candle.
- Check: as a visitor, put a product added by staff since the last reset in the cart. After the reset, its line says "No longer available." (SYS-17) and checkout won't start until it is removed.
- Check: Jo starts paying just before 04:00. After 04:00, open any store page. The order doesn't exist and Jo's payment page refuses payment.
- Check: Jo starts paying at 03:50, and with nobody using the store after 04:00, Jo pays on the payment page at 04:05. Then open any store page. The order doesn't exist, and no order in the store is paid.

## EXTERNAL INTERFACES

### SYS-40 Entry rules

Serves: REQ-3.2, REQ-3.3, REQ-3.4, REQ-3.5, REQ-7.4, REQ-13.5, REQ-18.3, REQ-18.4, REQ-18.5, REQ-26.3, REQ-27.5, REQ-30.2.

Every entry on every page accepts only what this table allows, and a wrong entry shows its message.

| Entry | Accepted | Message when not accepted |
| --- | --- | --- |
| Name (register, profile) | 1 to 100 characters, after spaces at both ends are removed | "Enter your name." or "Name can be at most 100 characters." |
| Email (register) | At most 254 characters, no spaces, one @ with text before it and a domain containing a dot after it; capitals and spaces at both ends are ignored | "Enter a valid email address." or, on register, "This email is already in use." |
| Password (register) | 8 to 128 characters of any kind | "Password needs at least 8 characters." or "Password can be at most 128 characters." |
| Postcode (profile, checkout) | 7 digits, with or without a hyphen after the third; always shown as 401-0301 | "Enter a postcode." or "A postcode has 7 digits, like 401-0301." |
| Prefecture (profile, checkout) | One of Japan's 47 prefectures, chosen from a list | "Choose a prefecture." |
| City (profile, checkout) | 1 to 100 characters | "Enter a city." |
| Street address (profile, checkout) | 1 to 100 characters | "Enter a street address." |
| Building and room (profile, checkout) | Empty, or up to 100 characters | "Building and room can be at most 100 characters." |
| Cart quantity | A whole number from 1 up to the number available | "Enter a whole number of 1 or more." or "Only N available." |
| Search | Up to 100 characters | "Search can be at most 100 characters." |
| Page number (every list) | A whole number from 1 up to the last page; page 1 is always valid, even for an empty list | "Nothing on this page." with a link to page 1 |
| Sort (catalogue) | Newest, price low to high, or price high to low | "Choose a sort from the list." with no products listed |
| Category (catalogue) | An existing category | "Category not found." with no products listed |
| Status filter (staff orders) | Pending, paid, shipped, delivered or cancelled | "Choose a status from the list." with no orders listed |
| Price range (catalogue) | Each end empty or a whole number of yen from 0 to 99,999,999, the lower end no more than the upper | "Enter a whole number of yen." or "The lowest price can't be more than the highest." |
| Product name | 1 to 100 characters | "Enter a product name." |
| Product description | Empty, or up to 5,000 characters, shown with its line breaks | "Description can be at most 5,000 characters." |
| Product price | A whole number of yen from 50 to 1,000,000 | "Price must be a whole number of yen, at least ¥50." or "Price can be at most ¥1,000,000." |
| Product stock | A whole number from 0 to 9,999, and no fewer than the units held | "Stock must be a whole number of 0 or more." or "Stock can be at most 9,999." or the held message in SYS-35 |
| Product category | One existing category | "Choose a category." |
| Product pictures | Up to 5 web addresses, each starting with https:// and at most 2,000 characters | "Picture addresses must start with https://." or "A product can have at most 5 pictures." |
| Category name | 1 to 50 characters, not the same as any other category's name when capitals and spaces at both ends are ignored, so renaming "Cooking" to "cooking" is allowed | "Enter a category name." or "A category called <name> already exists." |

- Check: for each row, submit one value just inside and one just outside each limit. The first is accepted and the second shows the message.

### SYS-41 Wrong entries keep what was typed

Serves: REQ-30.1, REQ-30.2, REQ-7.4, REQ-18.3, REQ-26.3.

When a form has a wrong entry, nothing on it is saved, every wrong entry shows its message beside it at the same time, and everything typed stays filled in.

- Check: as Jo with a saved address, clear the city, change the name to "Jo Park" and save. Nothing is saved, the city shows "Enter a city." and the name entry still holds "Jo Park".
- Check: as staff adding "Cotton Camp Towel", enter price -1 and save. Nothing is saved, the price shows "Price must be a whole number of yen, at least ¥50." and the name still holds "Cotton Camp Towel".

### SYS-42 Pages and who can open them

Serves: REQ-4.4, REQ-6.2, REQ-6.4, REQ-17.1, REQ-31.1, REQ-31.2.

People use the store only through these web pages, and each page is open only to the people listed for it.

| Page | Open to | Visitor who opens it | Customer who opens it | Staff member who opens it |
| --- | --- | --- | --- | --- |
| Product list, search, categories, product page | Everyone | Opens | Opens | Opens, with no cart controls |
| Cart | Visitors and customers | Opens | Opens | "This page is for customer accounts." |
| Register, log in | Visitors | Opens | Goes to the product list | Goes to the staff overview |
| Profile, order history, order page | Customers | Login page, then the page | Opens (own orders only, SYS-33) | "This page is for customer accounts." |
| Checkout address and review steps | Customers | Login page, then checkout | Opens (SYS-22) | "This page is for customer accounts." |
| Confirmation | The customer who placed the order | Login page, then the page | Opens for own orders, otherwise "Order not found." | "This page is for customer accounts." |
| Staff overview, products, product form, categories, orders, order page | Staff | Login page, then the page | "You don't have access to this page." with no staff information | Opens |

- Check: open every page as a visitor, as Jo and as staff. Each shows what its row says.

### SYS-43 Order numbers

Serves: REQ-23.1, REQ-24.1, REQ-28.1.

Every order has its own order number made of "HCS-" and 6 characters from the digits 2 to 9 and the capital letters other than I and O, such as HCS-7K2M9Q.

- Check: create 1,000 orders. Every number matches that pattern and no two are the same.

### SYS-44 Requests made outside the pages

Serves: REQ-6.2, REQ-15.4, REQ-24.4, REQ-25.3, REQ-26.3.

Every rule in this document holds for every request the store receives, whether a page sent it or someone wrote it by hand, and a refused request changes nothing.

- Check: logged in as Jo, send by hand, outside the pages: a request to change "Titanium Mug" to ¥100, which is refused as in SYS-42 and the price stays ¥2,400; a request to mark one of Sam's paid orders shipped, which is refused and the status stays paid; a request for one of Sam's orders, which gets "Order not found." as in SYS-33; and a request to start paying for 1 mug saying ¥100, which creates an order of ¥2,400 as in SYS-18.

### SYS-45 Stripe

Serves: REQ-20.1, REQ-20.2, REQ-20.3, REQ-20.4, REQ-21.1, REQ-22.2, REQ-22.4, REQ-23.2, REQ-32.7.

The store uses Stripe in test mode in four ways: it asks Stripe to open a payment page for an order's total, it receives Stripe's notices that a payment succeeded, it asks Stripe to end a payment page that must no longer take payment, and it asks Stripe whether the payment on a page was completed.

- When Stripe can't be reached or refuses to open a payment page, paying doesn't start, as in SYS-25.
- When Stripe's notice is late, the order stays pending and the confirmation says the payment is being confirmed, as in SYS-29, until the notice arrives.
- When Stripe can't be reached to check whether a payment was completed, the confirmation of a pending order says "Your payment is being confirmed." when it is opened from the address Stripe sends the customer to after completing that order's payment, and "This order hasn't been paid yet." otherwise. Someone who types that address by hand without paying also sees the first message, about their own order, and nothing changes.
- When Stripe can't be reached to end a payment page, the order stays pending and its units stay held until Stripe can be reached, as in SYS-30.
- When a notice can't be verified as Stripe's, it is refused and changes nothing, as in SYS-28.
- When Stripe can't be reached to end the open payment pages at a demo reset, the reset still happens, and a payment later made on one of those pages is for an order the store no longer has, so it changes nothing, as in SYS-28.
- Check: each case above, with Stripe made unreachable or its notice held back or forged in the test setup.
- Check: Jo completes payment with the test card, and before the notice arrives Stripe is made unreachable. Jo lands on the confirmation from Stripe's page, and it shows "Your payment is being confirmed."
- Check: Jo starts paying and leaves the payment page without paying, then Stripe is made unreachable and Jo opens the order's confirmation. It shows "This order hasn't been paid yet."

### SYS-46 Settings and starting data

Serves: REQ-6.3, REQ-20.3, REQ-32.1, REQ-32.2, REQ-32.3.

The person who runs the store gives it its settings when starting it, and the store loads a fixed set of starting data when it is set up and at every demo reset.

- The starting data has at least 30 products on sale in at least 5 categories, each with a picture that loads, at least 2 with 1 to 5 in stock and at least 1 with 0 in stock, the demo customer account and the staff accounts, including the demo staff account listed in [GUIDE.md](GUIDE.md#live-demo).
- A Stripe key that isn't a test-mode key, a store address that isn't https://, other than an http:// address whose host is exactly localhost, with or without a port (SYS-53), or a missing setting, stops the store from starting, with a message naming the setting.
- These accounts are listed in GUIDE.md once the demo is first set up, in the walking skeleton.
- Check: set up the store and count the products, categories, pictures and stock levels. They meet the list above. Log in with each account in GUIDE.md.
- Check: start the store with a live-mode Stripe key, then with no Stripe key, then with the store's address set to http://store.example. Each time it doesn't start and names the setting.

### SYS-47 Live demo address

Serves: REQ-32.1, REQ-32.2.

The demo is open to anyone at a public https:// address listed in [GUIDE.md](GUIDE.md#live-demo), with no setup on the visitor's side.

- Check: from a new browser, open the address in GUIDE.md, log in as the demo customer and complete REQ-1.1 from after its register step, then log in as demo staff and complete REQ-2.

## QUALITY TARGETS

### SYS-48 Phone and laptop screens

Serves: REQ-31.1, REQ-31.2.

Every page in the customer and staff journeys fits the width of a 360 by 740 pixel screen and a 1366 by 768 pixel screen at normal zoom.

- Check: at each size, go through REQ-1.1 and REQ-2 in each browser in SYS-51. On every page, the page is no wider than the screen and every control can be reached and used without zooming.

The requirements set no target for speed or uptime, so this version has none. Adding one starts with a new requirement.

## CONSTRAINTS

### SYS-49 Stripe's yen limits

Serves: REQ-20.1, REQ-26.3.

Reason: Stripe takes a yen payment only from ¥50 up to ¥99,999,999. The lowest product price in SYS-40 keeps every order at ¥50 or more, and checkout doesn't start for a cart over ¥99,999,999.

- Check: with a subtotal of ¥100,000,000, start checkout. It doesn't start and the cart shows "Orders can total at most ¥99,999,999."

### SYS-50 Test payments only

Serves: REQ-20.1, REQ-20.2, REQ-20.3.

Reason: PURPOSE in [README.md](README.md) says the store takes test payments only, and Stripe's test mode takes only its test cards, such as those in GUIDE.md, and never moves money. SYS-46 keeps the store from running with a live key.

- Check: see SYS-26 and SYS-46.

### SYS-51 Browsers

Serves: REQ-31.1, REQ-31.2.

Reason: these cover the phones and computers customers and staff in Japan use. The store works in the current versions of Chrome, Edge, Firefox and Safari, on phones and computers.

- Check: run the journeys of SYS-48 in each browser.

### SYS-52 English, yen and Japan time

Serves: REQ-24.1, REQ-28.1, and the WORDS for prices and shipping address in REQUIREMENTS/README.md.

Reason: the owner wants all of the store's text in English, and the shop is in Japan. Prices are shown like ¥2,400, dates like 5 March 2026 in Japan time, and addresses like 〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3, with the building and room after the street when there is one.

- Check: place an order at 23:30 UTC on 4 March. Its date shows as 5 March.

### SYS-53 Secure connections only

Serves: REQ-5.1.

Reason: passwords and logins cross the internet, so the live demo is reached only over https://, and a request to its http:// address is sent to the https:// one. A copy of the store run locally, for development, tests or CI, which no one reaches over the internet, may use http://localhost.

- On the live demo, the browser is told to send the login back to the store only over https://.
- Check: open the demo at http://. The browser ends up at the https:// address.
- Check: log in to the demo as the demo customer. Every cookie the store has set is marked to be sent only over https://.

### SYS-54 Text is shown as written

Reason: anyone can register on the public demo and type text that others see, so everything typed into the store is shown exactly as written and never run as part of a page.

- Check: register with the name "<script>alert(1)</script>" and place an order. The staff orders list shows that text and no script runs.
