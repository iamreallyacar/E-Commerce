# Orders

These requirements serve PURPOSE in [README.md](../README.md): customers can track their orders, and staff can ship them.

## REQ-24 Order history

A customer can see their own orders that were paid for, and the details of each one, and nobody else's.

- REQ-24.1: Given Jo placed an order on 3 March and another on 5 March, when Jo opens the order history, then the 5 March order is listed first, and each shows its order number, date, status and total.
- REQ-24.2: Given Jo has a paid order, when Jo opens it, then Jo sees each item's name, quantity and price paid, the total, the shipping address and the status.
- REQ-24.3: Given Jo bought "Titanium Mug" at ¥2,400, when staff later rename it "Large Titanium Mug" and change its price to ¥2,800, then Jo's order still shows "Titanium Mug" at ¥2,400.
- REQ-24.4: Given Jo and Sam each have orders, when Jo tries to open one of Sam's orders, then Jo is refused and sees nothing of it.
- REQ-24.5: Given Jo has a pending order and an order that was cancelled because it wasn't paid in time, when Jo opens the order history, then neither is listed.
- REQ-24.6: Given Jo's paid order was sent to an address in Fujikawaguchiko, when Jo changes the profile address to one in Kofu, then the order still shows the Fujikawaguchiko address, for Jo and for staff.

## REQ-25 Order status

Every order has one status, pending, paid, shipped, delivered or cancelled, and staff can only move it forward from paid to shipped to delivered, one step at a time, while payment decides the rest (see REQ-21 and REQ-22).

- REQ-25.1: Given a paid order, when staff mark it as shipped, then its status is shipped for both staff and the customer.
- REQ-25.2: Given a shipped order, when staff mark it as delivered, then its status is delivered for both staff and the customer.
- REQ-25.3: Given a pending order, when staff try to mark it as paid, shipped or delivered, then the change is refused and the status stays pending.
- REQ-25.4: Given a paid order, when staff try to mark it as delivered or cancelled, then the change is refused and the status stays paid.
- REQ-25.5: Given a delivered or cancelled order, when staff try to change its status, then the change is refused and the status stays the same.
- REQ-25.6: Given a shipped order, when staff try to mark it as paid, then the change is refused and the status stays shipped.
