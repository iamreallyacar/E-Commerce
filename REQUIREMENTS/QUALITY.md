# Quality

These requirements serve all of PURPOSE in [README.md](../README.md), since they apply to everything customers and staff do, from a phone or a computer.

## REQ-30 Clear error messages

When someone enters something the store can't accept, they are told what is wrong and don't lose what they typed.

- REQ-30.1: Given Jo has a saved address and is editing the profile, when Jo leaves the city empty, changes the name to "Jo Park" and saves, then nothing is saved, the city entry says it is needed, and "Jo Park" is still filled in.
- REQ-30.2: Given staff are adding a product named "Cotton Camp Towel", when they enter the price -1 and save, then nothing is saved, the price entry says it must be at least ¥50, and the name is still filled in.

## REQ-31 Phones and computers

The store works on a phone and on a computer.

- REQ-31.1: Given a phone screen 360 pixels wide held upright, when someone goes through the customer journey (REQ-1) and the staff journey (REQ-2), then every step can be done without zooming in or scrolling sideways.
- REQ-31.2: Given a laptop screen 1366 pixels wide, when someone goes through the same journeys, then every step can be done without zooming in or scrolling sideways.
