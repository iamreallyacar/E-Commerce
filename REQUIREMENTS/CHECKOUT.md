# Checkout

These requirements serve PURPOSE in [README.md](../README.md): customers can pay for an order, using test payments only.

## REQ-17 Log in to check out

Only logged-in customers can check out, and only with something in the cart.

- REQ-17.1: Given a visitor with 1 candle in the cart, when they start checkout, then they are asked to log in or register, and afterwards checkout continues with the cart joined as in REQ-16.3.
- REQ-17.2: Given Jo's cart is empty, when Jo tries to start checkout, then checkout doesn't start and Jo is told the cart is empty.

## REQ-18 Shipping address

The customer says where the order should go.

- REQ-18.1: Given Jo has a saved address, when Jo starts checkout, then the address step is filled in with it.
- REQ-18.2: Given the address step is filled in with Jo's saved address, when Jo changes the city to "Kofu" and continues, then the order goes to Kofu, and Jo's saved address is not changed.
- REQ-18.3: Given Jo has no saved address, when Jo starts checkout and leaves the postcode empty, then Jo can't continue and is told the postcode is missing (see REQ-30).
- REQ-18.4: Given Jo is entering an address, when Jo enters the postcode "12" and continues, then Jo can't continue and is told a postcode has 7 digits, like 401-0301.
- REQ-18.5: Given Jo is entering an address, when Jo chooses the prefecture, then only Japan's 47 prefectures can be chosen, and there is no way to enter another country.

## REQ-19 Review the order

Before paying, the customer sees exactly what they will pay for and where it will go.

- REQ-19.1: Given 2 mugs at ¥2,400 in the cart and an address entered, when Jo reaches the review step, then Jo sees "Titanium Mug", the quantity 2, the price ¥2,400 each, ¥4,800 for the line, a total of ¥4,800 and the address, with no shipping charge or tax added.
- REQ-19.2: Given Jo is on the review step, when Jo goes back to change the address or the cart, then nothing has been paid and the review shows the changes.

## REQ-20 Test payments only

Customers pay with test cards, and no real money is ever taken.

- REQ-20.1: Given Jo is on the review step, when Jo pays with the test card listed in [GUIDE.md](../GUIDE.md#live-demo), then the payment succeeds (see REQ-21.1).
- REQ-20.2: Given Jo is on the review step, when Jo pays with the declined test card listed in [GUIDE.md](../GUIDE.md#live-demo), then Jo is told the payment failed, the order is not paid, the cart is kept and Jo can try again.
- REQ-20.3: Given the live demo, when someone pays with the card number 4000 1234 5678 9017, which is not a test card, then the payment is refused and no money is taken.
- REQ-20.4: Given the payment service isn't answering, when Jo starts paying, then Jo is told payment isn't possible right now, no units are held, the cart is kept and Jo can try again later.

## REQ-21 Paid only when the payment is accepted

An order counts as paid only once its payment has been accepted.

- REQ-21.1: Given Jo has started paying for 2 mugs with 5 in stock, when Jo completes the payment with the test card listed in [GUIDE.md](../GUIDE.md#live-demo), then the order becomes paid, the stock drops to 3 and Jo's cart is empty.
- REQ-21.2: Given Jo has started paying, when Jo abandons the payment without completing it, then the order stays pending and the cart is kept.

## REQ-22 Hold stock while paying

Units a customer is paying for are held for them for 30 minutes, so two customers can never buy the same last unit.

- REQ-22.1: Given 1 mug available, when Jo starts paying for 1 mug, then other customers see the mug as out of stock and can't add it to their cart or buy it.
- REQ-22.2: Given Jo started paying for a mug and hasn't completed the payment, when 30 minutes have passed, then the order is cancelled, its units are no longer held, Jo can no longer pay for that order, and the mug is still in Jo's cart.
- REQ-22.3: Given Jo has a pending order, when Jo starts paying again, for example after changing the cart, then the earlier order is cancelled and its units are no longer held for it.
- REQ-22.4: Given Jo completed the payment at minute 29 and it hasn't been accepted yet, when 30 minutes have passed, then the order is not cancelled, and it shows as paid once the payment is accepted.

## REQ-23 Confirmation

After paying, the customer sees that the order went through.

- REQ-23.1: Given Jo has just completed payment, when the payment is accepted, then Jo sees a confirmation with the order number, the items, the total, the shipping address and that the order is paid.
- REQ-23.2: Given Jo has just completed payment and the store hasn't yet heard that it was accepted, when Jo sees the confirmation, then the confirmation says the payment is being confirmed and doesn't say paid.
- REQ-23.3: Given Jo's confirmation says the payment is being confirmed, when the payment is then accepted, then the order shows as paid in Jo's order history.
