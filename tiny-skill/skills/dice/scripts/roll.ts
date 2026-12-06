// Roll dice: node roll.ts COUNT SIDES
const [count, sides] = process.argv.slice(2).map(Number);
const rolls = Array.from({ length: count },
  () => 1 + Math.floor(Math.random() * sides));
const total = rolls.reduce((a, b) => a + b, 0);
console.log(`rolled ${rolls.join(' + ')} = ${total}`);
