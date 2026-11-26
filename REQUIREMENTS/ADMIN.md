# Staff tools

These requirements serve PURPOSE in [README.md](../README.md): staff can manage products and ship orders. Only staff can use these tools (see REQ-6).

## REQ-26 Manage products

Staff can add products, change them, and take them off sale or put them back.

- REQ-26.1: Given a logged-in staff member, when they add "Cotton Camp Towel" with a description, price ¥1,600, stock 10, category Cooking and the web address of one picture, then visitors can find it in the catalogue with that picture.
- REQ-26.2: Given "Cotton Camp Towel" priced ¥1,600, when staff change the price to ¥1,800 and the stock to 12, then visitors see ¥1,800 and 12 available.
- REQ-26.3: Given staff are adding or changing a product, when they leave the name empty, enter a price of 0, -1, ¥49 or ¥1,600.5, enter a stock of -1 or 2.5, or choose no category, then nothing is saved and they are told which entry is wrong (see REQ-30).
- REQ-26.4: Given "Candle Lantern" is in past orders, when staff take it off sale, then it is off sale for customers as described in REQ-8.2 and REQ-14.3, past orders still show it, and staff still see it in their product list marked as off sale.
- REQ-26.5: Given "Candle Lantern" is off sale, when staff put it back on sale, then visitors can find and buy it again.
- REQ-26.6: Given Jo has started paying for a candle, when staff take the candle off sale, then Jo can still finish paying for it.
- REQ-26.7: Given 10 candles in stock with 2 held for customers who are paying, when staff try to set the stock to 1, then the change is refused and they are told 2 are held.
- REQ-26.8: Given staff are adding "Kindling Bundle", when they enter a price of ¥50 and save, then it is saved and visitors see ¥50.

## REQ-27 Manage categories

Staff can add, rename and delete categories.

- REQ-27.1: Given a logged-in staff member, when they add the category "Firewood", then visitors see it in the list of categories.
- REQ-27.2: Given the category "Shelter" with 4 products, when staff rename it "Tents and Tarps", then visitors see "Tents and Tarps" with the same 4 products.
- REQ-27.3: Given the category "Firewood" has no products, when staff delete it, then it is gone.
- REQ-27.4: Given the category "Shelter" has 4 products, counting products off sale, when staff try to delete it, then it is not deleted and they are told to move its 4 products first.
- REQ-27.5: Given the category "Cooking" exists, when staff add a category named "cooking" or a category with an empty name, then nothing is saved and they are told why (see REQ-30).

## REQ-28 Manage orders

Staff can see every customer's orders, find them by status, and open each one.

- REQ-28.1: Given orders from Jo and Sam, when staff open the orders list, then they see every order, newest first, each with its order number, customer name, date, status and total.
- REQ-28.2: Given orders that are pending, paid and shipped, when staff choose to see only paid orders, then only the paid orders are shown.
- REQ-28.3: Given an order from Jo, when staff open it, then they see each item's name, quantity and price paid, the total, the shipping address, and the customer's name and email. Changing its status follows REQ-25.

## REQ-29 Overview

Staff can see at a glance how the shop is doing and which products on sale are low on stock.

- REQ-29.1: Given orders totalling ¥4,800 paid, ¥2,000 shipped, ¥1,200 delivered, ¥10,000 pending and ¥1,600 cancelled, when staff open the overview, then it shows revenue of ¥8,000 from 3 orders, because only paid, shipped and delivered orders count.
- REQ-29.2: Given products on sale with stock 0, 3, 5 and 6, and a product off sale with stock 1, when staff open the overview, then the low-stock list shows the products with 0, 3 and 5 in stock and no others.
