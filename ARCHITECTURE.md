# Architecture

## STRUCTURE

To be written once the project is scaffolded.

## DESIGN

### Data model

| Entity    | Key fields                                                        |
|-----------|-------------------------------------------------------------------|
| User      | id, name, email, passwordHash, role, address                      |
| Category  | id, name, slug                                                    |
| Product   | id, name, slug, description, price, stock, images, categoryId     |
| Cart      | id, userId                                                        |
| CartItem  | id, cartId, productId, quantity                                   |
| Order     | id, userId, status, total, shippingAddress, paymentId, createdAt  |
| OrderItem | id, orderId, productId, quantity, unitPrice                       |

OrderItem.unitPrice is copied from the product at purchase time, so later price changes don't alter past orders.

## DATA FLOW

To be written once the project is scaffolded.

## SYSTEMS

To be written once the project is scaffolded.

## EXTENDING

To be written once the project is scaffolded.
