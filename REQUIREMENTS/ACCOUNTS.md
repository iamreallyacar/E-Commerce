# Accounts

These requirements serve PURPOSE in [README.md](../README.md): customers need accounts to pay for and track orders, and staff need accounts to manage the shop.

## REQ-3 Register

A visitor can create a customer account with their name, email address and a password.

- REQ-3.1: Given no account uses jo@example.com, when a visitor registers with name "Jo Lee", email "jo@example.com" and password "kettle-tea-42", then a customer account is created and they are logged in.
- REQ-3.2: Given an account already uses jo@example.com, when someone registers with "JO@example.com", then no account is created and they are told the email is already in use.
- REQ-3.3: Given a visitor is registering, when they choose the 7-character password "kettle4", then no account is created and they are told the password needs at least 8 characters.
- REQ-3.4: Given a visitor is registering, when they enter "jo@" as their email, then no account is created and they are told the email address isn't valid.
- REQ-3.5: Given a visitor is registering, when they leave the name empty, then no account is created and they are told the name is needed.

## REQ-4 Log in and out

A customer or staff member can log in with their email and password, and log out again.

- REQ-4.1: Given an account for jo@example.com with password "kettle-tea-42", when Jo logs in with "Jo@Example.com" and that password, then Jo is logged in and sees their name.
- REQ-4.2: Given an account for jo@example.com, when someone logs in with a wrong password, or with an email that has no account, then they are not logged in and see the same message in both cases: the email or password is wrong.
- REQ-4.3: Given Jo is logged in, when Jo logs out, then opening Jo's profile or order history asks to log in again.
- REQ-4.4: Given a visitor who is not logged in, when they open the profile or order history, then they are asked to log in.
- REQ-4.5: Given Jo logged in 6 days ago in a browser and didn't log out, when Jo comes back in that browser, then Jo is still logged in.
- REQ-4.6: Given Jo logged in 8 days ago in a browser and didn't log out, when Jo comes back in that browser, then Jo is asked to log in again.

## REQ-5 Password safety

Nobody can learn a customer's password, and nobody can get into an account by guessing many passwords.

- REQ-5.1: Given Jo registered with password "kettle-tea-42", when a staff member looks at every page of the staff tools, then Jo's password is not shown anywhere.
- REQ-5.2: Given 10 wrong passwords were tried for jo@example.com from one internet connection within 15 minutes, the 10th of them 4 minutes ago, when anyone on that connection tries to log in to the account again, even with the right password, then the attempt is refused and the person is told to try again in 11 minutes, because the wait lasts 15 minutes from the 10th wrong password.
- REQ-5.3: Given 10 wrong passwords were tried for jo@example.com from one internet connection in the last 15 minutes, when Jo logs in with the right password from a different internet connection, such as a phone on mobile data, then Jo is logged in.
- REQ-5.4: Given 10 wrong passwords were tried for nobody@example.com, which has no account, from one internet connection within 15 minutes, when anyone on that connection tries to log in with that email again, then they are refused in the same way as in REQ-5.2, so the lockout doesn't show which emails have accounts.

## REQ-6 Staff accounts

Staff have their own accounts, and only staff can use the staff tools.

- REQ-6.1: Given a visitor, when they register, then the new account is a customer account and can't use staff tools.
- REQ-6.2: Given a logged-in customer, when they try to open a staff page, then they are refused and see no staff information.
- REQ-6.3: Given a staff account that was created when the store was set up, when that staff member logs in, then they can use the staff tools.
- REQ-6.4: Given a logged-in staff member, when they open a product page or look for a cart, checkout or profile, then there is no way to add to a cart and no cart, checkout or profile, because staff accounts are for the staff tools only.
- REQ-6.5: Given a logged-in staff member, when they go through the staff tools, then there is no way to create a staff account or to turn a customer account into one.
- REQ-6.6: Given a visitor has 1 candle in the cart, when they log in as a staff member, then the cart is emptied, because staff accounts can't shop.

## REQ-7 Profile

A customer can see and change their name and shipping address.

- REQ-7.1: Given Jo is logged in, when Jo opens the profile, then Jo sees their name, email and saved shipping address, or a note that no address is saved yet.
- REQ-7.2: Given Jo is logged in, when Jo changes their name to "Jo Park" and their address to "〒401-0301, Yamanashi, Fujikawaguchiko, Funatsu 1-2-3" and saves, then the profile shows the new name and address on every later visit, and the next checkout starts with the new address (see REQ-18.1).
- REQ-7.3: Given Jo has no saved address, when Jo changes only the name to "Jo Park" and saves, then the new name is saved and there is still no saved address.
- REQ-7.4: Given Jo is editing the profile, when Jo leaves the name empty, or fills in an address but leaves its city empty, and saves, then nothing is saved and Jo is told which entry is missing (see REQ-30).
