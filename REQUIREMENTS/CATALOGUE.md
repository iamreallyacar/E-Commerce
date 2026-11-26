# Catalogue

These requirements serve PURPOSE in [README.md](../README.md): customers can browse products.

## REQ-8 Browse products

Anyone can browse the products on sale, 20 at a time.

- REQ-8.1: Given 45 products on sale, when a visitor goes through every page, then there are 3 pages and all 45 products appear, each exactly once.
- REQ-8.2: Given staff took "Candle Lantern" off sale, when a visitor browses, searches or opens its category, then it doesn't appear, and opening its old product page says it is no longer available.
- REQ-8.3: Given "Titanium Mug" has 0 available, when a visitor browses, then the mug is still listed and marked as out of stock.

## REQ-9 Search

Anyone can find products by part of their name.

- REQ-9.1: Given products "Titanium Mug" and "Candle Lantern", when a visitor searches for "MUG", then only "Titanium Mug" is shown.
- REQ-9.2: Given no product name contains "teapot", when a visitor searches for "teapot", then they are told no products match.

## REQ-10 Filter and sort

Anyone can narrow the products by category and price, and sort them.

- REQ-10.1: Given products in the categories Cooking and Shelter, when a visitor chooses Cooking, then only Cooking products are shown.
- REQ-10.2: Given products priced ¥1,000, ¥2,000, ¥2,400 and ¥6,000, when a visitor asks for prices from ¥2,000 to ¥2,400, then only the ¥2,000 and ¥2,400 products are shown.
- REQ-10.3: Given product A priced ¥1,000 added on Monday and product B priced ¥2,400 added on Tuesday, when a visitor sorts by price from low to high, then A comes before B.
- REQ-10.4: Given the same products A and B, when a visitor sorts by price from high to low, then B comes before A.
- REQ-10.5: Given the same products A and B, when a visitor sorts by newest, then B comes before A.
- REQ-10.6: Given the same products A and B, when a visitor hasn't chosen a sort, then B comes before A, because newest first is the default.
- REQ-10.7: Given a search, a category, a price range and a sort are all chosen, when the visitor moves to the next page, then every product shown matches all of them and the sort order is kept.

## REQ-11 Product page

Anyone can see everything about one product before buying it.

- REQ-11.1: Given "Titanium Mug" priced ¥2,400 with two pictures, a description and 3 available, when a visitor opens it, then they see its name, both pictures, the description, the price ¥2,400 and that it is in stock.
- REQ-11.2: Given "Titanium Mug" has 0 available, when a visitor opens it, then it says out of stock and it can't be added to the cart.
- REQ-11.3: Given a product saved without pictures, when a visitor opens it, then they see a note that no picture is available.

## REQ-12 Categories

Products are grouped into categories, one level deep, so customers can look at one kind of product.

- REQ-12.1: Given categories Cooking and Shelter, when a visitor looks at the list of categories, then both are listed, and opening Shelter shows only the Shelter products on sale.
