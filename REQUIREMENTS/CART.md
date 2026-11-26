# Cart

These requirements serve PURPOSE in [README.md](../README.md): customers choose what to buy before they pay for an order.

## REQ-13 Change the cart

Visitors and customers can add products to a cart, change how many they want and remove them.

- REQ-13.1: Given an empty cart and "Titanium Mug" with 3 available, when a visitor adds 2 mugs, then the cart shows 2 mugs.
- REQ-13.2: Given 1 mug in the cart, when the visitor adds 1 more mug from the product page, then the cart shows 2 mugs, not two separate lines.
- REQ-13.3: Given 2 mugs in the cart, when the visitor changes the quantity to 1, then the cart shows 1 mug.
- REQ-13.4: Given 1 mug in the cart, when the visitor removes the mug, then the cart is empty.
- REQ-13.5: Given 2 mugs in the cart, when the visitor changes the quantity to 0, -1 or 1.5, then the change is refused and the cart still shows 2 mugs.

## REQ-14 Stock limits

Nobody can add more of a product to their cart than is available, or pay for anything that isn't available.

- REQ-14.1: Given 3 mugs available and 2 in the cart, when the visitor adds 2 more, then the change is refused, the cart still shows 2 and they are told only 3 are available.
- REQ-14.2: Given Jo has 2 mugs in the cart, when the number available drops to 1 and Jo looks at the cart or starts checkout, then the cart says only 1 is available, and checkout can't start until Jo lowers the quantity or removes the mug.
- REQ-14.3: Given Jo has a candle in the cart, when staff take the candle off sale and Jo looks at the cart, then the candle is marked as no longer available, and checkout can't start until Jo removes it.
- REQ-14.4: Given Jo is on the review step buying 1 mug, when the last mug stops being available and Jo starts paying, then no order is created and Jo is taken back to the cart, which says the mug is out of stock.

## REQ-15 Prices and subtotal

The cart always shows the store's current prices and adds them up correctly, and nobody can change what they pay.

- REQ-15.1: Given 2 mugs at ¥2,400 and 1 candle at ¥1,900 in the cart, when the visitor looks at the cart, then it shows ¥4,800 for the mugs, ¥1,900 for the candle and a subtotal of ¥6,700.
- REQ-15.2: Given 1 mug in the cart at ¥2,400, when staff change the mug's price to ¥2,800 and the visitor looks at the cart again, then it shows ¥2,800.
- REQ-15.3: Given Jo has started paying for a mug at ¥2,400, when staff change the price to ¥2,800 before Jo finishes, then Jo pays ¥2,400 and the order shows ¥2,400.
- REQ-15.4: Given a mug costs ¥2,400 in the store, when someone changes the price shown on their own screen to ¥100 before paying, then the order and the payment still use ¥2,400.

## REQ-16 Keep the cart

A cart is kept between visits, and a visitor's cart joins the account's cart when they log in.

- REQ-16.1: Given Jo is logged in on a laptop and adds 2 mugs, when Jo logs in on a phone, then the cart there shows 2 mugs.
- REQ-16.2: Given a visitor adds 1 candle, when they close the browser and come back the next day in the same browser, then the cart still shows 1 candle.
- REQ-16.3: Given a visitor's cart has 2 mugs and Jo's account cart has 1 mug and 1 candle, with 10 mugs available, when the visitor logs in as Jo, then the cart shows 3 mugs and 1 candle.
- REQ-16.4: Given a visitor's cart has 2 mugs and Jo's account cart has 3 mugs, with 4 mugs available, when the visitor logs in as Jo, then the cart shows 5 mugs and says only 4 are available, as in REQ-14.2.
- REQ-16.5: Given Jo is logged in with 2 mugs in the cart, when Jo logs out, then the cart in that browser is empty.
- REQ-16.6: Given Jo logged out with 2 mugs in the account cart, when Jo logs in again, then the cart shows 2 mugs.
