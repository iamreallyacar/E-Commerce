import { randomInt } from "node:crypto";

const ORDER_NUMBER_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const ORDER_NUMBER_LENGTH = 6;

/** Generates an order number of "HCS-" and 6 allowed characters (SYS-43). */
export function generateOrderNumber(): string {
  let code = "";
  for (let index = 0; index < ORDER_NUMBER_LENGTH; index++) {
    code += ORDER_NUMBER_ALPHABET.charAt(randomInt(0, ORDER_NUMBER_ALPHABET.length));
  }
  return `HCS-${code}`;
}
