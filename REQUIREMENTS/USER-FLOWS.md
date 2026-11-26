# User flows

The main journeys from start to finish. They serve PURPOSE in [README.md](../README.md): customers can browse, pay for an order and track it, and staff can manage products and ship orders. The rules for each step are in the other requirement files.

## REQ-1 Customer journey

A visitor can find a product, buy it, and then follow their order.

- REQ-1.1: Given a visitor who is not logged in and a product "Titanium Mug" with 3 available, when they search for "mug", open the product, add 1 to the cart, register, enter a shipping address, review the order and pay with the test card listed in [GUIDE.md](../GUIDE.md#live-demo), then they see a confirmation with an order number, and the order appears in their order history as paid.

## REQ-2 Staff journey

A staff member can add a product and ship an order.

- REQ-2.1: Given a logged-in staff member, when they add a product "Cotton Camp Towel" priced ¥1,600 with 10 in stock, then a visitor searching for "towel" finds it.
- REQ-2.2: Given a customer has paid for an order, when a staff member finds the order in the orders list and marks it as shipped, then the customer sees the order as shipped in their order history.
